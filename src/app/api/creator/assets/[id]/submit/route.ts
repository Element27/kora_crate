import { NextResponse } from "next/server";
import { requireApiCreator } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(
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
      "id, status, private_zip_key, file_size_bytes, preview_urls, audio_preview_urls"
    )
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  if (existing.status !== "DRAFT" && existing.status !== "REJECTED") {
    return NextResponse.json(
      { error: "This pack has already been submitted or published." },
      { status: 409 }
    );
  }

  if (!existing.private_zip_key || Number(existing.file_size_bytes) <= 0) {
    return NextResponse.json(
      { error: "Upload a primary .zip archive before submitting for review." },
      { status: 400 }
    );
  }

  const previews = Array.isArray(existing.preview_urls)
    ? existing.preview_urls
    : [];
  if (previews.length < 1 || previews.length > 5) {
    return NextResponse.json(
      { error: "Provide between 1 and 5 preview images before submitting." },
      { status: 400 }
    );
  }

  const { data: updated, error } = await supabase
    .from("assets")
    .update({
      status: "PENDING_REVIEW",
      rejection_reason: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .select("id, slug, status")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to submit asset for review." },
      { status: 500 }
    );
  }

  return NextResponse.json({ asset: updated }, { status: 200 });
}
