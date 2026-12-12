import nodemailer from "nodemailer";
import { DELIVERY_LABELS, PACKAGING_LABELS } from "./defaults";
import {
  buildOrderPlainSummary,
  formatDateTimeVi,
  formatKg,
  formatVnd,
} from "./format";
import { getMailSecrets } from "./storage";
import type { EmailChannel, EmailStatus, Order } from "./types";

export interface EmailSendResult {
  status: EmailStatus;
  channel: EmailChannel;
  targetEmail: string;
  error?: string;
}

export interface ResolvedMailCredentials {
  provider: "smtp" | "resend" | "none";
  smtpUser?: string;
  smtpPass?: string;
  resendApiKey?: string;
  resendFromEmail?: string;
  source: "env" | "admin-config" | "none";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildOrderHtmlEmail(order: Order, siteUrl: string): string {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;color:#1c1917;">
          <strong>${escapeHtml(item.productName)}</strong>
          ${item.variant ? `<div style="font-size:12px;color:#57534e;margin-top:2px;">Loại: ${escapeHtml(item.variant)}</div>` : ""}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;text-align:center;color:#1c1917;">${formatKg(item.weightKg)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;text-align:right;color:#57534e;">${formatVnd(item.pricePerKg)}/kg</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;text-align:right;font-weight:600;color:#1b5e3f;">${formatVnd(item.lineTotal)}</td>
      </tr>`
    )
    .join("");

  return `
  <div style="font-family:Segoe UI,Arial,sans-serif;background:#faf9f6;padding:24px;color:#1c1917;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
      <div style="background:#1b5e3f;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.85;">Giò Chả Dũng Lý • Thông báo đơn hàng</div>
        <h1 style="margin:6px 0 0;font-size:22px;">Đơn mới #${escapeHtml(order.code)}</h1>
        <div style="font-size:13px;opacity:0.9;margin-top:4px;">Đặt lúc ${escapeHtml(formatDateTimeVi(order.createdAt))}</div>
      </div>

      <div style="padding:24px;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
          <tr>
            <td style="padding:6px 0;color:#57534e;width:140px;">Khách hàng:</td>
            <td style="padding:6px 0;font-weight:600;">${escapeHtml(order.customerName)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Số điện thoại:</td>
            <td style="padding:6px 0;font-weight:600;">
              <a href="tel:${escapeHtml(order.customerPhone)}" style="color:#1b5e3f;text-decoration:none;">${escapeHtml(order.customerPhone)}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Hình thức giao:</td>
            <td style="padding:6px 0;">${escapeHtml(DELIVERY_LABELS[order.deliveryMethod] || order.deliveryMethod)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Địa chỉ nhận:</td>
            <td style="padding:6px 0;">${escapeHtml(order.address)}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Thời gian nhận:</td>
            <td style="padding:6px 0;">${escapeHtml(order.preferredTime || "Sớm nhất có thể")}</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#57534e;">Đóng gói:</td>
            <td style="padding:6px 0;">${escapeHtml(PACKAGING_LABELS[order.packaging] || order.packaging)}</td>
          </tr>
          ${
            order.note
              ? `<tr>
            <td style="padding:6px 0;color:#57534e;">Ghi chú:</td>
            <td style="padding:6px 0;color:#b84a27;">${escapeHtml(order.note)}</td>
          </tr>`
              : ""
          }
        </table>

        <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e7e5e4;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background:#f5f5f4;color:#44403c;text-align:left;">
              <th style="padding:10px 12px;">Sản phẩm</th>
              <th style="padding:10px 12px;text-align:center;">Khối lượng</th>
              <th style="padding:10px 12px;text-align:right;">Đơn giá</th>
              <th style="padding:10px 12px;text-align:right;">Thành tiền</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
          <tfoot>
            <tr style="background:#faf9f6;">
              <td colspan="2" style="padding:12px;font-weight:600;">Tổng khối lượng: ${formatKg(order.totalWeightKg)}</td>
              <td style="padding:12px;text-align:right;font-weight:600;">Tổng cộng:</td>
              <td style="padding:12px;text-align:right;font-size:18px;font-weight:700;color:#b84a27;">${formatVnd(order.subtotal)}</td>
            </tr>
          </tfoot>
        </table>

        <div style="margin-top:24px;text-align:center;">
          <a href="${escapeHtml(siteUrl)}/admin" style="display:inline-block;background:#1b5e3f;color:#ffffff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">
            Mở trang quản lý đơn hàng
          </a>
        </div>
      </div>
    </div>
  </div>`;
}

export async function resolveMailCredentials(
  fallbackEmail?: string
): Promise<ResolvedMailCredentials> {
  const stored = await getMailSecrets();

  // 1. Check Gmail/SMTP from admin config or env
  const envSmtpPass = (
    process.env.GMAIL_APP_PASSWORD ||
    process.env.SMTP_PASS ||
    ""
  ).replace(/\s+/g, "");
  const envSmtpUser = (
    process.env.SMTP_USER ||
    process.env.NOTIFICATION_EMAIL ||
    fallbackEmail ||
    ""
  ).trim();

  const storedSmtpPass = (stored.gmailAppPassword || "").replace(/\s+/g, "");
  const storedSmtpUser = (
    stored.smtpUser ||
    fallbackEmail ||
    process.env.NOTIFICATION_EMAIL ||
    ""
  ).trim();

  if (storedSmtpPass && storedSmtpUser) {
    return {
      provider: "smtp",
      smtpUser: storedSmtpUser,
      smtpPass: storedSmtpPass,
      source: "admin-config",
    };
  }
  if (envSmtpPass && envSmtpUser) {
    return {
      provider: "smtp",
      smtpUser: envSmtpUser,
      smtpPass: envSmtpPass,
      source: "env",
    };
  }

  // 2. Check Resend API key from admin config or env
  const storedResend = (stored.resendApiKey || "").trim();
  if (storedResend) {
    return {
      provider: "resend",
      resendApiKey: storedResend,
      resendFromEmail:
        stored.resendFromEmail || "Giò Chả Dũng Lý <onboarding@resend.dev>",
      source: "admin-config",
    };
  }

  const envResend = (process.env.RESEND_API_KEY || "").trim();
  if (envResend) {
    return {
      provider: "resend",
      resendApiKey: envResend,
      resendFromEmail:
        process.env.RESEND_FROM_EMAIL ||
        "Giò Chả Dũng Lý <onboarding@resend.dev>",
      source: "env",
    };
  }

  return { provider: "none", source: "none" };
}

export async function getConfiguredServerEmailChannel(
  fallbackEmail?: string
): Promise<"resend" | "smtp" | "none"> {
  const creds = await resolveMailCredentials(fallbackEmail);
  return creds.provider;
}

async function sendRawEmail(params: {
  creds: ResolvedMailCredentials;
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const { creds, to, subject, html, text } = params;

  if (creds.provider === "smtp" && creds.smtpUser && creds.smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: {
          user: creds.smtpUser,
          pass: creds.smtpPass,
        },
      });
      await transporter.sendMail({
        from: `"Giò Chả Dũng Lý" <${creds.smtpUser}>`,
        to,
        subject,
        text,
        html,
      });
      return { status: "sent", channel: "smtp", targetEmail: to };
    } catch (err) {
      return {
        status: "failed",
        channel: "smtp",
        targetEmail: to,
        error:
          err instanceof Error
            ? err.message
            : "Gửi qua Gmail SMTP thất bại. Kiểm tra lại Mật khẩu ứng dụng 16 ký tự.",
      };
    }
  }

  if (creds.provider === "resend" && creds.resendApiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${creds.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from:
            creds.resendFromEmail || "Giò Chả Dũng Lý <onboarding@resend.dev>",
          to: [to],
          subject,
          html,
          text,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        return {
          status: "failed",
          channel: "resend",
          targetEmail: to,
          error: `Resend HTTP ${res.status}: ${errBody.slice(0, 180)}`,
        };
      }
      return { status: "sent", channel: "resend", targetEmail: to };
    } catch (err) {
      return {
        status: "failed",
        channel: "resend",
        targetEmail: to,
        error: err instanceof Error ? err.message : "Resend request failed",
      };
    }
  }

  return {
    status: "needs_activation",
    channel: "none",
    targetEmail: to,
    error:
      "Chưa cấu hình Mật khẩu ứng dụng Gmail hoặc Resend API Key trong trang Quản trị (/admin → Cài đặt quán & Email).",
  };
}

export async function sendOrderEmailFromServer(
  order: Order,
  targetEmail: string,
  siteUrl: string
): Promise<EmailSendResult> {
  const creds = await resolveMailCredentials(targetEmail);
  const subject = `[Giò Chả Dũng Lý] Đơn mới #${order.code} — ${order.customerName} (${formatVnd(order.subtotal)})`;
  const html = buildOrderHtmlEmail(order, siteUrl);
  const text = buildOrderPlainSummary(order);

  return sendRawEmail({ creds, to: targetEmail, subject, html, text });
}

export async function sendTestEmailFromServer(
  targetEmail: string,
  siteUrl: string
): Promise<EmailSendResult> {
  const creds = await resolveMailCredentials(targetEmail);
  const nowStr = formatDateTimeVi(new Date().toISOString());
  const subject = `[Giò Chả Dũng Lý] Kiểm tra email thành công (${nowStr})`;
  const html = `
  <div style="font-family:Segoe UI,Arial,sans-serif;background:#faf9f6;padding:24px;color:#1c1917;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
      <div style="background:#1b5e3f;color:#ffffff;padding:20px 24px;">
        <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:0.85;">Giò Chả Dũng Lý</div>
        <h1 style="margin:6px 0 0;font-size:20px;">Kết nối thông báo Email thành công!</h1>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 12px;">Xin chào, hệ thống email tự động của website <strong>Giò Chả Dũng Lý</strong> đã hoạt động ổn định.</p>
        <p style="margin:0 0 16px;">Từ bây giờ, mỗi khi có khách đặt Giò bò, Giò lợn, Giò thủ hoặc Chả mọc trên web, bạn sẽ nhận ngay email chi tiết đơn hàng tại hộp thư <strong>${escapeHtml(targetEmail)}</strong>.</p>
        <div style="font-size:12px;color:#57534e;margin-bottom:20px;">Thời gian kiểm tra: ${escapeHtml(nowStr)}</div>
        <a href="${escapeHtml(siteUrl)}/admin" style="display:inline-block;background:#1b5e3f;color:#ffffff;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:13px;">
          Mở trang quản lý đơn hàng
        </a>
      </div>
    </div>
  </div>`;
  const text = `Ket noi thong bao email website Gio Cha Dung Ly thanh cong luc ${nowStr}. Quan ly don hang: ${siteUrl}/admin`;

  return sendRawEmail({ creds, to: targetEmail, subject, html, text });
}
