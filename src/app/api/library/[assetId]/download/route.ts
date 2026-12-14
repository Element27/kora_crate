import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { createPresignedDownloadUrl } from "@/lib/storage";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ assetId: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  if (!user.dbUserId) {
    return NextResponse.json(
      { error: "Your account profile isn't ready yet. Please refresh and try again." },
      { status: 400 }
    );
  }

  const rate = await checkRateLimit(`download:${user.id}`, RATE_LIMITS.download);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "You've reached the hourly download limit. Please try again shortly." },
      { status: 429 }
    );
  }

  const { assetId } = await params;
  const supabase = await createClient();

  // Verify user_library entitlement
  const { data: claim } = await supabase
    .from("user_library")
    .select("id")
    .eq("user_id", user.dbUserId)
    .eq("asset_id", assetId)
    .maybeSingle();

  if (!claim) {
    return NextResponse.json(
      { error: "Please claim this pack into your library before downloading." },
      { status: 403 }
    );
  }

  const { data: asset } = await supabase
    .from("assets")
    .select("id, slug, status, current_version, private_zip_key")
    .eq("id", assetId)
    .maybeSingle();

  if (!asset) {
    return NextResponse.json(
      { error: "We couldn't find that asset pack." },
      { status: 404 }
    );
  }

  if (asset.status === "SUSPENDED") {
    return NextResponse.json(
      {
        error:
          "This pack was removed due to a policy or copyright violation and is no longer available for download.",
      },
      { status: 403 }
    );
  }

  if (!asset.private_zip_key) {
    return NextResponse.json(
      { error: "The download file for this pack is currently unavailable." },
      { status: 404 }
    );
  }

  try {
    const signed = await createPresignedDownloadUrl({
      objectKey: asset.private_zip_key,
      filename: `${asset.slug}-${asset.current_version}.zip`,
      ttlSeconds: 900,
    });

    await supabase
      .from("user_library")
      .update({
        last_downloaded_at: new Date().toISOString(),
        claimed_version: asset.current_version,
      })
      .eq("id", claim.id);

    return NextResponse.json(signed, { status: 200 });
  } catch (err) {
    console.error("[library:download]", err);
    return NextResponse.json(
      { error: "We couldn't prepare your download link right now. Please try again." },
      { status: 500 }
    );
  }
}
