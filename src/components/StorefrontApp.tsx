"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Leaf,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { formatKg, formatPhoneDisplay, formatVnd } from "@/lib/format";
import type { CartItem, Product, ShopSettings } from "@/lib/types";
import { CartCheckoutDrawer } from "./CartCheckoutDrawer";
import { OrderLookupSection } from "./OrderLookupSection";
import { ProductCard } from "./ProductCard";

const CART_STORAGE_KEY = "gio-cha-dung-ly-cart-v1";

interface StorefrontAppProps {
  initialProducts: Product[];
  initialSettings: ShopSettings;
}

export function StorefrontApp({
  initialProducts,
  initialSettings,
}: StorefrontAppProps) {
  const [products] = useState<Product[]>(initialProducts);
  const [settings] = useState<ShopSettings>(initialSettings);
  const [category, setCategory] = useState<"all" | "gio" | "cha-moc">("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Hydrate cart from localStorage after mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setCart(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  function handleAddToCart(
    product: Product,
    weightKg: number,
    variant?: string
  ) {
    const key = variant ? `${product.id}::${variant}` : product.id;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? {
                ...i,
                weightKg: Math.round((i.weightKg + weightKg) * 10) / 10,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productName: product.name,
          variant,
          pricePerKg: product.pricePerKg,
          weightKg,
          image: product.image,
        },
      ];
    });
  }

  function handleUpdateWeight(key: string, deltaKg: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? {
                ...item,
                weightKg: Math.round((item.weightKg + deltaKg) * 10) / 10,
              }
            : item
        )
        .filter((item) => item.weightKg >= 0.5)
    );
  }

  function handleRemoveItem(key: string) {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }

  function handleClearCart() {
    setCart([]);
  }

  const filteredProducts =
    category === "all"
      ? products
      : products.filter((p) => p.category === category);

  const totalWeightKg =
    Math.round(cart.reduce((sum, item) => sum + item.weightKg, 0) * 10) / 10;
  const totalAmount = cart.reduce(
    (sum, item) => sum + Math.round(item.pricePerKg * item.weightKg),
    0
  );
  const cleanTel = settings.phone.replace(/\D/g, "");

  return (
    <div className="min-h-screen bg-[#faf9f6] text-[#181a18]">
      {/* Sticky Clean Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#e9e6df]/90 bg-[#faf9f6]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-18 sm:px-6 lg:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b5e3f] text-white shadow-xs">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="font-serif text-lg font-bold leading-none tracking-tight text-[#181a18]">
                {settings.shopName}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#565b56]">
                Giò chả tươi sạch mỗi ngày
              </div>
            </div>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#565b56] md:flex">
            <a href="#san-pham" className="transition hover:text-[#1b5e3f]">
              Thực đơn
            </a>
            <a href="#cam-ket" className="transition hover:text-[#1b5e3f]">
              Cam kết sạch
            </a>
            <a href="#giao-hang" className="transition hover:text-[#1b5e3f]">
              Giao hàng
            </a>
            <a href="#tra-cuu" className="transition hover:text-[#1b5e3f]">
              Tra cứu đơn
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={`tel:${cleanTel}`}
              className="hidden items-center gap-1.5 rounded-full border border-[#d9e5de] bg-white px-3.5 py-2 text-xs font-semibold text-[#1b5e3f] transition hover:bg-[#eef7f2] sm:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" />
              {formatPhoneDisplay(settings.phone)}
            </a>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-full bg-[#1b5e3f] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#154a32] sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Giỏ hàng</span>
              {cart.length > 0 && (
                <span className="inline-flex items-center rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#1b5e3f]">
                  {formatKg(totalWeightKg)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Modern Editorial Hero */}
        <section className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#cde3d7] bg-[#eef7f2] px-3.5 py-1.5 text-xs font-semibold text-[#154a32]">
                <span className="h-2 w-2 rounded-full bg-[#1b5e3f]" />
                {settings.tagline}
              </div>

              <h1 className="mt-5 font-serif text-3xl font-bold leading-[1.18] tracking-tight text-[#181a18] sm:text-5xl">
                Giò chả gia truyền{" "}
                <span className="text-[#1b5e3f]">tươi sạch</span> cho bữa cơm
                nhà tròn vị.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[#565b56] sm:text-lg">
                <strong className="font-semibold text-[#181a18]">
                  {settings.shopName}
                </strong>{" "}
                chuyên <strong>giò bò, giò lợn, giò thủ</strong> và{" "}
                <strong>chả mọc các loại</strong> bán theo cân. Xay thịt tươi
                mỗi sáng sớm, nói không với hàn the — giao hàng tận nơi và đóng
                gói hút chân không gửi đi các tỉnh.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#san-pham"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1b5e3f] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#154a32]"
                >
                  Xem bảng giá & Đặt ngay
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href={`tel:${cleanTel}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#ddd9d0] bg-white px-5 py-3.5 text-sm font-semibold text-[#181a18] transition hover:border-[#1b5e3f]/40 hover:bg-[#eef7f2]/50"
                >
                  <Phone className="h-4 w-4 text-[#1b5e3f]" />
                  Gọi {formatPhoneDisplay(settings.phone)}
                </a>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#e9e6df] pt-6">
                <div>
                  <div className="text-lg font-bold text-[#181a18] sm:text-xl">
                    100%
                  </div>
                  <div className="mt-0.5 text-xs text-[#565b56]">
                    Thịt tươi nóng buổi sớm
                  </div>
                </div>
                <div>
                  <div className="text-lg font-bold text-[#1b5e3f] sm:text-xl">
                    3 Không
                  </div>
                  <div className="mt-0.5 text-xs text-[#565b56]">
                    Không hàn the, chất bảo quản
                  </div>
                </div>
                <div>
                  <div className="text-lg font-bold text-[#181a18] sm:text-xl">
                    Toàn quốc
                  </div>
                  <div className="mt-0.5 text-xs text-[#565b56]">
                    Giao tận nơi & gửi tỉnh
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-3xl border border-[#e9e6df] bg-white p-2.5 shadow-[0_20px_50px_rgba(24,26,24,0.08)]">
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#f3f0e8]">
                  <Image
                    src="/api/media/hero-gio-cha.jpg"
                    alt="Mâm giò bò, giò lợn, giò thủ và chả quế Giò Chả Dũng Lý"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#faf9f6] px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#154a32]">
                    <PackageCheck className="h-4 w-4 text-[#1b5e3f]" />
                    <span>Hút chân không miễn phí khi gửi đi tỉnh</span>
                  </div>
                  <span className="text-[#565b56]">
                    Mở cửa: 05:30 – 20:30
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Clean Hygiene & Trust Pillars */}
        <section
          id="cam-ket"
          className="border-y border-[#e9e6df] bg-white py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold tracking-wider text-[#1b5e3f] uppercase">
                Tiêu chuẩn sạch — An tâm cho cả gia đình
              </span>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#181a18] sm:text-3xl">
                Làm nghề bằng sự tử tế và sạch sẽ từng công đoạn
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Sparkles,
                  title: "Thịt tươi nóng mỗi sáng",
                  desc: "Chọn lọc thịt bò, thịt lợn nóng vừa mổ từ sáng sớm — giữ trọn độ dẻo ngọt tự nhiên mà không cần phụ gia.",
                },
                {
                  icon: ShieldCheck,
                  title: "3 Không tuyệt đối",
                  desc: "Không hàn the, không chất bảo quản, không pha bột độn. An toàn cho cả trẻ nhỏ và người lớn tuổi.",
                },
                {
                  icon: Leaf,
                  title: "Gói lá chuối sạch & vệ sinh",
                  desc: "Lá chuối tươi rửa sạch, lau khô từng tàu; dụng cụ xay và khuôn ép luôn vệ sinh kỹ càng sau mỗi mẻ.",
                },
                {
                  icon: Truck,
                  title: "Giao tận nơi & Giao tỉnh",
                  desc: "Giao nhanh trong ngày tại khu vực gần; hút chân không và đóng thùng giữ lạnh chuẩn sạch khi gửi đi các tỉnh.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#ece9e2] bg-[#faf9f6] p-5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef7f2] text-[#1b5e3f]">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#181a18]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#565b56]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product Catalog */}
        <section id="san-pham" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-semibold tracking-wider text-[#1b5e3f] uppercase">
                  Thực đơn làm mới trong ngày
                </span>
                <h2 className="mt-2 font-serif text-2xl font-bold text-[#181a18] sm:text-4xl">
                  Giò chả bán theo cân
                </h2>
                <p className="mt-2 text-sm text-[#565b56]">
                  Chọn khối lượng từ 0.5 kg, 1 kg đến nhiều cân tùy nhu cầu —
                  miễn phí cắt lát hoặc hút chân không.
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-[#e5e2da] bg-white p-1">
                {[
                  { id: "all", label: `Tất cả (${products.length})` },
                  {
                    id: "gio",
                    label: `Các loại Giò (${products.filter((p) => p.category === "gio").length})`,
                  },
                  {
                    id: "cha-moc",
                    label: `Chả & Mọc (${products.filter((p) => p.category === "cha-moc").length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setCategory(tab.id as "all" | "gio" | "cha-moc")
                    }
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                      category === tab.id
                        ? "bg-[#1b5e3f] text-white shadow-xs"
                        : "text-[#565b56] hover:text-[#181a18]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Delivery & Clean Process Section */}
        <section
          id="giao-hang"
          className="border-t border-[#e9e6df] bg-white py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold tracking-wider text-[#1b5e3f] uppercase">
                Đặt dễ dàng — Nhận hàng tươi ngon
              </span>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#181a18] sm:text-3xl">
                Giao hàng tận nơi & Giao tỉnh toàn quốc
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-[#e5e2da] bg-[#faf9f6] p-6 sm:p-8">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eef7f2] text-[#1b5e3f]">
                  <MapPin className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-xl font-bold text-[#181a18]">
                  Giao hàng tận nơi
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#565b56]">
                  {settings.deliveryLocalNote}
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-[#39403b]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    Giao tươi nóng ngay sau khi ra mẻ sáng hoặc theo khung giờ
                    khách hẹn.
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    Nhận chia túi 0.5 kg, cắt lát gọn gàng cho mâm cỗ, liên
                    hoan, tiệc gia đình.
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    Kiểm tra sản phẩm rồi mới thanh toán tiền mặt hoặc chuyển
                    khoản.
                  </li>
                </ul>
              </div>

              <div className="rounded-3xl border border-[#cde3d7] bg-[#eef7f2]/55 p-6 sm:p-8">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1b5e3f] text-white">
                  <Truck className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-xl font-bold text-[#181a18]">
                  Giao tỉnh (Hút chân không giữ lạnh)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3d4c43]">
                  {settings.deliveryProvinceNote}
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-[#2d3b33]">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    Mỗi cây giò, gói chả đều được hút chân không kín sạch trước
                    khi đóng thùng.
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    Đóng thùng xốp kèm đá gel giữ mát, gửi nhà xe hoặc chuyển
                    phát nhanh 24–48h.
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-[#1b5e3f]" />
                    Thích hợp mua biếu người thân ở xa hoặc đặt số lượng lớn dịp
                    giỗ chạp, Lễ Tết.
                  </li>
                </ul>
              </div>
            </div>

            {/* Clean 4-step making strip */}
            <div className="mt-10 grid grid-cols-1 gap-4 rounded-3xl border border-[#e9e6df] bg-[#faf9f6] p-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Chọn thịt sớm",
                  text: "Nhập thịt bò, thịt lợn nóng ngay từ tờ mờ sáng.",
                },
                {
                  step: "02",
                  title: "Xay & nêm chuẩn vị",
                  text: "Xay nhuyễn dẻo mịn cùng nước mắm cốt, tiêu hạt thơm.",
                },
                {
                  step: "03",
                  title: "Gói lá / Chiên mới",
                  text: "Hấp chín tới hoặc chiên dầu mới mỗi ngày, thơm ngậy tự nhiên.",
                },
                {
                  step: "04",
                  title: "Đóng gói & giao ngay",
                  text: "Giao tận nơi trong ngày hoặc hút chân không gửi xe đi tỉnh.",
                },
              ].map((s) => (
                <div key={s.step} className="flex items-start gap-3">
                  <span className="font-serif text-xl font-bold text-[#1b5e3f]">
                    {s.step}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-[#181a18]">
                      {s.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#565b56]">
                      {s.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Order Lookup */}
        <OrderLookupSection />

        {/* Direct CTA Banner */}
        <section className="bg-[#1b5e3f] py-14 text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
            <div>
              <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                Cần đặt số lượng lớn cho cỗ, tiệc hay gửi biếu?
              </h2>
              <p className="mt-2 text-sm text-white/85">
                Đặt trực tiếp trên web hoặc gọi thẳng cho {settings.shopName} để
                được chuẩn bị mẻ nóng mới nhất.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1b5e3f] transition hover:bg-[#eef7f2]"
              >
                <ShoppingBag className="h-4 w-4" />
                Mở giỏ hàng đặt ngay
              </button>
              <a
                href={`tel:${cleanTel}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Phone className="h-4 w-4" />
                {formatPhoneDisplay(settings.phone)}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-[#e9e6df] bg-white py-12 text-sm text-[#565b56]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1b5e3f] text-white">
                <Leaf className="h-4 w-4" />
              </div>
              <span className="font-serif text-lg font-bold text-[#181a18]">
                {settings.shopName}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed">
              Nghề làm giò chả gia truyền — chuyên giò bò, giò lợn, giò thủ, chả
              mọc các loại bán theo cân. Sạch sẽ, chân thật và giữ trọn hương vị
              truyền thống.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-bold text-[#181a18]">
              Liên hệ đặt hàng
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#1b5e3f]" />
              <a
                href={`tel:${cleanTel}`}
                className="font-semibold text-[#181a18] hover:text-[#1b5e3f]"
              >
                {formatPhoneDisplay(settings.phone)}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#1b5e3f]" />
              <span>{settings.notificationEmail}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#1b5e3f]" />
              <span>{settings.openHours}</span>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="text-sm font-bold text-[#181a18]">
              Phạm vi phục vụ
            </div>
            <p>{settings.address}</p>
            <p>Giao hàng tận nơi • Đóng gói hút chân không giao tỉnh.</p>
            <div className="pt-2">
              <Link
                href="/admin"
                className="inline-flex items-center rounded-lg border border-[#e5e2da] px-3 py-1.5 text-xs font-medium text-[#565b56] transition hover:border-[#1b5e3f] hover:text-[#1b5e3f]"
              >
                Trang quản lý của quán →
              </Link>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-6xl border-t border-[#f0ede6] px-4 pt-6 text-center text-xs text-[#8a8f8a] sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {settings.shopName}. Làm mới mỗi sáng •
          Giao hàng tận nơi & Giao tỉnh.
        </div>
      </footer>

      {/* Floating Bottom Cart Bar when cart has items */}
      {cart.length > 0 && !drawerOpen && (
        <div className="fixed inset-x-0 bottom-4 z-40 px-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="mx-auto flex w-full max-w-lg items-center justify-between rounded-2xl bg-[#181a18] px-5 py-3.5 text-white shadow-xl transition hover:bg-[#1b5e3f]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div className="text-left">
                <div className="text-xs text-white/75">
                  {cart.length} món • {formatKg(totalWeightKg)}
                </div>
                <div className="text-sm font-bold">
                  Xem giỏ & Đặt hàng ngay
                </div>
              </div>
            </div>
            <div className="text-base font-bold text-[#9be4bd]">
              {formatVnd(totalAmount)}
            </div>
          </button>
        </div>
      )}

      {/* Slide-over Cart & Checkout */}
      <CartCheckoutDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={cart}
        settings={settings}
        onUpdateWeight={handleUpdateWeight}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
