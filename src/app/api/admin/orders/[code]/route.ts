import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/auth";
import { sendOrderEmailFromServer } from "@/lib/email";
import {
  deleteOrderByCode,
  getOrderByCode,
  getSettings,
  saveOrder,
} from "@/lib/storage";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_STATUSES: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "shipping",
  "completed",
  "cancelled",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const { code } = await context.params;
    const body = await request.json();

    const order = await getOrderByCode(code);
    if (!order) {
      return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
    }

    // Optional: resend notification email for an existing order
    if (body.action === "resend_email") {
      const settings = await getSettings();
      const result = await sendOrderEmailFromServer(
        order,
        settings.notificationEmail,
        request.nextUrl.origin
      );
      order.emailStatus = result.status;
      order.emailChannel = result.channel;
      if (result.error) {
        order.emailError = result.error;
      } else {
        delete order.emailError;
      }
      order.updatedAt = new Date().toISOString();
      await saveOrder(order);

      return NextResponse.json({
        ok: result.status === "sent",
        order,
        error: result.error,
      });
    }

    const status = body.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    await saveOrder(order);

    metric("admin.order_status_updated", 1, { status });

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    console.error("Failed to update order:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật đơn hàng." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  const { code } = await context.params;
  const deleted = await deleteOrderByCode(code);
  if (!deleted) {
    return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
  }

  metric("admin.order_deleted", 1, { outcome: "success" });
  return NextResponse.json({ ok: true });
}
