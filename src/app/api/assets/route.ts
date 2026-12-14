import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ASSET_CATEGORIES,
  ENGINE_COMPATIBILITY,
} from "@/lib/assets/constants";

export interface StorefrontAssetItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  engines: string[];
  license_type: string;
  current_version: string;
  preview_urls: string[];
  is_featured: boolean;
  claim_count: number;
  published_at: string | null;
  creator: {
    creator_name: string | null;
    location: string | null;
  } | null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const category = (searchParams.get("category") ?? "").trim();
  const engine = (searchParams.get("engine") ?? "").trim();
  const license = (searchParams.get("license") ?? "").trim();
  const sort = (searchParams.get("sort") ?? "featured").trim();

  const supabase = await createClient();

  let query = supabase
    .from("assets")
    .select(
      "id, slug, title, description, category, tags, engines, license_type, current_version, preview_urls, is_featured, claim_count, published_at, creator:users!assets_creator_id_fkey(creator_name, location)"
    )
    .eq("status", "PUBLISHED");

  if (
    category &&
    (ASSET_CATEGORIES as readonly string[]).includes(category)
  ) {
    query = query.eq("category", category);
  }

  if (
    engine &&
    (ENGINE_COMPATIBILITY as readonly string[]).includes(engine)
  ) {
    query = query.contains("engines", [engine]);
  }

  if (license === "CC0" || license === "COMMERCIAL_INDIE") {
    query = query.eq("license_type", license);
  }

  if (sort === "newest") {
    query = query.order("published_at", { ascending: false, nullsFirst: false });
  } else if (sort === "most_claimed") {
    query = query
      .order("claim_count", { ascending: false })
      .order("published_at", { ascending: false, nullsFirst: false });
  } else {
    // Default: featured first, then newest
    query = query
      .order("is_featured", { ascending: false })
      .order("published_at", { ascending: false, nullsFirst: false });
  }

  const { data, error } = await query.limit(60);

  if (error) {
    console.error("[storefront:assets:get]", error);
    return NextResponse.json(
      {
        error:
          "We couldn't load the asset catalog right now. Please refresh and try again.",
      },
      { status: 500 }
    );
  }

  let assets: StorefrontAssetItem[] = (data ?? []).map((row) => {
    const r = row as StorefrontAssetItem & {
      creator: StorefrontAssetItem["creator"] | StorefrontAssetItem["creator"][];
    };
    return {
      ...r,
      creator: Array.isArray(r.creator) ? (r.creator[0] ?? null) : r.creator,
    };
  });

  // Keyword search across title, description, tags, and creator name
  if (q) {
    const needle = q.toLowerCase();
    assets = assets.filter((item) => {
      const inTitle = item.title.toLowerCase().includes(needle);
      const inDesc = item.description.toLowerCase().includes(needle);
      const inTags = item.tags.some((t) => t.toLowerCase().includes(needle));
      const inCreator = (item.creator?.creator_name ?? "")
        .toLowerCase()
        .includes(needle);
      return inTitle || inDesc || inTags || inCreator;
    });
  }

  return NextResponse.json({ assets }, { status: 200 });
}
