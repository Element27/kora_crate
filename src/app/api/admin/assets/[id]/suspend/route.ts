import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deletePrivateObject } from "@/lib/storage";
import { sendAssetSuspendedEmail } from "@/lib/email";

interface SuspendAssetBody {
  reason?: unknown;
}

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

  let body: SuspendAssetBody;
  try {
    body = (await request.json()) as SuspendAssetBody;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your request. Please try again." },
      { status: 400 }
    );
  }

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (reason.length < 5) {
    return NextResponse.json(
      { error: "Please provide a short reason (at least 5 characters) for the policy takedown." },
      { status: 400 }
    );
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: asset } = await supabase
    .from("assets")
    .select("id, title, status, creator_id, private_zip_key")
    .eq("id", id)
    .maybeSingle();

  if (!asset) {
    return NextResponse.json(
      { error: "We couldn't find that asset pack." },
      { status: 404 }
    );
  }

  if (asset.status === "SUSPENDED") {
    return NextResponse.json(
      { error: "This pack is already suspended." },
      { status: 409 }
    );
  }

  // Case C: Immediately purge private .zip and revoke all downloads
  if (asset.private_zip_key) {
    await deletePrivateObject(asset.private_zip_key).catch((err) =>
      console.error("[admin:suspend:purge-zip]", err)
    );
  }

  const { error: updateError } = await supabase
    .from("assets")
    .update({
      status: "SUSPENDED",
      is_featured: false,
      private_zip_key: null,
      rejection_reason: reason,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    console.error("[admin:suspend:asset]", updateError);
    return NextResponse.json(
      { error: "We couldn't suspend this pack right now. Please try again." },
      { status: 500 }
    );
  }

  await supabase.from("moderation_logs").insert({
    asset_id: id,
    admin_id: user.dbUserId,
    action: "SUSPENDED",
    notes: reason,
  });

  const { data: creator } = await supabase
    .from("users")
    .select("email")
    .eq("id", asset.creator_id)
    .maybeSingle();

  if (creator?.email) {
    await sendAssetSuspendedEmail({
      to: creator.email,
      assetTitle: asset.title,
      reason,
    }).catch((err) => console.error("[email:suspend-asset]", err));
  }

  return NextResponse.json({ status: "SUSPENDED" }, { status: 200 });
}
