import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getConfiguredServerEmailChannel } from "@/lib/email";
import { getSettings, getStorageMode, listOrders } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  const [orders, settings] = await Promise.all([listOrders(), getSettings()]);
  const emailChannel = await getConfiguredServerEmailChannel(
    settings.notificationEmail
  );

  return NextResponse.json({
    orders,
    storageMode: getStorageMode(),
    emailChannel,
  });
}
