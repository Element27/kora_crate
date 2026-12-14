import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { SiteHeader } from "@/components/header";
import { WovenDivider } from "@/components/woven-divider";
import { StorefrontCatalog } from "@/components/storefront/storefront-catalog";
import { createClient } from "@/lib/supabase/server";
import type { StorefrontAssetItem } from "@/app/api/assets/route";

async function InitialCatalogLoader() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assets")
    .select(
      "id, slug, title, description, category, tags, engines, license_type, current_version, preview_urls, is_featured, claim_count, published_at, creator:users!assets_creator_id_fkey(creator_name, location)"
    )
    .eq("status", "PUBLISHED")
    .order("is_featured", { ascending: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(60);

  if (error) {
    console.error("[storefront:initial-load]", error);
    return (
      <StorefrontCatalog
        initialAssets={[]}
        initialError="We couldn't load the asset catalog right now. Please refresh and try again."
      />
    );
  }

  const assets: StorefrontAssetItem[] = (data ?? []).map((row) => {
    const r = row as StorefrontAssetItem & {
      creator: StorefrontAssetItem["creator"] | StorefrontAssetItem["creator"][];
    };
    return {
      ...r,
      creator: Array.isArray(r.creator) ? (r.creator[0] ?? null) : r.creator,
    };
  });

  return <StorefrontCatalog initialAssets={assets} />;
}

export default function KoraCrateStorefrontPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <SiteHeader />

      {/* Deep Adire Indigo Hero (Hybrid Light / Full Dark Theme) */}
      <section className="relative overflow-hidden bg-indigo-adire text-cream-harmattan pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(#F4A922 1.25px, transparent 1.25px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <p className="font-pixel text-xs uppercase tracking-widest text-shea">
              Africa&apos;s Indie Game Asset Collective
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight leading-[1.08] sm:text-5xl">
              Build our stories with assets made at home.
            </h1>
            <p className="max-w-2xl text-sm text-cream-harmattan/80 leading-relaxed sm:text-base">
              Discover free CC0 and Commercial Indie 2D tilesets, animated
              sprites, UI kits, and indigenous African audio crafted by creators
              across the continent for Godot, Unity, GDevelop, and Construct.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalog"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-shea bg-accent px-5 text-sm font-bold text-accent-ink shadow-[3px_3px_0px_#F4A922] hover:bg-accent-hover transition-all"
              >
                <span>Browse Free Packs</span>
                <ArrowRight className="size-4" />
              </a>
              <Link
                href="/creator/upload"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-indigo-border bg-indigo-surface px-5 text-sm font-bold text-cream-harmattan hover:border-shea transition-colors"
              >
                <Plus className="size-4 text-shea" />
                <span>Publish an Asset Pack</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <WovenDivider />

      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-ink-muted sm:px-6 lg:px-8">
              Loading storefront catalog...
            </div>
          }
        >
          <InitialCatalogLoader />
        </Suspense>
      </main>

      <footer className="border-t-2 border-indigo-border bg-indigo-adire text-cream-harmattan/80 py-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs sm:px-6 lg:px-8">
          <p className="font-display font-bold text-cream-harmattan">
            KoraCrate — Pan-African Indie Game Asset Collective
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/library" className="hover:text-shea">
              My Library
            </Link>
            <Link href="/dashboard" className="hover:text-shea">
              Creator Studio
            </Link>
            <Link href="/login" className="hover:text-shea">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
