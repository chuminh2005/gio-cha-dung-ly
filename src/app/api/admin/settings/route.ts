import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/auth";
import { getConfiguredServerEmailChannel } from "@/lib/email";
import { getSettings, getStorageMode, saveSettings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  const settings = await getSettings();
  const emailChannel = await getConfiguredServerEmailChannel(
    settings.notificationEmail
  );

  return NextResponse.json({
    settings,
    storageMode: getStorageMode(),
    emailChannel,
  });
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const s = body.settings || {};

    const saved = await saveSettings({
      shopName: String(s.shopName || "Giò Chả Dũng Lý").trim(),
      tagline: String(s.tagline || "").trim(),
      phone: String(s.phone || "").trim(),
      zaloPhone: String(s.zaloPhone || s.phone || "").trim(),
      notificationEmail: String(s.notificationEmail || "").trim(),
      address: String(s.address || "").trim(),
      deliveryLocalNote: String(s.deliveryLocalNote || "").trim(),
      deliveryProvinceNote: String(s.deliveryProvinceNote || "").trim(),
      openHours: String(s.openHours || "").trim(),
      bankNote: String(s.bankNote || "").trim(),
    });

    metric("admin.settings_updated", 1, { outcome: "success" });

    return NextResponse.json({ ok: true, settings: saved });
  } catch {
    return NextResponse.json(
      { error: "Không thể lưu cài đặt cửa hàng." },
      { status: 400 }
    );
  }
}
