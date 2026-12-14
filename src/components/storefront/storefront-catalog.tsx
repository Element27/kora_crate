"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ImageOff,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import {
  ASSET_CATEGORIES,
  ENGINE_COMPATIBILITY,
} from "@/lib/assets/constants";
import type { StorefrontAssetItem } from "@/app/api/assets/route";

interface StorefrontCatalogProps {
  initialAssets: StorefrontAssetItem[];
  initialError?: string | null;
}

function AssetCard({ asset }: { asset: StorefrontAssetItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const coverUrl = asset.preview_urls[0];

  return (
    <Link
      href={`/assets/${asset.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border-2 border-border-strong bg-elevated shadow-tactile transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b-2 border-border-strong bg-subtle">
        {coverUrl && !imgFailed ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={coverUrl}
            alt={asset.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-ink-muted">
            <ImageOff className="size-6" />
            <span className="font-mono text-[11px]">Preview unavailable</span>
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {asset.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-md border border-baobab bg-shea px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-baobab">
              <Star className="size-3 fill-current" />
              <span>Staff Pick</span>
            </span>
          )}
          <span className="rounded-md border border-border-strong bg-elevated/95 px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
            {asset.category}
          </span>
        </div>

        <span className="absolute right-2.5 bottom-2.5 rounded-md border border-border-strong bg-calabash px-2 py-0.5 font-mono text-[10px] font-bold text-calabash-ink">
          Free • {asset.license_type === "CC0" ? "CC0" : "Indie"}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-1.5">
          <h3 className="line-clamp-2 font-display text-base font-bold text-ink group-hover:text-accent dark:group-hover:text-shea">
            {asset.title}
          </h3>
          <p className="text-xs text-ink-secondary">
            by{" "}
            <span className="font-semibold text-ink">
              {asset.creator?.creator_name ?? "African Creator"}
            </span>
            {asset.creator?.location ? ` • ${asset.creator.location}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-2.5 text-[11px] font-mono text-ink-muted">
          <span>{asset.engines.slice(0, 2).join(", ")}</span>
          <span>
            {asset.current_version} • {asset.claim_count} claims
          </span>
        </div>
      </div>
    </Link>
  );
}

export function StorefrontCatalog({
  initialAssets,
  initialError = null,
}: StorefrontCatalogProps) {
  const [assets, setAssets] = useState<StorefrontAssetItem[]>(initialAssets);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [engine, setEngine] = useState("");
  const [license, setLicense] = useState("");
  const [sort, setSort] = useState("featured");

  const isFirstRender = useRef(true);

  const fetchFilteredAssets = useCallback(
    async (params: {
      q: string;
      category: string;
      engine: string;
      license: string;
      sort: string;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams();
        if (params.q.trim()) sp.set("q", params.q.trim());
        if (params.category) sp.set("category", params.category);
        if (params.engine) sp.set("engine", params.engine);
        if (params.license) sp.set("license", params.license);
        if (params.sort) sp.set("sort", params.sort);

        const res = await fetch(`/api/assets?${sp.toString()}`);
        const data = (await res.json()) as {
          assets?: StorefrontAssetItem[];
          error?: string;
        };

        if (!res.ok || !data.assets) {
          setError(
            data.error ??
              "We couldn't load the asset catalog right now. Please try again."
          );
          return;
        }
        setAssets(data.assets);
      } catch {
        setError(
          "We couldn't reach the catalog right now. Please check your connection and try again."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchFilteredAssets({ q, category, engine, license, sort });
    }, 220);
    return () => clearTimeout(timer);
  }, [q, category, engine, license, sort, fetchFilteredAssets]);

  const hasActiveFilters = Boolean(
    q.trim() || category || engine || license || sort !== "featured"
  );

  const resetFilters = () => {
    setQ("");
    setCategory("");
    setEngine("");
    setLicense("");
    setSort("featured");
  };

  const featuredAssets = !hasActiveFilters
    ? assets.filter((a) => a.is_featured).slice(0, 3)
    : [];

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Staff Picks Band */}
      {featuredAssets.length > 0 && (
        <div className="mb-10 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-accent dark:text-shea" />
            <h2 className="font-display text-xl font-bold text-ink">
              Staff Picks
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredAssets.map((asset) => (
              <AssetCard key={`featured-${asset.id}`} asset={asset} />
            ))}
          </div>
        </div>
      )}

      {/* Search & Faceted Filters */}
      <div className="mb-8 space-y-4 rounded-2xl border-2 border-border-strong bg-elevated p-4 shadow-tactile-sm sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search tilesets, creators, tags..."
              aria-label="Search assets"
              className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas pr-3.5 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-semibold text-ink focus:border-border-strong focus:outline-none md:col-span-2"
          >
            <option value="">All Categories</option>
            {ASSET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            aria-label="Filter by game engine"
            className="min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-semibold text-ink focus:border-border-strong focus:outline-none md:col-span-2"
          >
            <option value="">All Engines</option>
            {ENGINE_COMPATIBILITY.map((eng) => (
              <option key={eng} value={eng}>
                {eng}
              </option>
            ))}
          </select>

          <select
            value={license}
            onChange={(e) => setLicense(e.target.value)}
            aria-label="Filter by license"
            className="min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-semibold text-ink focus:border-border-strong focus:outline-none md:col-span-2"
          >
            <option value="">All Licenses</option>
            <option value="CC0">CC0 Public Domain</option>
            <option value="COMMERCIAL_INDIE">Free Commercial Indie</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort assets"
            className="min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-semibold text-ink focus:border-border-strong focus:outline-none md:col-span-2"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest Drops</option>
            <option value="most_claimed">Sort: Most Claimed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-mono">
            {loading && <Loader2 className="size-3.5 animate-spin" />}
            <span>
              Showing {assets.length} published{" "}
              {assets.length === 1 ? "pack" : "packs"}
            </span>
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-soft bg-canvas px-2.5 py-1 font-semibold text-ink hover:border-border-strong"
            >
              <RotateCcw className="size-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border-2 border-accent bg-accent/10 p-4 text-sm font-medium text-accent dark:text-shea"
        >
          {error}
        </div>
      )}

      {!error && assets.length === 0 ? (
        <div className="rounded-2xl border-2 border-border-soft bg-elevated p-10 text-center space-y-3">
          <p className="font-display text-lg font-bold text-ink">
            No asset packs match your filters yet
          </p>
          <p className="mx-auto max-w-md text-sm text-ink-secondary">
            Try clearing your search or choosing a different category, engine,
            or license filter.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <AssetCard key={asset.id} asset={asset} />
          ))}
        </div>
      )}
    </section>
  );
}
