import { readMedia } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const media = await readMedia(id);
  if (!media) return new Response("Not found", { status: 404 });

  const bytes = new Uint8Array(media.data);
  const total = bytes.byteLength;
  const headers = {
    "Content-Type": media.contentType,
    "Accept-Ranges": "bytes",
    // Every upload gets a new id, so a given URL never changes.
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  };

  const range = request.headers.get("range");
  if (range && media.contentType.startsWith("video/")) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match) {
      return new Response("Invalid range", {
        status: 416,
        headers: { "Content-Range": `bytes */${total}` },
      });
    }
    const start = match[1] ? Number(match[1]) : 0;
    const end = Math.min(match[2] ? Number(match[2]) : total - 1, total - 1);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= total) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${total}` },
      });
    }
    return new Response(bytes.slice(start, end + 1), {
      status: 206,
      headers: {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${total}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  return new Response(bytes, {
    headers: {
      ...headers,
      "Content-Length": String(total),
    },
  });
}
