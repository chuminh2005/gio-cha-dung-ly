import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { metric } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Chưa đăng nhập quản trị." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const requestedName = String(formData.get("filename") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Thiếu tệp hình ảnh." }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ảnh vượt quá giới hạn 5 MB." },
        { status: 400 }
      );
    }

    const baseName = requestedName
      ? requestedName.replace(/[^a-zA-Z0-9._-]/g, "")
      : `photo-${Date.now()}${ext}`;
    const safeFilename = baseName.includes(".") ? baseName : `${baseName}${ext}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      await put(`media/${safeFilename}`, buffer, {
        access: "private",
        contentType: file.type,
        addRandomSuffix: false,
        allowOverwrite: true,
      });
    } else {
      const target = path.join(process.cwd(), "public", "images", safeFilename);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, buffer);
    }

    metric("admin.image_uploaded", 1, { outcome: "success" });

    return NextResponse.json({
      ok: true,
      filename: safeFilename,
      url: `/api/media/${safeFilename}`,
    });
  } catch (err) {
    console.error("Image upload failed:", err);
    return NextResponse.json(
      { error: "Không thể tải ảnh lên lúc này." },
      { status: 500 }
    );
  }
}
