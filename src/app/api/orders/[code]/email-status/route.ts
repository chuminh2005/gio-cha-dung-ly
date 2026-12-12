import { NextRequest, NextResponse } from "next/server";
import { getOrderByCode, saveOrder } from "@/lib/storage";
import type { EmailStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES: EmailStatus[] = [
  "sent",
  "needs_activation",
  "failed",
];

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = await request.json();
    const customerPhone = String(body.customerPhone || "").replace(/\D/g, "");
    const status = body.status as EmailStatus;
    const errorMessage = body.error ? String(body.error).slice(0, 200) : undefined;

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid email status" }, { status: 400 });
    }

    const order = await getOrderByCode(code);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const storedDigits = order.customerPhone.replace(/\D/g, "");
    if (!customerPhone || customerPhone !== storedDigits) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    order.emailStatus = status;
    order.emailChannel = "formsubmit";
    if (errorMessage) {
      order.emailError = errorMessage;
    } else {
      delete order.emailError;
    }
    order.updatedAt = new Date().toISOString();

    await saveOrder(order);
    return NextResponse.json({ ok: true, emailStatus: order.emailStatus });
  } catch {
    return NextResponse.json({ error: "Could not update email status" }, { status: 500 });
  }
}
