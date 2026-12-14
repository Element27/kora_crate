import { NextResponse } from "next/server";
import { requireApiCreator } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  slugifyTitle,
  validateAssetPayload,
  type AssetPayloadInput,
} from "@/lib/assets/validation";

export async function GET() {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  if (!user.dbUserId) {
    return NextResponse.json({ assets: [] }, { status: 200 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assets")
    .select(
      "id, slug, title, category, license_type, current_version, status, rejection_reason, is_featured, claim_count, updated_at, published_at"
    )
    .eq("creator_id", user.dbUserId)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load creator assets." },
      { status: 500 }
    );
  }

  return NextResponse.json({ assets: data ?? [] }, { status: 200 });
}

interface CreateAssetBody extends AssetPayloadInput {
  submitNow?: unknown;
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  if (!user.dbUserId) {
    return NextResponse.json(
      { error: "Please activate your creator profile first." },
      { status: 400 }
    );
  }

  let body: CreateAssetBody;
  try {
    body = (await request.json()) as CreateAssetBody;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your submission. Please try again." },
      { status: 400 }
    );
  }

  const submitNow = Boolean(body.submitNow);
  const validation = validateAssetPayload(body, { requireFiles: submitNow });

  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error ?? "Invalid asset payload." },
      { status: 400 }
    );
  }

  const d = validation.data;
  const supabase = await createClient();

  const { data: created, error } = await supabase
    .from("assets")
    .insert({
      creator_id: user.dbUserId,
      slug: slugifyTitle(d.title),
      title: d.title,
      description: d.description,
      category: d.category,
      tags: d.tags,
      engines: d.engines,
      tech_specs: d.techSpecs,
      license_type: d.licenseType,
      current_version: "v1.0",
      file_size_bytes: d.fileSizeBytes,
      private_zip_key: d.privateZipKey,
      preview_urls: d.previewUrls,
      audio_preview_urls: d.audioPreviewUrls,
      status: submitNow ? "PENDING_REVIEW" : "DRAFT",
    })
    .select("id, slug, status, current_version")
    .single();

  if (error) {
    console.error("[creator:assets:post]", error);
    return NextResponse.json(
      { error: "We couldn't save your asset pack right now. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({ asset: created }, { status: 201 });
}
