"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Plus, Scale } from "lucide-react";
import { formatKg, formatVnd } from "@/lib/format";
import type { Product } from "@/lib/types";

const WEIGHT_PRESETS = [0.5, 1, 1.5, 2];

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, weightKg: number, variant?: string) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [weightKg, setWeightKg] = useState<number>(1);
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>(
    product.variants?.[0]
  );
  const [justAdded, setJustAdded] = useState(false);

  const estimatedPrice = Math.round(product.pricePerKg * weightKg);

  function handleAdd() {
    if (!product.available) return;
    onAddToCart(product, weightKg, selectedVariant);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e9e6df] bg-white transition-all duration-200 hover:border-[#c8dfd3] hover:shadow-[0_12px_32px_rgba(27,94,63,0.08)]">
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f4f2ec]">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          {product.badge ? (
            <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#1b5e3f] shadow-sm backdrop-blur-sm">
              {product.badge}
            </span>
          ) : (
            <span />
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#181a18]/80 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            <Scale className="h-3 w-3" />
            Bán theo cân
          </span>
        </div>
        {!product.available && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
            <span className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#181a18]">
              Tạm hết hàng hôm nay
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-snug text-[#181a18]">
            {product.name}
          </h3>
          <div className="shrink-0 text-right">
            <div className="text-lg font-bold text-[#b84a27]">
              {formatVnd(product.pricePerKg)}
            </div>
            <div className="text-xs font-medium text-[#565b56]">/ 1 kg</div>
          </div>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[#565b56]">
          {product.description}
        </p>

        <div className="mt-3 space-y-1 rounded-xl bg-[#faf9f6] px-3.5 py-2.5 text-xs text-[#565b56]">
          <div>
            <span className="font-semibold text-[#181a18]">Thành phần: </span>
            {product.ingredients}
          </div>
          <div>
            <span className="font-semibold text-[#181a18]">Bảo quản: </span>
            {product.preservation}
          </div>
        </div>

        {/* Variant selector for Chả mọc các loại */}
        {product.variants && product.variants.length > 0 && (
          <div className="mt-4">
            <div className="mb-1.5 text-xs font-semibold text-[#181a18]">
              Chọn loại:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {product.variants.map((variant) => {
                const active = selectedVariant === variant;
                return (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-[#1b5e3f] bg-[#eef7f2] text-[#154a32]"
                        : "border-[#e5e2da] bg-white text-[#565b56] hover:border-[#c8dfd3]"
                    }`}
                  >
                    {variant}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Weight selector */}
        <div className="mt-auto pt-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#181a18]">
              Chọn khối lượng:
            </span>
            <span className="font-medium text-[#1b5e3f]">
              {formatKg(weightKg)} ≈ {formatVnd(estimatedPrice)}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {WEIGHT_PRESETS.map((preset) => {
              const active = weightKg === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setWeightKg(preset)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[#1b5e3f] bg-[#1b5e3f] text-white"
                      : "border-[#e5e2da] bg-[#faf9f6] text-[#181a18] hover:border-[#1b5e3f]/50"
                  }`}
                >
                  {formatKg(preset)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!product.available}
            onClick={handleAdd}
            className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[0.99] ${
              !product.available
                ? "cursor-not-allowed bg-stone-200 text-stone-500"
                : justAdded
                  ? "bg-[#154a32] text-white"
                  : "bg-[#1b5e3f] text-white hover:bg-[#154a32]"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-4 w-4" />
                Đã thêm {formatKg(weightKg)} vào giỏ
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Thêm vào giỏ • {formatVnd(estimatedPrice)}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
