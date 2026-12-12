import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOrderByCode, saveOrder } from "@/lib/storage";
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
    const status = body.status as OrderStatus;

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    }

    const order = await getOrderByCode(code);
    if (!order) {
      return NextResponse.json({ error: "Không tìm thấy đơn hàng." }, { status: 404 });
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    await saveOrder(order);

    metric("admin.order_status_updated", 1, { status });

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    console.error("Failed to update order status:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật trạng thái đơn hàng." },
      { status: 500 }
    );
  }
}
