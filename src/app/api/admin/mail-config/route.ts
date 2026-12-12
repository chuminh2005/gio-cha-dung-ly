import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  resolveMailCredentials,
  sendTestEmailFromServer,
} from "@/lib/email";
import {
  getMailSecrets,
  getSettings,
  saveMailSecrets,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

function maskSecret(val?: string): string {
  if (!val) return "";
  const clean = val.replace(/\s+/g, "");
  if (clean.length <= 4) return "••••";
  return `••••••••${clean.slice(-4)}`;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  const [settings, stored, resolved] = await Promise.all([
    getSettings(),
    getMailSecrets(),
    resolveMailCredentials(),
  ]);

  return NextResponse.json({
    activeProvider: resolved.provider,
    source: resolved.source,
    smtpUser: stored.smtpUser || resolved.smtpUser || settings.notificationEmail,
    hasGmailAppPassword: Boolean(
      stored.gmailAppPassword || process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS
    ),
    gmailMask: maskSecret(stored.gmailAppPassword || process.env.GMAIL_APP_PASSWORD),
    hasResendKey: Boolean(stored.resendApiKey || process.env.RESEND_API_KEY),
    resendMask: maskSecret(stored.resendApiKey || process.env.RESEND_API_KEY),
    notificationEmail: settings.notificationEmail,
  });
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const patch: Record<string, string | undefined> = {};

    if (typeof body.smtpUser === "string") {
      patch.smtpUser = body.smtpUser.trim();
    }
    if (typeof body.gmailAppPassword === "string" && body.gmailAppPassword.trim()) {
      patch.gmailAppPassword = body.gmailAppPassword.replace(/\s+/g, "").trim();
    }
    if (body.clearGmailAppPassword === true) {
      patch.gmailAppPassword = "";
    }
    if (typeof body.resendApiKey === "string" && body.resendApiKey.trim()) {
      patch.resendApiKey = body.resendApiKey.trim();
    }
    if (body.clearResendApiKey === true) {
      patch.resendApiKey = "";
    }

    await saveMailSecrets(patch);
    const resolved = await resolveMailCredentials();
    metric("admin.mail_config_updated", 1, { provider: resolved.provider });

    return NextResponse.json({
      ok: true,
      activeProvider: resolved.provider,
      source: resolved.source,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể lưu cấu hình email." },
      { status: 400 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const settings = await getSettings();
    const siteUrl = request.nextUrl.origin;
    const result = await sendTestEmailFromServer(
      settings.notificationEmail,
      siteUrl
    );

    metric("admin.test_email", 1, {
      outcome: result.status,
      channel: result.channel,
    });

    if (result.status !== "sent") {
      return NextResponse.json(
        {
          ok: false,
          status: result.status,
          channel: result.channel,
          error: result.error || "Không gửi được email thử nghiệm.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      status: result.status,
      channel: result.channel,
      targetEmail: result.targetEmail,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Có lỗi khi gửi email kiểm tra." },
      { status: 500 }
    );
  }
}
