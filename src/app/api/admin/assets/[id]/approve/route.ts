import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendModerationApprovedEmail } from "@/lib/email";

export async function POST(
  request: Request,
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
    .select("id, slug, title, status, creator_id")
    .eq("id", id)
    .maybeSingle();

  if (!asset) {
    return NextResponse.json({ error: "We couldn't find that asset pack." }, { status: 404 });
  }

  if (asset.status !== "PENDING_REVIEW") {
    return NextResponse.json(
      { error: "This pack is no longer waiting for review." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("assets")
    .update({
      status: "PUBLISHED",
      published_at: now,
      rejection_reason: null,
      updated_at: now,
    })
    .eq("id", id);

  if (updateError) {
    console.error("[admin:approve]", updateError);
    return NextResponse.json(
      { error: "We couldn't approve this pack right now. Please try again." },
      { status: 500 }
    );
  }

  await supabase.from("moderation_logs").insert({
    asset_id: id,
    admin_id: user.dbUserId,
    action: "APPROVED",
    notes: "Approved for public storefront.",
  });

  const { data: creator } = await supabase
    .from("users")
    .select("email")
    .eq("id", asset.creator_id)
    .maybeSingle();

  if (creator?.email) {
    const origin = new URL(request.url).origin;
    await sendModerationApprovedEmail({
      to: creator.email,
      assetTitle: asset.title,
      assetUrl: `${origin}/assets/${asset.slug}`,
    }).catch((err) => console.error("[email:approve]", err));
  }

  return NextResponse.json({ status: "PUBLISHED" }, { status: 200 });
}
