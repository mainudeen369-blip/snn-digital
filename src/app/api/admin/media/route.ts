import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import {
  detectImageType,
  detectVideoType,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  saveMedia,
} from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return NextResponse.json({ error: "Choose a photo or video to upload" }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a photo or video to upload" }, { status: 400 });
  }

  const data = Buffer.from(await file.arrayBuffer());
  const imageType = detectImageType(data);
  const videoType = detectVideoType(data);

  if (imageType) {
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be 3 MB or smaller" }, { status: 413 });
    }
  } else if (videoType) {
    if (file.size > MAX_VIDEO_BYTES) {
      return NextResponse.json({ error: "Video must be 20 MB or smaller" }, { status: 413 });
    }
  } else {
    return NextResponse.json(
      { error: "Only JPG, PNG, WEBP, MP4 or WEBM files are allowed" },
      { status: 415 },
    );
  }

  try {
    return NextResponse.json({ url: await saveMedia(data, imageType || videoType!) });
  } catch (error) {
    console.error("Media upload failed", error);
    return NextResponse.json({ error: "Could not save the file" }, { status: 500 });
  }
}
