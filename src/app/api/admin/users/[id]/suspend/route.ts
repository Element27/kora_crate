import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  if (user.dbUserId === id) {
    return NextResponse.json(
      { error: "You cannot suspend your own admin account." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: target } = await supabase
    .from("users")
    .select("id, is_suspended")
    .eq("id", id)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "We couldn't find that user." }, { status: 404 });
  }

  const nextSuspended = !target.is_suspended;
  const { error } = await supabase
    .from("users")
    .update({ is_suspended: nextSuspended })
    .eq("id", id);

  if (error) {
    console.error("[admin:suspend-user]", error);
    return NextResponse.json(
      { error: "We couldn't update this user's status right now. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({ isSuspended: nextSuspended }, { status: 200 });
}
