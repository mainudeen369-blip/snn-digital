"use client";

import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { ProductPhoto } from "@/components/ProductPhoto";

const MAX_IMAGES = 5;
const MAX_EDGE = 1600;

/** Phone photos are often 5-10 MB; shrink them before they reach the database. */
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.85),
  );
  if (!blob) throw new Error("Could not process this image");
  return blob;
}

async function upload(file: File) {
  let blob: Blob;
  try {
    blob = await shrink(file);
  } catch {
    throw new Error(`${file.name} is not a readable JPG, PNG or WEBP image`);
  }
  const body = new FormData();
  body.append("file", blob, "product-image");
  const response = await fetch("/api/admin/media", { method: "POST", body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.url) throw new Error(data.error || "Upload failed");
  return data.url as string;
}

export function ProductImagesField({
  images,
  busy,
  onBusyChange,
  onChange,
}: {
  images: string[];
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChange: (update: (current: string[]) => string[]) => void;
}) {
  const [error, setError] = useState("");

  async function addFiles(files: File[]) {
    if (files.length === 0) return;
    const room = MAX_IMAGES - images.length;
    setError(files.length > room ? `Only ${MAX_IMAGES} photos per product` : "");
    onBusyChange(true);
    try {
      for (const file of files.slice(0, room)) {
        const url = await upload(file);
        onChange((current) => [...current, url].slice(0, MAX_IMAGES));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <div className="mb-4">
      <p className="text-sm text-muted">
        Photos ({images.length}/{MAX_IMAGES}). The cover is shown in the shop.
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        {images.map((src, index) => (
          <div key={src} className="w-24">
            <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-white/10 bg-navy-950">
              <ProductPhoto src={src} alt={`Product photo ${index + 1}`} />
            </div>
            <div className="mt-1 flex items-center justify-between text-xs">
              {index === 0 ? (
                <span className="text-gold-400">Cover</span>
              ) : (
                <button
                  type="button"
                  className="text-silver underline"
                  onClick={() => onChange((current) => [src, ...current.filter((item) => item !== src)])}
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                className="text-red-300"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => onChange((current) => current.filter((item) => item !== src))}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {images.length < MAX_IMAGES && (
          <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-gold-500/40 text-xs text-gold-400">
            <ImagePlus size={20} />
            {busy ? "Uploading..." : "Add photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={busy}
              className="sr-only"
              onChange={(event) => {
                const files = Array.from(event.target.files || []);
                event.target.value = "";
                addFiles(files);
              }}
            />
          </label>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
      <p className="mt-2 text-xs text-muted">
        After adding photos, press Apply, then Save at the top to publish.
      </p>
    </div>
  );
}
