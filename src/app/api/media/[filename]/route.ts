import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;

  // Strictly allow flat safe filenames only (blocks path traversal & non-media prefixes)
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported media type" }, { status: 400 });
  }

  // 1. Try Vercel Blob media/ prefix when configured
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const result = await get(`media/${filename}`, {
        access: "private",
        useCache: true,
      });
      if (result && result.statusCode === 200 && result.stream) {
        return new NextResponse(result.stream, {
          status: 200,
          headers: {
            "Content-Type": result.blob.contentType || contentType,
            "Cache-Control":
              "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800",
          },
        });
      }
    } catch {
      // Fall through to local public/images if present
    }
  }

  // 2. Fallback to local public/images for local dev
  try {
    const localPath = path.join(process.cwd(), "public", "images", filename);
    const buffer = await fs.readFile(localPath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
