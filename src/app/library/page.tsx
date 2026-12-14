import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/header";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LibraryList, type LibraryEntry } from "@/components/library/library-list";

async function LibraryContent() {
  const user = await requireUser("/library");
  const supabase = await createClient();

  if (!user.dbUserId) {
    return <LibraryList entries={[]} />;
  }

  const { data, error } = await supabase
    .from("user_library")
    .select(
      "id, asset_id, licensed_as, claimed_version, claimed_at, last_downloaded_at, asset:assets!user_library_asset_id_fkey(id, slug, title, category, current_version, status, creator:users!assets_creator_id_fkey(creator_name))"
    )
    .eq("user_id", user.dbUserId)
    .order("claimed_at", { ascending: false });

  if (error) {
    console.error("[library:load]", error);
    return (
      <div className="rounded-xl border-2 border-accent bg-accent/10 p-6 text-sm font-medium text-accent dark:text-shea">
        We couldn&apos;t load your library right now. Please refresh and try
        again.
      </div>
    );
  }

  const entries: LibraryEntry[] = (data ?? [])
    .map((row) => {
      const r = row as {
        id: string;
        asset_id: string;
        licensed_as: "CC0" | "COMMERCIAL_INDIE";
        claimed_version: string;
        claimed_at: string;
        last_downloaded_at: string | null;
        asset:
          | {
              id: string;
              slug: string;
              title: string;
              category: string;
              current_version: string;
              status: string;
              creator:
                | { creator_name: string | null }
                | { creator_name: string | null }[]
                | null;
            }
          | {
              id: string;
              slug: string;
              title: string;
              category: string;
              current_version: string;
              status: string;
              creator:
                | { creator_name: string | null }
                | { creator_name: string | null }[]
                | null;
            }[]
          | null;
      };

      const assetObj = Array.isArray(r.asset) ? r.asset[0] : r.asset;
      if (!assetObj) return null;

      const creatorObj = Array.isArray(assetObj.creator)
        ? assetObj.creator[0]
        : assetObj.creator;

      return {
        id: r.id,
        assetId: r.asset_id,
        licensedAs: r.licensed_as,
        claimedVersion: r.claimed_version,
        claimedAt: r.claimed_at,
        lastDownloadedAt: r.last_downloaded_at,
        asset: {
          id: assetObj.id,
          slug: assetObj.slug,
          title: assetObj.title,
          category: assetObj.category,
          currentVersion: assetObj.current_version,
          status: assetObj.status,
          creatorName: creatorObj?.creator_name ?? null,
        },
      } satisfies LibraryEntry;
    })
    .filter((item): item is LibraryEntry => item !== null);

  return <LibraryList entries={entries} />;
}

export default function LibraryPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-pixel text-[11px] uppercase tracking-widest text-accent dark:text-shea">
              Developer Library
            </p>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              My Library
            </h1>
            <p className="text-sm text-ink-secondary">
              Your claimed asset packs, preserved license snapshots, and
              15-minute secure downloads.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-border-soft bg-elevated px-3.5 text-xs font-bold text-ink hover:border-border-strong"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-muted">
              Loading your library...
            </div>
          }
        >
          <LibraryContent />
        </Suspense>
      </main>
    </div>
  );
}
