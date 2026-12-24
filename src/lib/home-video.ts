export function readableVideoUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/api/media/")) return trimmed;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Paste a full video link, starting with https://");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Use an http or https video link");
  }
  return url.toString();
}

export function homeVideoEmbed(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  if (value.startsWith("/api/media/") || /\.(mp4|webm)(\?|$)/i.test(value)) {
    return { kind: "file" as const, src: value };
  }
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? { kind: "youtube" as const, src: `https://www.youtube.com/embed/${id}` } : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      return id ? { kind: "youtube" as const, src: `https://www.youtube.com/embed/${id}` } : null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id ? { kind: "vimeo" as const, src: `https://player.vimeo.com/video/${id}` } : null;
    }
  } catch {
    return null;
  }
  return { kind: "file" as const, src: value };
}
