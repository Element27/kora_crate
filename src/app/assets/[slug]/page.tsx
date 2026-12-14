import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/header";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { AssetDetailView } from "@/components/storefront/asset-detail-view";

async function AssetDetailLoader({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const supabase = await createClient();

  const { data: asset, error } = await supabase
    .from("assets")
    .select(
      "id, slug, title, description, category, tags, engines, tech_specs, license_type, current_version, file_size_bytes, preview_urls, audio_preview_urls, status, claim_count, published_at, creator:users!assets_creator_id_fkey(creator_name, location, bio, portfolio_url)"
    )
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("[storefront:asset-detail]", error);
    return (
      <div className="rounded-2xl border-2 border-accent bg-elevated p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">
          We couldn&apos;t load this asset pack right now
        </h1>
        <p className="text-sm text-ink-secondary">
          Please refresh the page or return to the storefront catalog.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink"
        >
          Back to Storefront
        </Link>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">
          Asset pack not found
        </h1>
        <p className="text-sm text-ink-secondary">
          This pack may have moved or the link may be incorrect.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink"
        >
          Browse Storefront
        </Link>
      </div>
    );
  }

  if (asset.status === "ARCHIVED") {
    return (
      <div className="rounded-2xl border-2 border-border-strong bg-elevated p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">
          This asset pack has been unlisted by its creator.
        </h1>
        <p className="text-sm text-ink-secondary">
          If you previously claimed this pack, you can still download it from My
          Library.
        </p>
        <div className="flex justify-center gap-3 pt-1">
          <Link
            href="/library"
            className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink"
          >
            Go to My Library
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-soft bg-canvas px-4 text-xs font-bold text-ink"
          >
            Browse Storefront
          </Link>
        </div>
      </div>
    );
  }

  if (asset.status === "SUSPENDED") {
    return (
      <div className="rounded-2xl border-2 border-accent bg-elevated p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">
          This asset pack has been removed
        </h1>
        <p className="text-sm text-ink-secondary">
          This pack was removed due to a policy or copyright violation and is no
          longer available for download.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-strong bg-elevated px-4 text-xs font-bold text-ink"
        >
          Back to Storefront
        </Link>
      </div>
    );
  }

  if (asset.status !== "PUBLISHED") {
    return (
      <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">
          This asset pack isn&apos;t public yet
        </h1>
        <p className="text-sm text-ink-secondary">
          It may still be a draft or awaiting moderation review.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink"
        >
          Browse Storefront
        </Link>
      </div>
    );
  }

  const user = await getSessionUser();
  let isClaimed = false;
  if (user?.dbUserId) {
    const { data: claimRow } = await supabase
      .from("user_library")
      .select("id")
      .eq("user_id", user.dbUserId)
      .eq("asset_id", asset.id)
      .maybeSingle();
    isClaimed = Boolean(claimRow);
  }

  const creatorRow = Array.isArray(asset.creator)
    ? (asset.creator[0] ?? null)
    : asset.creator;

  const techSpecs =
    typeof asset.tech_specs === "object" && asset.tech_specs !== null
      ? (asset.tech_specs as {
          resolutionOrSampleRate?: string;
          sourceFileTypes?: string[];
        })
      : {};

  return (
    <AssetDetailView
      asset={{
        id: asset.id,
        slug: asset.slug,
        title: asset.title,
        description: asset.description,
        category: asset.category,
        tags: Array.isArray(asset.tags) ? asset.tags : [],
        engines: Array.isArray(asset.engines) ? asset.engines : [],
        techSpecs,
        licenseType: asset.license_type as "CC0" | "COMMERCIAL_INDIE",
        currentVersion: asset.current_version,
        fileSizeBytes: Number(asset.file_size_bytes ?? 0),
        previewUrls: Array.isArray(asset.preview_urls)
          ? asset.preview_urls
          : [],
        audioPreviewUrls: Array.isArray(asset.audio_preview_urls)
          ? asset.audio_preview_urls
          : [],
        claimCount: asset.claim_count,
        publishedAt: asset.published_at,
        creator: creatorRow
          ? {
              creatorName: creatorRow.creator_name,
              location: creatorRow.location,
              bio: creatorRow.bio,
              portfolioUrl: creatorRow.portfolio_url,
            }
          : null,
      }}
      isAuthenticated={Boolean(user)}
      isClaimed={isClaimed}
    />
  );
}

export default function AssetDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-ink-secondary hover:text-accent dark:hover:text-shea"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Catalog</span>
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-muted">
              Loading asset pack details...
            </div>
          }
        >
          <AssetDetailLoader paramsPromise={params} />
        </Suspense>
      </main>
    </div>
  );
}
