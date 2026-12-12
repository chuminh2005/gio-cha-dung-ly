"use client";

import { useState } from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { DELIVERY_LABELS, PACKAGING_LABELS } from "@/lib/defaults";
import {
  buildOrderPlainSummary,
  formatKg,
  formatPhoneDisplay,
  formatVnd,
} from "@/lib/format";
import type {
  CartItem,
  DeliveryMethod,
  EmailStatus,
  Order,
  PackagingOption,
  ShopSettings,
} from "@/lib/types";

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: ShopSettings;
  onUpdateWeight: (key: string, deltaKg: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const TIME_PRESETS = [
  "Giao sớm nhất hôm nay",
  "Sáng mai (7h – 10h)",
  "Chiều mai (14h – 17h)",
  "Cuối tuần này",
];

export function CartCheckoutDrawer({
  open,
  onClose,
  items,
  settings,
  onUpdateWeight,
  onRemoveItem,
  onClearCart,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("local");
  const [address, setAddress] = useState("");
  const [packaging, setPackaging] = useState<PackagingOption>("banana-leaf");
  const [preferredTime, setPreferredTime] = useState(TIME_PRESETS[0]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [emailStatus, setEmailStatus] = useState<EmailStatus>("pending_client");
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const totalWeightKg =
    Math.round(items.reduce((sum, item) => sum + item.weightKg, 0) * 10) / 10;
  const subtotal = items.reduce(
    (sum, item) => sum + Math.round(item.pricePerKg * item.weightKg),
    0
  );

  function handleDeliveryChange(method: DeliveryMethod) {
    setDeliveryMethod(method);
    if (method === "province" && packaging === "banana-leaf") {
      setPackaging("vacuum");
    }
  }

  async function dispatchFormSubmitNotification(
    order: Order,
    targetEmail: string
  ) {
    const itemsText = order.items
      .map(
        (i, idx) =>
          `${idx + 1}. ${i.productName}${i.variant ? ` (${i.variant})` : ""} — ${formatKg(i.weightKg)} x ${formatVnd(i.pricePerKg)}/kg = ${formatVnd(i.lineTotal)}`
      )
      .join(" | ");

    try {
      const res = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            _subject: `[Giò Chả Dũng Lý] Đơn mới #${order.code} — ${order.customerName} (${formatVnd(order.subtotal)})`,
            _template: "table",
            _captcha: "false",
            "Mã đơn hàng": order.code,
            "Khách hàng": order.customerName,
            "Số điện thoại": order.customerPhone,
            "Hình thức giao":
              DELIVERY_LABELS[order.deliveryMethod] || order.deliveryMethod,
            "Địa chỉ nhận hàng": order.address,
            "Thời gian nhận": order.preferredTime,
            "Đóng gói": PACKAGING_LABELS[order.packaging] || order.packaging,
            "Chi tiết món": itemsText,
            "Tổng khối lượng": formatKg(order.totalWeightKg),
            "Tổng tạm tính": formatVnd(order.subtotal),
            "Ghi chú": order.note || "Không có",
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      const msg = String(data.message || "");
      let nextStatus: EmailStatus = "sent";
      if (!res.ok || data.success === "false" || data.success === false) {
        nextStatus = /activat/i.test(msg) ? "needs_activation" : "failed";
      } else if (/activat/i.test(msg)) {
        nextStatus = "needs_activation";
      }

      setEmailStatus(nextStatus);

      await fetch(`/api/orders/${encodeURIComponent(order.code)}/email-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerPhone: order.customerPhone,
          status: nextStatus,
          error: nextStatus === "failed" ? msg : undefined,
        }),
      }).catch(() => {});
    } catch {
      setEmailStatus("failed");
      await fetch(`/api/orders/${encodeURIComponent(order.code)}/email-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerPhone: order.customerPhone,
          status: "failed",
          error: "Client FormSubmit network error",
        }),
      }).catch(() => {});
    }
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryMethod,
          address,
          packaging,
          preferredTime,
          note,
          items: items.map((item) => ({
            productId: item.productId,
            weightKg: item.weightKg,
            variant: item.variant,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error || "Không thể đặt hàng lúc này. Vui lòng thử lại."
        );
        setSubmitting(false);
        return;
      }

      const order = data.order as Order;
      setCreatedOrder(order);
      setEmailStatus(data.email?.status || "sent");
      onClearCart();
      setStep("success");

      if (
        data.email?.channel === "formsubmit" &&
        data.email?.targetEmail
      ) {
        void dispatchFormSubmitNotification(order, data.email.targetEmail);
      }
    } catch {
      setErrorMsg("Mất kết nối mạng. Vui lòng thử lại hoặc gọi trực tiếp.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopySummary() {
    if (!createdOrder) return;
    try {
      await navigator.clipboard.writeText(buildOrderPlainSummary(createdOrder));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard error
    }
  }

  async function handleSendZalo() {
    if (!createdOrder) return;
    await handleCopySummary();
    const cleanPhone = (settings.zaloPhone || settings.phone).replace(/\D/g, "");
    window.open(`https://zalo.me/${cleanPhone}`, "_blank", "noopener,noreferrer");
  }

  function handleResetAndClose() {
    setStep("cart");
    setCreatedOrder(null);
    setErrorMsg(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng và đặt hàng"
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e9e6df] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f2] text-[#1b5e3f]">
              <ShoppingBag className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#181a18]">
                {step === "cart" && "Giỏ hàng của bạn"}
                {step === "checkout" && "Thông tin đặt hàng"}
                {step === "success" && "Đặt hàng thành công"}
              </h2>
              <p className="text-xs text-[#565b56]">
                {step === "success" && createdOrder
                  ? `Mã đơn: ${createdOrder.code}`
                  : `${items.length} món • ${formatKg(totalWeightKg)}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#565b56] transition hover:bg-[#f4f2ec] hover:text-[#181a18]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === "cart" && (
            <>
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#faf9f6] text-[#9a9f9a]">
                    <ShoppingBag className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#181a18]">
                    Giỏ hàng đang trống
                  </h3>
                  <p className="mt-1.5 max-w-xs text-sm text-[#565b56]">
                    Chọn giò bò, giò lợn, giò thủ hoặc chả mọc theo cân ở thực
                    đơn bên ngoài nhé.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-5 rounded-xl bg-[#1b5e3f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#154a32]"
                  >
                    Xem thực đơn ngay
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-3.5 rounded-2xl border border-[#e9e6df] bg-[#faf9f6]/60 p-3.5"
                    >
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f1efe9]">
                        <Image
                          src={item.image}
                          alt={item.productName}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-[#181a18]">
                              {item.productName}
                            </div>
                            {item.variant && (
                              <div className="text-xs font-medium text-[#1b5e3f]">
                                {item.variant}
                              </div>
                            )}
                            <div className="text-xs text-[#565b56]">
                              {formatVnd(item.pricePerKg)} / kg
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            className="rounded-lg p-1 text-[#8c918c] transition hover:bg-red-50 hover:text-red-600"
                            aria-label={`Xóa ${item.productName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-lg border border-[#e2dfd7] bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateWeight(item.key, -0.5)}
                              className="flex h-7 w-7 items-center justify-center text-[#565b56] hover:text-[#181a18]"
                              aria-label="Giảm 0.5 kg"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[54px] text-center text-xs font-bold text-[#181a18]">
                              {formatKg(item.weightKg)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateWeight(item.key, 0.5)}
                              className="flex h-7 w-7 items-center justify-center text-[#565b56] hover:text-[#181a18]"
                              aria-label="Tăng 0.5 kg"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="text-sm font-bold text-[#b84a27]">
                            {formatVnd(
                              Math.round(item.pricePerKg * item.weightKg)
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === "checkout" && (
            <form
              id="checkout-order-form"
              onSubmit={handleSubmitOrder}
              className="space-y-4"
            >
              {/* Compact summary */}
              <div className="rounded-2xl border border-[#dcebe2] bg-[#eef7f2]/60 p-3.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#154a32]">
                  <span>Đơn hàng ({formatKg(totalWeightKg)})</span>
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className="underline hover:text-[#1b5e3f]"
                  >
                    Chỉnh lại món
                  </button>
                </div>
                <ul className="mt-2 space-y-1 text-[#3d453f]">
                  {items.map((item) => (
                    <li key={item.key} className="flex justify-between gap-2">
                      <span>
                        • {item.productName}
                        {item.variant ? ` (${item.variant})` : ""} ×{" "}
                        {formatKg(item.weightKg)}
                      </span>
                      <span className="font-semibold">
                        {formatVnd(item.pricePerKg * item.weightKg)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                    Họ và tên người nhận <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="VD: Nguyễn Văn An"
                    className="w-full rounded-xl border border-[#ddd9d0] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/15"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                    Số điện thoại <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="VD: 0987 654 321"
                    className="w-full rounded-xl border border-[#ddd9d0] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/15"
                  />
                </div>
              </div>

              {/* Delivery method */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                  Hình thức giao hàng <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleDeliveryChange("local")}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      deliveryMethod === "local"
                        ? "border-[#1b5e3f] bg-[#eef7f2]/70 ring-1 ring-[#1b5e3f]"
                        : "border-[#ddd9d0] bg-white hover:border-[#b9d6c6]"
                    }`}
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    <div>
                      <div className="text-xs font-bold text-[#181a18]">
                        Giao hàng tận nơi
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#565b56]">
                        Giao tươi nóng trong ngày
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeliveryChange("province")}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      deliveryMethod === "province"
                        ? "border-[#1b5e3f] bg-[#eef7f2]/70 ring-1 ring-[#1b5e3f]"
                        : "border-[#ddd9d0] bg-white hover:border-[#b9d6c6]"
                    }`}
                  >
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    <div>
                      <div className="text-xs font-bold text-[#181a18]">
                        Giao tỉnh toàn quốc
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#565b56]">
                        Hút chân không + thùng giữ lạnh
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                  Địa chỉ nhận hàng chi tiết{" "}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Số nhà, đường/thôn, phường/xã, quận/huyện, tỉnh/thành phố..."
                  className="w-full rounded-xl border border-[#ddd9d0] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/15"
                />
              </div>

              {/* Packaging */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                  Yêu cầu đóng gói (miễn phí)
                </label>
                <div className="space-y-2">
                  {(
                    Object.keys(PACKAGING_LABELS) as PackagingOption[]
                  ).map((opt) => (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                        packaging === opt
                          ? "border-[#1b5e3f] bg-[#eef7f2]/60 font-semibold text-[#154a32]"
                          : "border-[#e5e2da] bg-white text-[#565b56]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="packaging"
                        value={opt}
                        checked={packaging === opt}
                        onChange={() => setPackaging(opt)}
                        className="accent-[#1b5e3f]"
                      />
                      <Package className="h-3.5 w-3.5 shrink-0" />
                      <span>{PACKAGING_LABELS[opt]}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Preferred time */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                  Thời gian nhận mong muốn
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {TIME_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPreferredTime(preset)}
                      className={`rounded-lg border px-2.5 py-1 text-xs transition ${
                        preferredTime === preset
                          ? "border-[#1b5e3f] bg-[#1b5e3f] font-medium text-white"
                          : "border-[#e5e2da] bg-[#faf9f6] text-[#565b56]"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  placeholder="Hoặc nhập ngày giờ cụ thể..."
                  className="w-full rounded-xl border border-[#ddd9d0] bg-white px-3.5 py-2 text-xs outline-none transition focus:border-[#1b5e3f]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                  Ghi chú thêm cho quán (nếu có)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Chia giúp 2 túi 0.5kg, làm ít tiêu, gọi trước khi giao..."
                  className="w-full rounded-xl border border-[#ddd9d0] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1b5e3f]"
                />
              </div>

              <p className="text-[11px] leading-relaxed text-[#565b56]">
                {settings.bankNote} Phí vận chuyển (nếu giao tỉnh) sẽ được quán
                báo rõ khi gọi điện xác nhận.
              </p>
            </form>
          )}

          {step === "success" && createdOrder && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#cce4d6] bg-[#eef7f2] p-5 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#1b5e3f]" />
                <h3 className="mt-3 text-lg font-bold text-[#103b28]">
                  Cảm ơn {createdOrder.customerName}!
                </h3>
                <p className="mt-1 text-sm text-[#2c523e]">
                  Đơn hàng của bạn đã được ghi nhận. Quán{" "}
                  <strong>{settings.shopName}</strong> sẽ liên hệ sớm để xác
                  nhận.
                </p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#1b5e3f] shadow-xs">
                  Mã đơn: {createdOrder.code}
                </div>
              </div>

              {/* Email notification indicator */}
              <div className="flex items-start gap-2.5 rounded-xl border border-[#e9e6df] bg-[#faf9f6] p-3.5 text-xs text-[#565b56]">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#1b5e3f]" />
                <div>
                  {emailStatus === "sent" && (
                    <span>
                      Đã gửi thông báo đơn hàng trực tiếp tới email của quán (
                      <strong>{settings.notificationEmail}</strong>).
                    </span>
                  )}
                  {emailStatus === "pending_client" && (
                    <span>
                      Đang gửi thông báo đơn hàng tới email của quán...
                    </span>
                  )}
                  {emailStatus === "needs_activation" && (
                    <span>
                      Đơn hàng đã lưu an toàn vào hệ thống quản lý. (Chủ quán
                      chỉ cần bấm xác nhận 1 lần trong hộp thư{" "}
                      <strong>{settings.notificationEmail}</strong> để kích hoạt
                      nhận email tự động).
                    </span>
                  )}
                  {emailStatus === "failed" && (
                    <span>
                      Đơn hàng đã lưu an toàn vào hệ thống của quán. Bạn có thể
                      bấm gửi thêm qua Zalo hoặc gọi điện để được xác nhận ngay.
                    </span>
                  )}
                </div>
              </div>

              {/* Order breakdown */}
              <div className="rounded-2xl border border-[#e9e6df] bg-white p-4 text-sm">
                <div className="mb-2.5 font-bold text-[#181a18]">
                  Tóm tắt đơn hàng
                </div>
                <div className="space-y-1.5 text-xs text-[#565b56]">
                  <div>
                    <strong>Người nhận:</strong> {createdOrder.customerName} —{" "}
                    {createdOrder.customerPhone}
                  </div>
                  <div>
                    <strong>Hình thức:</strong>{" "}
                    {DELIVERY_LABELS[createdOrder.deliveryMethod]}
                  </div>
                  <div>
                    <strong>Địa chỉ:</strong> {createdOrder.address}
                  </div>
                  <div>
                    <strong>Đóng gói:</strong>{" "}
                    {PACKAGING_LABELS[createdOrder.packaging]}
                  </div>
                  <div>
                    <strong>Thời gian nhận:</strong>{" "}
                    {createdOrder.preferredTime}
                  </div>
                </div>

                <div className="mt-3 divide-y divide-[#f0ede6] border-t border-[#f0ede6] pt-2 text-xs">
                  {createdOrder.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="flex items-center justify-between py-2"
                    >
                      <div>
                        <div className="font-semibold text-[#181a18]">
                          {item.productName}
                          {item.variant ? ` (${item.variant})` : ""}
                        </div>
                        <div className="text-[#565b56]">
                          {formatKg(item.weightKg)} ×{" "}
                          {formatVnd(item.pricePerKg)}/kg
                        </div>
                      </div>
                      <div className="font-bold text-[#181a18]">
                        {formatVnd(item.lineTotal)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-2 flex items-center justify-between border-t border-[#e9e6df] pt-3">
                  <span className="text-xs font-semibold text-[#565b56]">
                    Tổng tạm tính ({formatKg(createdOrder.totalWeightKg)})
                  </span>
                  <span className="text-lg font-bold text-[#b84a27]">
                    {formatVnd(createdOrder.subtotal)}
                  </span>
                </div>
              </div>

              {/* Quick Zalo / Call / Copy actions */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleSendZalo}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#0068ff] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#0057d6]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Gửi đơn qua Zalo
                </button>
                <a
                  href={`tel:${settings.phone.replace(/\D/g, "")}`}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#1b5e3f] bg-white px-4 py-3 text-xs font-semibold text-[#1b5e3f] transition hover:bg-[#eef7f2]"
                >
                  <Phone className="h-4 w-4" />
                  Gọi {formatPhoneDisplay(settings.phone)}
                </a>
              </div>

              <button
                type="button"
                onClick={handleCopySummary}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e5e2da] bg-[#faf9f6] px-4 py-2.5 text-xs font-semibold text-[#181a18] transition hover:bg-[#f0ede6]"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "Đã sao chép nội dung đơn hàng ✓" : "Sao chép thông tin đơn hàng"}
              </button>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        {step === "cart" && items.length > 0 && (
          <div className="border-t border-[#e9e6df] bg-[#faf9f6] px-5 py-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-xs text-[#565b56]">
                Tổng khối lượng:{" "}
                <strong className="text-[#181a18]">
                  {formatKg(totalWeightKg)}
                </strong>
              </div>
              <div className="text-right">
                <div className="text-xs text-[#565b56]">Tạm tính</div>
                <div className="text-xl font-bold text-[#b84a27]">
                  {formatVnd(subtotal)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep("checkout")}
              className="w-full rounded-xl bg-[#1b5e3f] py-3.5 text-sm font-semibold text-white transition hover:bg-[#154a32]"
            >
              Tiếp tục nhập địa chỉ đặt hàng
            </button>
          </div>
        )}

        {step === "checkout" && (
          <div className="border-t border-[#e9e6df] bg-[#faf9f6] px-5 py-4">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="font-medium text-[#565b56]">
                Tổng tiền hàng ({formatKg(totalWeightKg)})
              </span>
              <span className="text-xl font-bold text-[#b84a27]">
                {formatVnd(subtotal)}
              </span>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep("cart")}
                className="rounded-xl border border-[#ddd9d0] bg-white px-4 py-3 text-sm font-semibold text-[#181a18] transition hover:bg-[#f4f2ec]"
              >
                Quay lại
              </button>
              <button
                type="submit"
                form="checkout-order-form"
                disabled={submitting}
                className="flex-1 rounded-xl bg-[#1b5e3f] py-3 text-sm font-semibold text-white transition hover:bg-[#154a32] disabled:opacity-60"
              >
                {submitting ? "Đang gửi đơn hàng..." : "Xác nhận đặt hàng"}
              </button>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="border-t border-[#e9e6df] bg-[#faf9f6] px-5 py-4">
            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full rounded-xl bg-[#1b5e3f] py-3 text-sm font-semibold text-white transition hover:bg-[#154a32]"
            >
              Quay lại trang chủ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
