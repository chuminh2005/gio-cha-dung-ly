import { DELIVERY_LABELS, PACKAGING_LABELS } from "./defaults";
import type { Order } from "./types";

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + "đ";
}

export function formatKg(weightKg: number): string {
  const rounded = Math.round(weightKg * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)} kg`;
}

export function formatDateTimeVi(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 9) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return phone;
}

export function buildOrderPlainSummary(order: Order): string {
  const lines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.productName}${item.variant ? ` (${item.variant})` : ""} — ${formatKg(item.weightKg)} x ${formatVnd(item.pricePerKg)}/kg = ${formatVnd(item.lineTotal)}`
  );

  return [
    `ĐƠN HÀNG MỚI - GIÒ CHẢ DŨNG LÝ`,
    `Mã đơn: ${order.code}`,
    `Thời gian: ${formatDateTimeVi(order.createdAt)}`,
    `Khách hàng: ${order.customerName}`,
    `Số điện thoại: ${order.customerPhone}`,
    `Hình thức giao: ${DELIVERY_LABELS[order.deliveryMethod] || order.deliveryMethod}`,
    `Địa chỉ: ${order.address}`,
    `Thời gian nhận: ${order.preferredTime || "Sớm nhất có thể"}`,
    `Đóng gói: ${PACKAGING_LABELS[order.packaging] || order.packaging}`,
    `--- CHI TIẾT ĐẶT HÀNG ---`,
    ...lines,
    `Tổng khối lượng: ${formatKg(order.totalWeightKg)}`,
    `Tổng tiền hàng (tạm tính): ${formatVnd(order.subtotal)}`,
    order.note ? `Ghi chú: ${order.note}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}
