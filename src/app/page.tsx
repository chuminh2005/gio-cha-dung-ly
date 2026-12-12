import { StorefrontApp } from "@/components/StorefrontApp";
import { getCatalog, getSettings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, settings] = await Promise.all([getCatalog(), getSettings()]);
  return (
    <StorefrontApp initialProducts={products} initialSettings={settings} />
  );
}
