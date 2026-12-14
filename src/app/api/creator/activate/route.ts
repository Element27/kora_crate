import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

interface ActivateCreatorBody {
  creatorName?: unknown;
  location?: unknown;
  bio?: unknown;
  portfolioUrl?: unknown;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  let body: ActivateCreatorBody;
  try {
    body = (await request.json()) as ActivateCreatorBody;
  } catch {
    return NextResponse.json(
      { error: "Something went wrong with your submission. Please refresh and try again." },
      { status: 400 }
    );
  }

  const creatorName =
    typeof body.creatorName === "string" ? body.creatorName.trim() : "";
  const location =
    typeof body.location === "string" ? body.location.trim() : "";
  const bio = typeof body.bio === "string" ? body.bio.trim() : "";
  const rawPortfolio =
    typeof body.portfolioUrl === "string" ? body.portfolioUrl.trim() : "";

  if (creatorName.length < 3 || creatorName.length > 30) {
    return NextResponse.json(
      { error: "Creator Display Name must be between 3 and 30 characters." },
      { status: 400 }
    );
  }

  if (!/^[a-zA-Z0-9 _.-]+$/.test(creatorName)) {
    return NextResponse.json(
      {
        error:
          "Display name can only use letters, numbers, spaces, dots, hyphens, and underscores.",
      },
      { status: 400 }
    );
  }

  if (location.length < 2 || location.length > 80) {
    return NextResponse.json(
      { error: "Country/City is required (2–80 characters)." },
      { status: 400 }
    );
  }

  if (bio.length < 1 || bio.length > 280) {
    return NextResponse.json(
      { error: "Short Bio is required and must be 280 characters or fewer." },
      { status: 400 }
    );
  }

  if (rawPortfolio && !isValidHttpUrl(rawPortfolio)) {
    return NextResponse.json(
      { error: "Please enter a valid website link starting with https:// or http://." },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  // Check creator_name uniqueness excluding current user
  const { data: existingName } = await supabase
    .from("users")
    .select("auth_provider_id")
    .ilike("creator_name", creatorName)
    .neq("auth_provider_id", user.id)
    .maybeSingle();

  if (existingName) {
    return NextResponse.json(
      { error: "That Creator Display Name is already taken." },
      { status: 409 }
    );
  }

  const profileFields = {
    is_creator: true,
    creator_name: creatorName,
    location,
    bio,
    portfolio_url: rawPortfolio || null,
  };

  const query = user.dbUserId
    ? supabase
        .from("users")
        .update(profileFields)
        .eq("auth_provider_id", user.id)
    : supabase.from("users").upsert(
        {
          auth_provider_id: user.id,
          email: user.email,
          ...profileFields,
        },
        { onConflict: "auth_provider_id" }
      );

  const { data: updated, error } = await query
    .select("id, creator_name, location, bio, portfolio_url, is_creator")
    .single();

  if (error) {
    console.error("[creator:activate]", error);
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "That Creator Display Name is already taken." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "We couldn't save your creator profile right now. Please try again in a moment." },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile: updated }, { status: 200 });
}
