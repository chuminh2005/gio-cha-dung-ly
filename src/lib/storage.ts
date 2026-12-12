import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from "./defaults";
import type { Order, Product, ShopSettings } from "./types";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");

export interface StoredMailSecrets {
  smtpUser?: string;
  gmailAppPassword?: string;
  resendApiKey?: string;
  resendFromEmail?: string;
  updatedAt?: string;
}

function useVercelBlob(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function readJson<T>(key: string): Promise<T | null> {
  if (useVercelBlob()) {
    try {
      const result = await get(key, { access: "private", useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) {
        return null;
      }
      const text = await new Response(result.stream).text();
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  }

  try {
    const filePath = path.join(LOCAL_DATA_DIR, key);
    const text = await fs.readFile(filePath, "utf8");
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function writeJson<T>(key: string, data: T): Promise<void> {
  const body = JSON.stringify(data, null, 2);

  if (useVercelBlob()) {
    await put(key, body, {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }

  const filePath = path.join(LOCAL_DATA_DIR, key);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, body, "utf8");
}

async function deleteKey(key: string): Promise<void> {
  if (useVercelBlob()) {
    const { blobs } = await list({ prefix: key, limit: 5 });
    const match = blobs.find((b) => b.pathname === key);
    if (match) {
      await del(match.url);
    }
    return;
  }

  try {
    const filePath = path.join(LOCAL_DATA_DIR, key);
    await fs.unlink(filePath);
  } catch {
    // ignore missing file
  }
}

export async function getCatalog(): Promise<Product[]> {
  const saved = await readJson<Product[]>("config/catalog.json");
  if (Array.isArray(saved) && saved.length > 0) {
    return [...saved].sort((a, b) => a.sortOrder - b.sortOrder);
  }
  return DEFAULT_PRODUCTS;
}

export async function saveCatalog(products: Product[]): Promise<Product[]> {
  const sorted = [...products].sort((a, b) => a.sortOrder - b.sortOrder);
  await writeJson("config/catalog.json", sorted);
  return sorted;
}

export async function getSettings(): Promise<ShopSettings> {
  const saved = await readJson<Partial<ShopSettings>>("config/settings.json");
  return {
    ...DEFAULT_SETTINGS,
    ...(saved || {}),
  };
}

export async function saveSettings(
  settings: Partial<ShopSettings>
): Promise<ShopSettings> {
  const current = await getSettings();
  const next: ShopSettings = {
    ...current,
    ...settings,
  };
  await writeJson("config/settings.json", next);
  return next;
}

export async function getMailSecrets(): Promise<StoredMailSecrets> {
  const saved = await readJson<StoredMailSecrets>("config/mail-secrets.json");
  return saved || {};
}

export async function saveMailSecrets(
  patch: Partial<StoredMailSecrets>
): Promise<StoredMailSecrets> {
  const current = await getMailSecrets();
  const next: StoredMailSecrets = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await writeJson("config/mail-secrets.json", next);
  return next;
}

export async function saveOrder(order: Order): Promise<Order> {
  await writeJson(`orders/${order.code}.json`, order);
  return order;
}

export async function getOrderByCode(code: string): Promise<Order | null> {
  const safeCode = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (!safeCode) return null;
  return readJson<Order>(`orders/${safeCode}.json`);
}

export async function deleteOrderByCode(code: string): Promise<boolean> {
  const safeCode = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (!safeCode) return false;
  const existing = await getOrderByCode(safeCode);
  if (!existing) return false;
  await deleteKey(`orders/${safeCode}.json`);
  return true;
}

export async function listOrders(): Promise<Order[]> {
  if (useVercelBlob()) {
    const { blobs } = await list({ prefix: "orders/", limit: 200 });
    const orders = await Promise.all(
      blobs
        .filter((blob) => blob.pathname.endsWith(".json"))
        .map((blob) => readJson<Order>(blob.pathname))
    );
    return orders
      .filter((order): order is Order => Boolean(order))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  try {
    const ordersDir = path.join(LOCAL_DATA_DIR, "orders");
    const files = await fs.readdir(ordersDir);
    const orders = await Promise.all(
      files
        .filter((f) => f.endsWith(".json"))
        .map((f) => readJson<Order>(`orders/${f}`))
    );
    return orders
      .filter((order): order is Order => Boolean(order))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  } catch {
    return [];
  }
}

export function getStorageMode(): "vercel-blob" | "local-fs" {
  return useVercelBlob() ? "vercel-blob" : "local-fs";
}
