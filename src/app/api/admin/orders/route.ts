import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getConfiguredServerEmailChannel } from "@/lib/email";
import { getStorageMode, listOrders } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  const orders = await listOrders();
  return NextResponse.json({
    orders,
    storageMode: getStorageMode(),
    emailChannel: getConfiguredServerEmailChannel(),
  });
}
