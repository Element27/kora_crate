import { NextResponse } from "next/server";
import { requireApiCreator } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

interface VersionUpdateBody {
  version?: unknown;
  changelog?: unknown;
  privateZipKey?: unknown;
  fileSizeBytes?: unknown;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiCreator();
  if (errorResponse) return errorResponse;

  const { id } = await params;
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("assets")
    .select("id, status, current_version, tech_specs")
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  if (existing.status !== "PUBLISHED") {
    return NextResponse.json(
      { error: "Version updates can only be added after a pack is published." },
      { status: 409 }
    );
  }

  let body: VersionUpdateBody;
  try {
    body = (await request.json()) as VersionUpdateBody;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your request. Please try again." },
      { status: 400 }
    );
  }

  const version = typeof body.version === "string" ? body.version.trim() : "";
  const changelog =
    typeof body.changelog === "string" ? body.changelog.trim() : "";
  const privateZipKey =
    typeof body.privateZipKey === "string" ? body.privateZipKey.trim() : "";
  const fileSizeBytes =
    typeof body.fileSizeBytes === "number"
      ? Math.round(body.fileSizeBytes)
      : 0;

  if (!/^v?\d+\.\d+(\.\d+)?$/i.test(version)) {
    return NextResponse.json(
      { error: "Please enter a version number like v1.1 or v2.0." },
      { status: 400 }
    );
  }

  const normalizedVersion = version.startsWith("v") ? version : `v${version}`;
  if (normalizedVersion === existing.current_version) {
    return NextResponse.json(
      { error: `Please choose a newer version than ${existing.current_version}.` },
      { status: 400 }
    );
  }

  if (changelog.length < 5) {
    return NextResponse.json(
      { error: "Provide changelog notes (at least 5 characters)." },
      { status: 400 }
    );
  }

  if (!privateZipKey || fileSizeBytes <= 0) {
    return NextResponse.json(
      { error: "Upload a replacement .zip archive for this version." },
      { status: 400 }
    );
  }

  const existingSpecs =
    typeof existing.tech_specs === "object" && existing.tech_specs !== null
      ? (existing.tech_specs as Record<string, unknown>)
      : {};
  const history = Array.isArray(existingSpecs.changelogHistory)
    ? existingSpecs.changelogHistory
    : [];

  const nextSpecs = {
    ...existingSpecs,
    changelogHistory: [
      {
        version: normalizedVersion,
        changelog,
        releasedAt: new Date().toISOString(),
      },
      ...history,
    ],
  };

  const { data: updated, error } = await supabase
    .from("assets")
    .update({
      current_version: normalizedVersion,
      private_zip_key: privateZipKey,
      file_size_bytes: fileSizeBytes,
      tech_specs: nextSpecs,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .select("id, slug, current_version, status")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to publish version update." },
      { status: 500 }
    );
  }

  return NextResponse.json({ asset: updated }, { status: 200 });
}
