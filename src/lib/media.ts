import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { getDatabasePool } from "@/lib/store/repository";

// Image bytes live in their own table so the store JSON stays small.
// To move to DigitalOcean Spaces later, only saveMedia/readMedia need to change:
// products keep a plain URL, so existing images keep working.

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

export type ImageType = "image/jpeg" | "image/png" | "image/webp";
export type VideoType = "video/mp4" | "video/webm";
export type MediaType = ImageType | VideoType;

const ID_PATTERN = /^[0-9a-f-]{36}$/;

/** Trust the file's first bytes, not the name or the browser-reported type. */
export function detectImageType(data: Buffer): ImageType | null {
  if (data.length < 12) return null;
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

/** MP4 starts with an ftyp box. WEBM starts with the EBML header. */
export function detectVideoType(data: Buffer): VideoType | null {
  if (data.length < 12) return null;
  if (data[0] === 0x1a && data[1] === 0x45 && data[2] === 0xdf && data[3] === 0xa3) {
    return "video/webm";
  }
  if (data.toString("ascii", 4, 8) === "ftyp") return "video/mp4";
  return null;
}

export function detectMediaType(data: Buffer): MediaType | null {
  return detectImageType(data) || detectVideoType(data);
}

let tableReady: Promise<unknown> | null = null;

function ensureTable() {
  const pool = getDatabasePool();
  if (!pool) return null;
  if (!tableReady) {
    tableReady = pool
      .query(
        `CREATE TABLE IF NOT EXISTS snn_media (
          id text PRIMARY KEY,
          content_type text NOT NULL,
          data bytea NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        )`,
      )
      .catch((error) => {
        tableReady = null;
        throw error;
      });
  }
  return tableReady.then(() => pool);
}

function localDir() {
  return path.join(process.cwd(), ".data", "media");
}

export async function saveMedia(data: Buffer, contentType: MediaType) {
  const id = randomUUID();
  const ready = ensureTable();
  if (ready) {
    const pool = await ready;
    await pool.query("INSERT INTO snn_media (id, content_type, data) VALUES ($1, $2, $3)", [
      id,
      contentType,
      data,
    ]);
  } else {
    await mkdir(localDir(), { recursive: true });
    await writeFile(path.join(localDir(), id), data);
  }
  return `/api/media/${id}`;
}

export async function readMedia(id: string) {
  if (!ID_PATTERN.test(id)) return null;
  const ready = ensureTable();
  if (ready) {
    const pool = await ready;
    const result = await pool.query("SELECT content_type, data FROM snn_media WHERE id = $1", [id]);
    const row = result.rows[0];
    return row ? { contentType: row.content_type as string, data: row.data as Buffer } : null;
  }
  try {
    const data = await readFile(path.join(localDir(), id));
    return { contentType: detectMediaType(data) || "application/octet-stream", data };
  } catch {
    return null;
  }
}
