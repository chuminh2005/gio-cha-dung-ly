import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { sendOrderEmailFromServer } from "@/lib/email";
import {
  getCatalog,
  getOrderByCode,
  getSettings,
  saveOrder,
} from "@/lib/storage";
import type {
  DeliveryMethod,
  Order,
  OrderItem,
  PackagingOption,
} from "@/lib/types";

export const dynamic = "force-dynamic";

function generateOrderCode(): string {
  const now = new Date();
  const vn = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const yy = String(vn.getUTCFullYear()).slice(-2);
  const mm = String(vn.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(vn.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `DL-${yy}${mm}${dd}-${rand}`;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^0-9+]/g, "").trim();
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") || "";
  const phone = normalizePhone(request.nextUrl.searchParams.get("phone") || "");

  if (!code.trim() || phone.length < 4) {
    return NextResponse.json(
      { error: "Vui lòng nhập mã đơn hàng và số điện thoại đã đặt." },
      { status: 400 }
    );
  }

  const order = await getOrderByCode(code);
  if (!order) {
    return NextResponse.json(
      { error: "Không tìm thấy đơn hàng với mã này." },
      { status: 404 }
    );
  }

  const orderPhoneDigits = normalizePhone(order.customerPhone);
  const inputDigits = phone.replace(/\D/g, "");
  const storedDigits = orderPhoneDigits.replace(/\D/g, "");

  if (
    !inputDigits ||
    !storedDigits.endsWith(inputDigits.slice(-4)) ||
    (inputDigits.length >= 8 && storedDigits !== inputDigits)
  ) {
    return NextResponse.json(
      { error: "Số điện thoại không khớp với mã đơn hàng này." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    order: {
      code: order.code,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      status: order.status,
      customerName: order.customerName,
      deliveryMethod: order.deliveryMethod,
      packaging: order.packaging,
      preferredTime: order.preferredTime,
      items: order.items,
      totalWeightKg: order.totalWeightKg,
      subtotal: order.subtotal,
    },
  });
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();

  try {
    const body = await request.json();

    const customerName = String(body.customerName || "").trim();
    const customerPhone = normalizePhone(String(body.customerPhone || ""));
    const address = String(body.address || "").trim();
    const deliveryMethod: DeliveryMethod =
      body.deliveryMethod === "province" ? "province" : "local";
    const packaging: PackagingOption =
      body.packaging === "vacuum" || body.packaging === "sliced"
        ? body.packaging
        : "banana-leaf";
    const preferredTime = String(body.preferredTime || "").trim().slice(0, 120);
    const note = String(body.note || "").trim().slice(0, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ và tên người nhận." },
        { status: 400 }
      );
    }
    if (customerPhone.replace(/\D/g, "").length < 8) {
      return NextResponse.json(
        { error: "Vui lòng nhập số điện thoại hợp lệ để quán liên hệ." },
        { status: 400 }
      );
    }
    if (address.length < 5) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ nhận hàng cụ thể." },
        { status: 400 }
      );
    }
    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Giỏ hàng đang trống. Vui lòng chọn ít nhất 1 món." },
        { status: 400 }
      );
    }

    const [catalog, settings] = await Promise.all([getCatalog(), getSettings()]);
    const productMap = new Map(catalog.map((p) => [p.id, p]));

    const items: OrderItem[] = [];
    for (const raw of rawItems) {
      const productId = String(raw.productId || "");
      const product = productMap.get(productId);
      if (!product || !product.available) {
        return NextResponse.json(
          { error: "Có sản phẩm không hợp lệ hoặc đã tạm hết hàng." },
          { status: 400 }
        );
      }

      const rawWeight = Number(raw.weightKg);
      if (!Number.isFinite(rawWeight) || rawWeight < 0.2 || rawWeight > 50) {
        return NextResponse.json(
          {
            error: `Khối lượng cho "${product.name}" phải từ 0.2 kg đến 50 kg.`,
          },
          { status: 400 }
        );
      }

      const weightKg = Math.round(rawWeight * 10) / 10;
      const variant = raw.variant ? String(raw.variant).trim().slice(0, 80) : undefined;
      const lineTotal = Math.round(product.pricePerKg * weightKg);

      items.push({
        productId: product.id,
        productName: product.name,
        variant,
        pricePerKg: product.pricePerKg,
        weightKg,
        lineTotal,
      });
    }

    const totalWeightKg =
      Math.round(items.reduce((sum, i) => sum + i.weightKg, 0) * 10) / 10;
    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const now = new Date().toISOString();
    const code = generateOrderCode();

    const order: Order = {
      id: crypto.randomUUID(),
      code,
      createdAt: now,
      updatedAt: now,
      status: "new",
      customerName,
      customerPhone,
      deliveryMethod,
      address,
      preferredTime: preferredTime || "Giao sớm nhất có thể",
      packaging,
      note,
      items,
      totalWeightKg,
      subtotal,
      emailStatus: "pending_client",
      emailChannel: "pending",
    };

    const siteUrl = request.nextUrl.origin;
    const emailResult = await sendOrderEmailFromServer(
      order,
      settings.notificationEmail,
      siteUrl
    );

    order.emailStatus = emailResult.status;
    order.emailChannel = emailResult.channel;
    if (emailResult.error) {
      order.emailError = emailResult.error;
    }

    await saveOrder(order);

    metric("orders.created", 1, {
      outcome: "success",
      delivery_method: deliveryMethod,
    });
    metric("orders.weight_kg", totalWeightKg, {
      delivery_method: deliveryMethod,
    });
    metric("orders.email_notification", 1, {
      outcome: emailResult.status,
      channel: emailResult.channel,
    });

    return NextResponse.json({
      ok: true,
      order,
      email: {
        status: emailResult.status,
        channel: emailResult.channel,
        targetEmail:
          emailResult.channel === "formsubmit"
            ? emailResult.targetEmail
            : undefined,
      },
    });
  } catch (error) {
    metric("orders.created", 1, { outcome: "error" });
    console.error("Failed to create order:", error);
    return NextResponse.json(
      { error: "Có lỗi khi tạo đơn hàng. Vui lòng thử lại hoặc gọi 039983677." },
      { status: 500 }
    );
  } finally {
    metric("orders.duration_ms", performance.now() - startedAt);
  }
}
