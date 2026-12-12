import { NextResponse } from "next/server";
import { getCatalog, getSettings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const [products, settings] = await Promise.all([getCatalog(), getSettings()]);
  return NextResponse.json({ products, settings });
}
