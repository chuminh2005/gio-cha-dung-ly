"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Database,
  Leaf,
  Lock,
  LogOut,
  Mail,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  Tag,
  Upload,
} from "lucide-react";
import {
  DELIVERY_LABELS,
  ORDER_STATUS_LABELS,
  PACKAGING_LABELS,
} from "@/lib/defaults";
import { formatDateTimeVi, formatKg, formatVnd } from "@/lib/format";
import type { Order, OrderStatus, Product, ShopSettings } from "@/lib/types";

const STATUS_KEYS: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "shipping",
  "completed",
  "cancelled",
];

export function AdminDashboard({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<"orders" | "catalog" | "settings">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [storageMode, setStorageMode] = useState<string>("vercel-blob");
  const [emailChannel, setEmailChannel] = useState<string>("formsubmit");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Order filters
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Test email state
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailNotice, setTestEmailNotice] = useState<string | null>(null);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, catalogRes, settingsRes] = await Promise.all([
        fetch("/api/admin/orders"),
        fetch("/api/admin/catalog"),
        fetch("/api/admin/settings"),
      ]);

      if (ordersRes.status === 401) {
        setAuthenticated(false);
        return;
      }

      const [ordersData, catalogData, settingsData] = await Promise.all([
        ordersRes.json(),
        catalogRes.json(),
        settingsRes.json(),
      ]);

      setOrders(ordersData.orders || []);
      setStorageMode(ordersData.storageMode || "vercel-blob");
      setEmailChannel(ordersData.emailChannel || "formsubmit");
      setProducts(catalogData.products || []);
      setSettings(settingsData.settings || null);
    } catch {
      showToast("Không thể tải dữ liệu quản trị.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (authenticated) {
      void loadAll();
    }
  }, [authenticated, loadAll]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Mật khẩu không đúng.");
      } else {
        setAuthenticated(true);
        setPassword("");
      }
    } catch {
      setAuthError("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  }

  async function handleUpdateOrderStatus(code: string, status: OrderStatus) {
    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(code)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );
      const data = await res.json();
      if (res.ok && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.code === code ? data.order : o))
        );
        showToast(`Đã cập nhật đơn ${code} → ${ORDER_STATUS_LABELS[status].label}`);
      } else {
        showToast(data.error || "Không thể cập nhật trạng thái.");
      }
    } catch {
      showToast("Lỗi kết nối khi cập nhật trạng thái.");
    }
  }

  function updateProductField<K extends keyof Product>(
    index: number,
    key: K,
    value: Product[K]
  ) {
    setProducts((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, [key]: value } : p))
    );
  }

  function handleAddNewProduct() {
    const idx = products.length + 1;
    const id = `mon-moi-${Date.now()}`;
    setProducts((prev) => [
      ...prev,
      {
        id,
        slug: id,
        name: "Món chả / mọc mới",
        shortName: "Món mới",
        category: "cha-moc",
        pricePerKg: 200000,
        badge: "Món mới",
        description: "Làm mới mỗi sáng từ thịt tươi nóng, bán theo cân.",
        ingredients: "Thịt lợn tươi, gia vị truyền thống",
        preservation: "Ngăn mát 4–6 ngày hoặc hút chân không",
        image: "/api/media/hero-gio-cha.jpg",
        available: true,
        sortOrder: idx,
      },
    ]);
  }

  async function handleUploadProductImage(index: number, file: File) {
    setUploadingIdx(index);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/images", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        updateProductField(index, "image", data.url);
        showToast("Đã tải ảnh mới lên! Nhấn 'Lưu bảng giá' để cập nhật.");
      } else {
        showToast(data.error || "Không thể tải ảnh lên.");
      }
    } catch {
      showToast("Lỗi kết nối khi tải ảnh lên.");
    } finally {
      setUploadingIdx(null);
    }
  }

  async function handleSaveCatalog() {
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products }),
      });
      const data = await res.json();
      if (res.ok && data.products) {
        setProducts(data.products);
        showToast("Đã lưu bảng giá & sản phẩm lên trang chủ ✓");
      } else {
        showToast(data.error || "Không thể lưu sản phẩm.");
      }
    } catch {
      showToast("Lỗi kết nối khi lưu sản phẩm.");
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setSettings(data.settings);
        showToast("Đã lưu cài đặt cửa hàng ✓");
      } else {
        showToast(data.error || "Không thể lưu cài đặt.");
      }
    } catch {
      showToast("Lỗi kết nối khi lưu cài đặt.");
    }
  }

  async function handleSendTestEmail() {
    if (!settings?.notificationEmail) return;
    setTestingEmail(true);
    setTestEmailNotice(null);
    try {
      const res = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(settings.notificationEmail)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            _subject: "[Giò Chả Dũng Lý] Email kiểm tra & kích hoạt thông báo đơn hàng",
            _template: "table",
            _captcha: "false",
            "Thông báo":
              "Đây là email thử nghiệm từ website Giò Chả Dũng Lý. Nếu đây là lần đầu tiên, hãy bấm nút Activate trong email từ FormSubmit để kích hoạt nhận đơn tự động!",
            "Thời gian kiểm tra": new Date().toLocaleString("vi-VN"),
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.success === "true" || data.success === true)) {
        setTestEmailNotice(
          `Đã gửi email kiểm tra đến ${settings.notificationEmail}! Hãy kiểm tra hộp thư (và mục Quảng cáo/Spam nếu lần đầu) — nếu thấy email xác nhận từ FormSubmit, bấm "Activate Form" 1 lần là xong vĩnh viễn.`
        );
      } else {
        setTestEmailNotice(
          `Phản hồi từ FormSubmit: ${data.message || "Vui lòng kiểm tra hộp thư để xác nhận kích hoạt lần đầu."}`
        );
      }
    } catch {
      setTestEmailNotice("Không thể kết nối FormSubmit lúc này. Vui lòng thử lại.");
    } finally {
      setTestingEmail(false);
    }
  }

  // Login screen
  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf9f6] px-4">
        <div className="w-full max-w-md rounded-3xl border border-[#e9e6df] bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1b5e3f] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-bold text-[#181a18]">
                Quản lý Giò Chả Dũng Lý
              </h1>
              <p className="text-xs text-[#565b56]">
                Đăng nhập để xem đơn hàng & chỉnh bảng giá
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {authError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {authError}
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#181a18]">
                Mật khẩu quản trị
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full rounded-xl border border-[#ddd9d0] px-4 py-3 text-sm outline-none transition focus:border-[#1b5e3f] focus:ring-2 focus:ring-[#1b5e3f]/15"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-[#1b5e3f] py-3 text-sm font-semibold text-white transition hover:bg-[#154a32] disabled:opacity-60"
            >
              {authLoading ? "Đang kiểm tra..." : "Đăng nhập quản lý"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#565b56] hover:text-[#1b5e3f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại trang bán hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Stats
  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  const newCount = orders.filter((o) => o.status === "new").length;
  const totalKg =
    Math.round(
      activeOrders.reduce((sum, o) => sum + o.totalWeightKg, 0) * 10
    ) / 10;
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.subtotal, 0);

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        o.code.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#181a18]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e9e6df] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b5e3f] text-white">
              <Leaf className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="font-serif text-base font-bold text-[#181a18]">
                Quản trị — Giò Chả Dũng Lý
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#565b56]">
                <Database className="h-3 w-3 text-[#1b5e3f]" />
                <span>
                  {storageMode === "vercel-blob"
                    ? "Đang lưu trên Vercel Blob (bảo mật)"
                    : "Chế độ lưu nội bộ"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2da] bg-white px-3 py-2 text-xs font-semibold text-[#181a18] hover:bg-[#faf9f6]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Làm mới
            </button>
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-xl border border-[#e5e2da] bg-white px-3 py-2 text-xs font-semibold text-[#1b5e3f] hover:bg-[#eef7f2] sm:inline-flex"
            >
              Xem trang web
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Thoát
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-2xl bg-[#181a18] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-[#7de2ab]" />
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#e9e6df] bg-white p-4">
            <div className="text-xs font-medium text-[#565b56]">
              Tổng số đơn hàng
            </div>
            <div className="mt-1 text-2xl font-bold text-[#181a18]">
              {orders.length}
            </div>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <div className="text-xs font-medium text-amber-800">
              Đơn mới chờ gọi xác nhận
            </div>
            <div className="mt-1 text-2xl font-bold text-amber-900">
              {newCount}
            </div>
          </div>
          <div className="rounded-2xl border border-[#e9e6df] bg-white p-4">
            <div className="text-xs font-medium text-[#565b56]">
              Tổng khối lượng đặt
            </div>
            <div className="mt-1 text-2xl font-bold text-[#1b5e3f]">
              {formatKg(totalKg)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#e9e6df] bg-white p-4">
            <div className="text-xs font-medium text-[#565b56]">
              Tổng tiền hàng (không tính đơn hủy)
            </div>
            <div className="mt-1 text-2xl font-bold text-[#b84a27]">
              {formatVnd(totalRevenue)}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#e9e6df] pb-3">
          {[
            {
              id: "orders",
              label: `Đơn hàng (${orders.length})`,
              icon: ClipboardList,
            },
            {
              id: "catalog",
              label: `Sản phẩm & Bảng giá (${products.length})`,
              icon: Tag,
            },
            {
              id: "settings",
              label: "Cài đặt quán & Email",
              icon: Settings,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "orders" | "catalog" | "settings")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? "bg-[#1b5e3f] text-white"
                  : "bg-white text-[#565b56] hover:bg-[#eef7f2] hover:text-[#1b5e3f]"
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: ORDERS */}
        {tab === "orders" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === "all"
                      ? "bg-[#181a18] text-white"
                      : "border border-[#e5e2da] bg-white text-[#565b56]"
                  }`}
                >
                  Tất cả ({orders.length})
                </button>
                {STATUS_KEYS.map((key) => {
                  const count = orders.filter((o) => o.status === key).length;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        statusFilter === key
                          ? "bg-[#1b5e3f] text-white"
                          : "border border-[#e5e2da] bg-white text-[#565b56]"
                      }`}
                    >
                      {ORDER_STATUS_LABELS[key].label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8a8f8a]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã đơn, tên, SĐT..."
                  className="w-full rounded-xl border border-[#ddd9d0] bg-white py-2 pr-3 pl-9 text-xs outline-none focus:border-[#1b5e3f]"
                />
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#e9e6df] bg-white p-10 text-center text-sm text-[#565b56]">
                Chưa có đơn hàng nào khớp bộ lọc này.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const badge =
                    ORDER_STATUS_LABELS[order.status] ||
                    ORDER_STATUS_LABELS.new;
                  return (
                    <div
                      key={order.code}
                      className="rounded-2xl border border-[#e9e6df] bg-white p-5 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f1eee8] pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-base font-bold text-[#181a18]">
                              {order.code}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.color}`}
                            >
                              {badge.label}
                            </span>
                            <span className="rounded-full bg-[#faf9f6] px-2.5 py-0.5 text-xs font-medium text-[#565b56]">
                              {order.deliveryMethod === "province"
                                ? "Giao tỉnh"
                                : "Giao tận nơi"}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                order.emailStatus === "sent"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              <Mail className="h-3 w-3" />
                              {order.emailStatus === "sent"
                                ? "Email đã gửi"
                                : order.emailStatus === "needs_activation"
                                  ? "Cần kích hoạt email 1 lần"
                                  : "Đã lưu web"}
                            </span>
                          </div>
                          <div className="mt-1.5 text-xs text-[#565b56]">
                            Đặt lúc {formatDateTimeVi(order.createdAt)}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${order.customerPhone.replace(/\D/g, "")}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#cde3d7] bg-[#eef7f2] px-3 py-2 text-xs font-semibold text-[#154a32] hover:bg-[#dceee4]"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            Gọi khách
                          </a>
                          <select
                            value={order.status}
                            onChange={(e) =>
                              void handleUpdateOrderStatus(
                                order.code,
                                e.target.value as OrderStatus
                              )
                            }
                            aria-label={`Đổi trạng thái đơn ${order.code}`}
                            className="rounded-xl border border-[#ddd9d0] bg-white px-3 py-2 text-xs font-semibold text-[#181a18] outline-none focus:border-[#1b5e3f]"
                          >
                            {STATUS_KEYS.map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st].label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                        <div className="space-y-1.5 text-xs text-[#565b56] md:col-span-5">
                          <div>
                            <strong className="text-[#181a18]">Khách hàng:</strong>{" "}
                            {order.customerName} —{" "}
                            <span className="font-semibold text-[#1b5e3f]">
                              {order.customerPhone}
                            </span>
                          </div>
                          <div>
                            <strong className="text-[#181a18]">Địa chỉ:</strong>{" "}
                            {order.address}
                          </div>
                          <div>
                            <strong className="text-[#181a18]">Giao hàng:</strong>{" "}
                            {DELIVERY_LABELS[order.deliveryMethod]}
                          </div>
                          <div>
                            <strong className="text-[#181a18]">Đóng gói:</strong>{" "}
                            {PACKAGING_LABELS[order.packaging]}
                          </div>
                          <div>
                            <strong className="text-[#181a18]">Thời gian nhận:</strong>{" "}
                            {order.preferredTime}
                          </div>
                          {order.note && (
                            <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-900">
                              <strong>Ghi chú:</strong> {order.note}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl bg-[#faf9f6] p-3.5 md:col-span-7">
                          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#181a18]">
                            <Package className="h-3.5 w-3.5 text-[#1b5e3f]" />
                            Chi tiết đơn ({formatKg(order.totalWeightKg)})
                          </div>
                          <div className="divide-y divide-[#ece9e2] text-xs">
                            {order.items.map((item, idx) => (
                              <div
                                key={`${item.productId}-${idx}`}
                                className="flex items-center justify-between py-2"
                              >
                                <div>
                                  <span className="font-semibold text-[#181a18]">
                                    {item.productName}
                                  </span>
                                  {item.variant && (
                                    <span className="ml-1 text-[#1b5e3f]">
                                      ({item.variant})
                                    </span>
                                  )}
                                  <span className="ml-2 text-[#565b56]">
                                    {formatKg(item.weightKg)} ×{" "}
                                    {formatVnd(item.pricePerKg)}/kg
                                  </span>
                                </div>
                                <span className="font-bold text-[#181a18]">
                                  {formatVnd(item.lineTotal)}
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-2 flex items-center justify-between border-t border-[#e5e2da] pt-2.5 text-sm">
                            <span className="font-semibold text-[#565b56]">
                              Tổng tiền hàng
                            </span>
                            <span className="text-base font-bold text-[#b84a27]">
                              {formatVnd(order.subtotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CATALOG & PRICES */}
        {tab === "catalog" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#565b56]">
                Cập nhật giá bán theo cân (VNĐ/kg), mô tả hoặc bật/tắt trạng
                thái còn hàng. Thay đổi sẽ hiện ngay trên website.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddNewProduct}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1b5e3f] bg-white px-4 py-2.5 text-xs font-semibold text-[#1b5e3f] hover:bg-[#eef7f2]"
                >
                  <Plus className="h-4 w-4" />
                  Thêm món mới
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveCatalog()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b5e3f] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#154a32]"
                >
                  <Save className="h-4 w-4" />
                  Lưu bảng giá
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {products.map((product, index) => (
                <div
                  key={product.id}
                  className="grid grid-cols-1 gap-4 rounded-2xl border border-[#e9e6df] bg-white p-5 md:grid-cols-12"
                >
                  <div className="space-y-3 md:col-span-5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                        Tên sản phẩm
                      </label>
                      <input
                        type="text"
                        value={product.name}
                        onChange={(e) =>
                          updateProductField(index, "name", e.target.value)
                        }
                        className="w-full rounded-xl border border-[#ddd9d0] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1b5e3f]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                          Giá mỗi kg (VNĐ)
                        </label>
                        <input
                          type="number"
                          step={5000}
                          min={10000}
                          value={product.pricePerKg}
                          onChange={(e) =>
                            updateProductField(
                              index,
                              "pricePerKg",
                              Number(e.target.value) || 0
                            )
                          }
                          className="w-full rounded-xl border border-[#ddd9d0] px-3 py-2 text-sm font-bold text-[#b84a27] outline-none focus:border-[#1b5e3f]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                          Nhóm món
                        </label>
                        <select
                          value={product.category}
                          onChange={(e) =>
                            updateProductField(
                              index,
                              "category",
                              e.target.value === "cha-moc" ? "cha-moc" : "gio"
                            )
                          }
                          className="w-full rounded-xl border border-[#ddd9d0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1b5e3f]"
                        >
                          <option value="gio">Các loại Giò</option>
                          <option value="cha-moc">Chả & Mọc</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 md:col-span-5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                        Mô tả ngắn
                      </label>
                      <textarea
                        rows={2}
                        value={product.description}
                        onChange={(e) =>
                          updateProductField(
                            index,
                            "description",
                            e.target.value
                          )
                        }
                        className="w-full rounded-xl border border-[#ddd9d0] px-3 py-2 text-xs outline-none focus:border-[#1b5e3f]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                        Nhãn nổi bật
                      </label>
                      <input
                        type="text"
                        value={product.badge || ""}
                        onChange={(e) =>
                          updateProductField(index, "badge", e.target.value)
                        }
                        placeholder="VD: Bán chạy nhất"
                        className="w-full rounded-xl border border-[#ddd9d0] px-3 py-2 text-xs outline-none focus:border-[#1b5e3f]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-2 md:col-span-2">
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e5e2da] bg-[#faf9f6] px-3 py-2.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={product.available}
                        onChange={(e) =>
                          updateProductField(
                            index,
                            "available",
                            e.target.checked
                          )
                        }
                        className="h-4 w-4 accent-[#1b5e3f]"
                      />
                      {product.available ? "Còn hàng" : "Tạm hết"}
                    </label>
                    <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#cde3d7] bg-[#eef7f2] px-3 py-2 text-xs font-semibold text-[#154a32] transition hover:bg-[#dceee4]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingIdx === index ? "Đang tải..." : "Đổi ảnh"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleUploadProductImage(index, file);
                            e.target.value = "";
                          }
                        }}
                      />
                    </label>
                    <div className="text-xs text-[#565b56]">
                      Hiển thị:{" "}
                      <strong className="text-[#181a18]">
                        {formatVnd(product.pricePerKg)}/kg
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SETTINGS & EMAIL */}
        {tab === "settings" && settings && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 rounded-2xl border border-[#e9e6df] bg-white p-6 lg:col-span-7"
            >
              <h2 className="text-base font-bold text-[#181a18]">
                Thông tin cửa hàng & Liên hệ
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                    Tên quán
                  </label>
                  <input
                    type="text"
                    value={settings.shopName}
                    onChange={(e) =>
                      setSettings({ ...settings, shopName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                    Email nhận thông báo đơn hàng
                  </label>
                  <input
                    type="email"
                    value={settings.notificationEmail}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        notificationEmail: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                    Số điện thoại gọi đặt hàng
                  </label>
                  <input
                    type="text"
                    value={settings.phone}
                    onChange={(e) =>
                      setSettings({ ...settings, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                    Số Zalo nhận đơn
                  </label>
                  <input
                    type="text"
                    value={settings.zaloPhone}
                    onChange={(e) =>
                      setSettings({ ...settings, zaloPhone: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                  Khẩu hiệu (Tagline)
                </label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) =>
                    setSettings({ ...settings, tagline: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                  Địa chỉ cơ sở
                </label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) =>
                    setSettings({ ...settings, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#565b56]">
                  Giờ mở cửa
                </label>
                <input
                  type="text"
                  value={settings.openHours}
                  onChange={(e) =>
                    setSettings({ ...settings, openHours: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#ddd9d0] px-3.5 py-2.5 text-sm outline-none focus:border-[#1b5e3f]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1b5e3f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#154a32]"
              >
                <Save className="h-4 w-4" />
                Lưu cài đặt cửa hàng
              </button>
            </form>

            {/* Email status & activation helper */}
            <div className="space-y-4 rounded-2xl border border-[#cde3d7] bg-[#eef7f2]/55 p-6 lg:col-span-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b5e3f] text-white">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#181a18]">
                    Thông báo đơn qua Email
                  </h2>
                  <div className="text-xs text-[#2c523e]">
                    Đích nhận: <strong>{settings.notificationEmail}</strong>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#dcebe2] bg-white p-4 text-xs leading-relaxed text-[#565b56]">
                <div>
                  <strong>Kênh hiện tại:</strong>{" "}
                  {emailChannel === "resend" && "Resend API (Server-side)"}
                  {emailChannel === "smtp" && "Gmail SMTP (Server-side)"}
                  {emailChannel === "formsubmit" &&
                    "FormSubmit Tự động (Miễn phí, không cần API key)"}
                </div>
                <p className="mt-2">
                  Với <strong>FormSubmit</strong>, lần gửi đầu tiên hệ thống sẽ
                  gửi 1 email xác nhận vào hộp thư{" "}
                  <strong>{settings.notificationEmail}</strong>. Bạn chỉ cần bấm
                  nút <strong>&ldquo;Activate Form&rdquo;</strong> đúng 1 lần — từ đó về
                  sau mọi đơn khách đặt đều tự động báo thẳng về Gmail!
                </p>
              </div>

              <button
                type="button"
                disabled={testingEmail}
                onClick={() => void handleSendTestEmail()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b5e3f] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#154a32] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {testingEmail
                  ? "Đang gửi email kiểm tra..."
                  : `Gửi email kích hoạt / thử ngay tới ${settings.notificationEmail}`}
              </button>

              {testEmailNotice && (
                <div className="rounded-xl border border-[#cde3d7] bg-white p-3.5 text-xs leading-relaxed text-[#154a32]">
                  {testEmailNotice}
                </div>
              )}

              <div className="rounded-xl bg-white/75 p-4 text-[11px] leading-relaxed text-[#565b56]">
                <strong className="text-[#181a18]">
                  Nâng cấp tùy chọn (gửi ngầm từ server):
                </strong>{" "}
                Nếu sau này muốn gửi email HTML hoàn toàn từ máy chủ Vercel, chỉ
                cần thêm biến môi trường{" "}
                <code className="rounded bg-stone-100 px-1 py-0.5">
                  RESEND_API_KEY
                </code>{" "}
                hoặc{" "}
                <code className="rounded bg-stone-100 px-1 py-0.5">
                  SMTP_USER
                </code>{" "}
                +{" "}
                <code className="rounded bg-stone-100 px-1 py-0.5">
                  GMAIL_APP_PASSWORD
                </code>{" "}
                trong Vercel Project Settings — hệ thống sẽ tự động nhận diện.
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
