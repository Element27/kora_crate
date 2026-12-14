import { NextResponse } from "next/server";
import { requireApiCreator } from "@/lib/auth";
import { createPresignedUploadUrl, type UploadAssetKind } from "@/lib/storage";

interface PresignBody {
  kind?: unknown;
  filename?: unknown;
  contentType?: unknown;
  sizeBytes?: unknown;
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  if (!user.dbUserId) {
    return NextResponse.json(
      { error: "Please activate your creator profile before uploading files." },
      { status: 400 }
    );
  }

  let body: PresignBody;
  try {
    body = (await request.json()) as PresignBody;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your upload request. Please try again." },
      { status: 400 }
    );
  }

  const kind = body.kind;
  const filename =
    typeof body.filename === "string" ? body.filename.trim() : "";
  const contentType =
    typeof body.contentType === "string" ? body.contentType.trim() : "";
  const sizeBytes =
    typeof body.sizeBytes === "number" ? body.sizeBytes : Number(body.sizeBytes);

  if (kind !== "zip" && kind !== "image" && kind !== "audio") {
    return NextResponse.json(
      { error: "This file type isn't supported. Please upload a .zip, image, or audio file." },
      { status: 400 }
    );
  }

  if (!filename) {
    return NextResponse.json(
      { error: "Please choose a file to upload." },
      { status: 400 }
    );
  }

  const safeName = sanitizeFilename(filename) || `file.${kind}`;
  const objectKey = `creators/${user.dbUserId}/${kind}/${crypto.randomUUID()}-${safeName}`;

  try {
    const presigned = await createPresignedUploadUrl({
      kind: kind as UploadAssetKind,
      objectKey,
      contentType,
      sizeBytes,
    });

    return NextResponse.json(presigned, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate upload URL.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
