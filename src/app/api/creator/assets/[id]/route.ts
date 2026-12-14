import { NextResponse } from "next/server";
import { requireApiCreator } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  validateAssetPayload,
  type AssetPayloadInput,
} from "@/lib/assets/validation";
import { deletePrivateObject, deletePublicObjects } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const supabase = await createClient();

  const { data: asset, error } = await supabase
    .from("assets")
    .select("*")
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .maybeSingle();

  if (error || !asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  return NextResponse.json({ asset }, { status: 200 });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("assets")
    .select("id, status, tech_specs")
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  if (existing.status !== "DRAFT" && existing.status !== "REJECTED") {
    return NextResponse.json(
      {
        error:
          "This pack is currently under review or already published, so its details can't be edited.",
      },
      { status: 409 }
    );
  }

  let body: AssetPayloadInput;
  try {
    body = (await request.json()) as AssetPayloadInput;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your request. Please try again." },
      { status: 400 }
    );
  }

  const validation = validateAssetPayload(body, { requireFiles: false });
  if (validation.error || !validation.data) {
    return NextResponse.json(
      { error: validation.error ?? "Invalid asset payload." },
      { status: 400 }
    );
  }

  const d = validation.data;
  const existingSpecs =
    typeof existing.tech_specs === "object" && existing.tech_specs !== null
      ? (existing.tech_specs as Record<string, unknown>)
      : {};

  const { data: updated, error } = await supabase
    .from("assets")
    .update({
      title: d.title,
      description: d.description,
      category: d.category,
      tags: d.tags,
      engines: d.engines,
      tech_specs: {
        ...existingSpecs,
        ...d.techSpecs,
      },
      license_type: d.licenseType,
      private_zip_key: d.privateZipKey,
      file_size_bytes: d.fileSizeBytes,
      preview_urls: d.previewUrls,
      audio_preview_urls: d.audioPreviewUrls,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .select("id, slug, status")
    .single();

  if (error) {
    console.error("[creator:assets:patch]", error);
    return NextResponse.json(
      { error: "We couldn't save your changes right now. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({ asset: updated }, { status: 200 });
}

function extractStorageObjectKey(urlOrKey: string): string {
  const marker = "/creators/";
  const idx = urlOrKey.indexOf(marker);
  if (idx !== -1) {
    return urlOrKey.slice(idx + 1).split("?")[0] ?? "";
  }
  return urlOrKey.startsWith("creators/") ? urlOrKey : "";
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("assets")
    .select(
      "id, status, claim_count, private_zip_key, preview_urls, audio_preview_urls"
    )
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { error: "We couldn't find that asset pack." },
      { status: 404 }
    );
  }

  if (existing.status === "SUSPENDED") {
    return NextResponse.json(
      { error: "Suspended packs cannot be modified by the creator." },
      { status: 409 }
    );
  }

  // Case B: Creator Soft-Delete (ARCHIVED) when claim_count >= 1
  if (Number(existing.claim_count) >= 1) {
    const { error: archiveError } = await supabase
      .from("assets")
      .update({
        status: "ARCHIVED",
        archived_at: new Date().toISOString(),
        is_featured: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("creator_id", user.dbUserId);

    if (archiveError) {
      console.error("[creator:assets:archive]", archiveError);
      return NextResponse.json(
        { error: "We couldn't unlist this pack right now. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ outcome: "ARCHIVED" }, { status: 200 });
  }

  // Case A: Zero-Claim Hard Delete (claim_count == 0)
  const { error: deleteError } = await supabase
    .from("assets")
    .delete()
    .eq("id", id)
    .eq("creator_id", user.dbUserId);

  if (deleteError) {
    console.error("[creator:assets:delete]", deleteError);
    return NextResponse.json(
      { error: "We couldn't delete this pack right now. Please try again." },
      { status: 500 }
    );
  }

  // Best-effort purge of private .zip and public previews from storage
  if (existing.private_zip_key) {
    await deletePrivateObject(existing.private_zip_key).catch((err) =>
      console.error("[storage:purge-private]", err)
    );
  }

  const publicUrls = [
    ...(Array.isArray(existing.preview_urls) ? existing.preview_urls : []),
    ...(Array.isArray(existing.audio_preview_urls)
      ? existing.audio_preview_urls
      : []),
  ];
  const publicKeys = publicUrls.map(extractStorageObjectKey).filter(Boolean);
  if (publicKeys.length > 0) {
    await deletePublicObjects(publicKeys).catch((err) =>
      console.error("[storage:purge-public]", err)
    );
  }

  return NextResponse.json({ outcome: "HARD_DELETED" }, { status: 200 });
}
