import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  if (!user.dbUserId) {
    return NextResponse.json(
      { error: "Your admin profile isn't ready yet. Please refresh and try again." },
      { status: 400 }
    );
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: asset } = await supabase
    .from("assets")
    .select("id, status, is_featured")
    .eq("id", id)
    .maybeSingle();

  if (!asset) {
    return NextResponse.json({ error: "We couldn't find that asset pack." }, { status: 404 });
  }

  if (asset.status !== "PUBLISHED") {
    return NextResponse.json(
      { error: "Only published packs can be highlighted as Staff Picks." },
      { status: 409 }
    );
  }

  const nextFeatured = !asset.is_featured;
  const { error: updateError } = await supabase
    .from("assets")
    .update({
      is_featured: nextFeatured,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    console.error("[admin:feature]", updateError);
    return NextResponse.json(
      { error: "We couldn't update the Staff Pick status right now. Please try again." },
      { status: 500 }
    );
  }

  await supabase.from("moderation_logs").insert({
    asset_id: id,
    admin_id: user.dbUserId,
    action: "FEATURED",
    notes: nextFeatured ? "Marked as Staff Pick" : "Removed Staff Pick",
  });

  return NextResponse.json({ isFeatured: nextFeatured }, { status: 200 });
}
