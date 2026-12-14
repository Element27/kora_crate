import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendModerationRejectedEmail } from "@/lib/email";

interface RejectBody {
  rejectionReason?: unknown;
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

  let body: RejectBody;
  try {
    body = (await request.json()) as RejectBody;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your request. Please try again." },
      { status: 400 }
    );
  }

  const rejectionReason =
    typeof body.rejectionReason === "string" ? body.rejectionReason.trim() : "";

  if (rejectionReason.length < 5) {
    return NextResponse.json(
      { error: "Please enter a short explanation (at least 5 characters) so the creator knows what to fix." },
      { status: 400 }
    );
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: asset } = await supabase
    .from("assets")
    .select("id, title, status, creator_id")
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

  const { error: updateError } = await supabase
    .from("assets")
    .update({
      status: "REJECTED",
      rejection_reason: rejectionReason,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) {
    console.error("[admin:reject]", updateError);
    return NextResponse.json(
      { error: "We couldn't decline this pack right now. Please try again." },
      { status: 500 }
    );
  }

  await supabase.from("moderation_logs").insert({
    asset_id: id,
    admin_id: user.dbUserId,
    action: "REJECTED",
    notes: rejectionReason,
  });

  const { data: creator } = await supabase
    .from("users")
    .select("email")
    .eq("id", asset.creator_id)
    .maybeSingle();

  if (creator?.email) {
    const origin = new URL(request.url).origin;
    await sendModerationRejectedEmail({
      to: creator.email,
      assetTitle: asset.title,
      reason: rejectionReason,
      editUrl: `${origin}/creator/assets/${id}/edit`,
    }).catch((err) => console.error("[email:reject]", err));
  }

  return NextResponse.json({ status: "REJECTED" }, { status: 200 });
}
