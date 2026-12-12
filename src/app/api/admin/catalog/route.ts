import { NextRequest, NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/auth";
import { getCatalog, saveCatalog } from "@/lib/storage";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }
  const products = await getCatalog();
  return NextResponse.json({ products });
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (!Array.isArray(body.products) || body.products.length === 0) {
      return NextResponse.json(
        { error: "Danh sách sản phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const sanitized: Product[] = body.products.map(
      (p: Partial<Product>, idx: number) => {
        const price = Number(p.pricePerKg);
        if (!p.id || !p.name || !Number.isFinite(price) || price < 10000) {
          throw new Error(`Sản phẩm #${idx + 1} thiếu tên hoặc giá không hợp lệ.`);
        }
        return {
          id: String(p.id).trim(),
          slug: String(p.slug || p.id).trim(),
          name: String(p.name).trim(),
          shortName: String(p.shortName || p.name).trim(),
          category: p.category === "cha-moc" ? "cha-moc" : "gio",
          pricePerKg: Math.round(price),
          badge: p.badge ? String(p.badge).trim() : undefined,
          description: String(p.description || "").trim(),
          ingredients: String(p.ingredients || "").trim(),
          preservation: String(p.preservation || "").trim(),
          variants: Array.isArray(p.variants)
            ? p.variants.map((v) => String(v).trim()).filter(Boolean)
            : undefined,
          image: String(p.image || "/api/media/hero-gio-cha.jpg").trim(),
          available: Boolean(p.available),
          sortOrder: Number.isFinite(Number(p.sortOrder))
            ? Number(p.sortOrder)
            : idx + 1,
        };
      }
    );

    const saved = await saveCatalog(sanitized);
    metric("admin.catalog_updated", 1, { count: String(saved.length) });
    return NextResponse.json({ ok: true, products: saved });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Không thể lưu danh sách sản phẩm.",
      },
      { status: 400 }
    );
  }
}
