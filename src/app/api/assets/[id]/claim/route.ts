import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rate = await checkRateLimit(`claim:${user.id}`, RATE_LIMITS.claim);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "You've claimed several packs recently. Please wait a bit and try again." },
      { status: 429 }
    );
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("claim_asset", {
    p_asset_id: id,
  });

  if (error) {
    console.error("[assets:claim]", error);
    return NextResponse.json(
      { error: "We couldn't add this pack to your library right now. Please try again." },
      { status: 500 }
    );
  }

  const result = data as {
    ok?: boolean;
    error?: string;
    alreadyClaimed?: boolean;
    licensedAs?: string;
    claimedVersion?: string;
  } | null;

  if (!result?.ok) {
    if (result?.error === "ASSET_UNAVAILABLE") {
      return NextResponse.json(
        { error: "This pack is not currently available to claim." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "We couldn't add this pack to your library right now." },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      alreadyClaimed: Boolean(result.alreadyClaimed),
      licensedAs: result.licensedAs,
      claimedVersion: result.claimedVersion,
    },
    { status: 200 }
  );
}
