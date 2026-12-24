import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { detectImageType, MAX_IMAGE_BYTES, saveMedia } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 });
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Image must be 3 MB or smaller" }, { status: 413 });
  }

  const data = Buffer.from(await file.arrayBuffer());
  const contentType = detectImageType(data);
  if (!contentType) {
    return NextResponse.json({ error: "Only JPG, PNG or WEBP images are allowed" }, { status: 415 });
  }

  try {
    return NextResponse.json({ url: await saveMedia(data, contentType) });
  } catch (error) {
    console.error("Image upload failed", error);
    return NextResponse.json({ error: "Could not save the image" }, { status: 500 });
  }
}
