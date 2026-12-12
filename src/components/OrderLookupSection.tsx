"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import {
  DELIVERY_LABELS,
  ORDER_STATUS_LABELS,
  PACKAGING_LABELS,
} from "@/lib/defaults";
import { formatDateTimeVi, formatKg, formatVnd } from "@/lib/format";
import type { OrderItem } from "@/lib/types";

interface TrackedOrder {
  code: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  customerName: string;
  deliveryMethod: string;
  packaging: string;
  preferredTime: string;
  items: OrderItem[];
  totalWeightKg: number;
  subtotal: number;
}

export function OrderLookupSection() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedOrder | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const params = new URLSearchParams({
        code: code.trim().toUpperCase(),
        phone: phone.trim(),
      });
      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Không tìm thấy đơn hàng.");
      } else {
        setResult(data.order);
      }
    } catch {
      setError("Không thể tra cứu lúc này. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  const statusMeta = result
    ? ORDER_STATUS_LABELS[result.status] || ORDER_STATUS_LABELS.new
    : null;

  return (
    <section
      id="tra-cuu"
      className="border-t border-[#e9e6df] bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#e9e6df] bg-[#faf9f6] p-6 sm:p-10">
          <div className="max-w-xl">
            <span className="text-xs font-semibold tracking-wider text-[#1b5e3f] uppercase">
              Theo dõi đơn hàng
            </span>
            <h2 className="mt-2 font-serif text-2xl font-bold text-[#181a18] sm:text-3xl">
              Tra cứu trạng thái đơn hàng
            </h2>
            <p className="mt-2 text-sm text-[#565b56]">
              Nhập mã đơn (VD: <span className="font-mono">DL-261209-XXXX</span>
              ) và số điện thoại đã đặt để kiểm tra tiến độ làm hàng & giao
              hàng.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-12"
          >
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Mã đơn hàng (VD: DL-...)"
              className="rounded-xl border border-[#ddd9d0] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1b5e3f] sm:col-span-5"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại đặt hàng"
              className="rounded-xl border border-[#ddd9d0] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1b5e3f] sm:col-span-4"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#154a32] disabled:opacity-60 sm:col-span-3"
            >
              <Search className="h-4 w-4" />
              {loading ? "Đang tìm..." : "Kiểm tra"}
            </button>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {error}
            </div>
          )}

          {result && statusMeta && (
            <div className="mt-6 rounded-2xl border border-[#e5e2da] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0ede6] pb-4">
                <div>
                  <div className="text-xs text-[#565b56]">Mã đơn hàng</div>
                  <div className="text-lg font-bold text-[#181a18]">
                    {result.code}
                  </div>
                  <div className="text-xs text-[#565b56]">
                    Đặt lúc {formatDateTimeVi(result.createdAt)} • Khách hàng:{" "}
                    {result.customerName}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold ${statusMeta.color}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-[#565b56] sm:grid-cols-3">
                <div>
                  <strong className="text-[#181a18]">Hình thức:</strong>{" "}
                  {DELIVERY_LABELS[result.deliveryMethod] ||
                    result.deliveryMethod}
                </div>
                <div>
                  <strong className="text-[#181a18]">Đóng gói:</strong>{" "}
                  {PACKAGING_LABELS[result.packaging] || result.packaging}
                </div>
                <div>
                  <strong className="text-[#181a18]">Thời gian nhận:</strong>{" "}
                  {result.preferredTime}
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#f2efe8] border-t border-[#f2efe8] text-sm">
                {result.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="flex items-center justify-between py-2.5 text-xs sm:text-sm"
                  >
                    <span>
                      {item.productName}
                      {item.variant ? ` (${item.variant})` : ""} —{" "}
                      <strong>{formatKg(item.weightKg)}</strong>
                    </span>
                    <span className="font-semibold text-[#181a18]">
                      {formatVnd(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[#e9e6df] pt-3">
                <span className="text-xs font-semibold text-[#565b56]">
                  Tổng khối lượng: {formatKg(result.totalWeightKg)}
                </span>
                <span className="text-base font-bold text-[#b84a27]">
                  {formatVnd(result.subtotal)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
