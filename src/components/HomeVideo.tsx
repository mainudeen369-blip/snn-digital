"use client";

import { homeVideoEmbed } from "@/lib/home-video";

export function HomeVideo({ url, title }: { url: string; title: string }) {
  const video = homeVideoEmbed(url);
  if (!video) return null;

  if (video.kind === "file") {
    return (
      <video
        className="h-full w-full rounded-[1.5rem] bg-navy-950 object-cover"
        src={video.src}
        controls
        playsInline
        preload="metadata"
        title={title}
      >
        Your browser cannot play this video.
      </video>
    );
  }

  return (
    <iframe
      className="h-full w-full rounded-[1.5rem] bg-navy-950"
      src={video.src}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
}
