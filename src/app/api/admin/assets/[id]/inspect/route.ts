import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createPresignedDownloadUrl } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAdmin();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const supabase = await createClient();

  const { data: asset } = await supabase
    .from("assets")
    .select("id, slug, private_zip_key")
    .eq("id", id)
    .maybeSingle();

  if (!asset || !asset.private_zip_key) {
    return NextResponse.json(
      { error: "The .zip archive for this pack isn't available." },
      { status: 404 }
    );
  }

  try {
    const signed = await createPresignedDownloadUrl({
      objectKey: asset.private_zip_key,
      filename: `${asset.slug}-inspect.zip`,
      ttlSeconds: 300,
    });
    return NextResponse.json(signed, { status: 200 });
  } catch (err) {
    console.error("[admin:inspect]", err);
    return NextResponse.json(
      { error: "We couldn't prepare the inspection download right now. Please try again." },
      { status: 500 }
    );
  }
}
