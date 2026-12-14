"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ImageOff,
  Loader2,
  MapPin,
  Music,
  ShieldCheck,
} from "lucide-react";
import { LICENSE_PRESETS } from "@/lib/assets/constants";

export interface AssetDetailData {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  engines: string[];
  techSpecs: {
    resolutionOrSampleRate?: string;
    sourceFileTypes?: string[];
  };
  licenseType: "CC0" | "COMMERCIAL_INDIE";
  currentVersion: string;
  fileSizeBytes: number;
  previewUrls: string[];
  audioPreviewUrls: string[];
  claimCount: number;
  publishedAt: string | null;
  creator: {
    creatorName: string | null;
    location: string | null;
    bio: string | null;
    portfolioUrl: string | null;
  } | null;
}

interface AssetDetailViewProps {
  asset: AssetDetailData;
  isAuthenticated: boolean;
  isClaimed: boolean;
}

export function AssetDetailView({
  asset,
  isAuthenticated,
  isClaimed,
}: AssetDetailViewProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [claimed, setClaimed] = useState(isClaimed);
  const [busy, setBusy] = useState(false);
  const [ctaFeedback, setCtaFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleClaimAndDownload = async () => {
    setBusy(true);
    setCtaFeedback(null);
    try {
      if (!claimed) {
        const claimRes = await fetch(`/api/assets/${asset.id}/claim`, {
          method: "POST",
        });
        const claimData = (await claimRes.json()) as { error?: string };
        if (!claimRes.ok) {
          setCtaFeedback({
            type: "error",
            message:
              claimData.error ??
              "We couldn't add this pack to your library right now.",
          });
          return;
        }
        setClaimed(true);
      }

      const dlRes = await fetch(`/api/library/${asset.id}/download`, {
        method: "POST",
      });
      const dlData = (await dlRes.json()) as {
        downloadUrl?: string;
        error?: string;
      };
      if (!dlRes.ok || !dlData.downloadUrl) {
        setCtaFeedback({
          type: "error",
          message:
            dlData.error ??
            "Added to your library, but we couldn't start the download right now.",
        });
        router.refresh();
        return;
      }

      window.open(dlData.downloadUrl, "_blank", "noopener,noreferrer");
      setCtaFeedback({
        type: "success",
        message: "Saved to My Library! Your 15-minute download has started.",
      });
      router.refresh();
    } catch {
      setCtaFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  const previews = asset.previewUrls;
  const currentUrl = previews[activeIndex];
  const licenseInfo =
    LICENSE_PRESETS.find((l) => l.value === asset.licenseType) ??
    LICENSE_PRESETS[0];

  const prevSlide = () => {
    setActiveIndex((prev) => (prev === 0 ? previews.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setActiveIndex((prev) => (prev === previews.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left Column: Carousel, Audio Previews, Description */}
      <div className="space-y-6 lg:col-span-8">
        {/* Preview Carousel */}
        <div className="overflow-hidden rounded-2xl border-2 border-border-strong bg-elevated shadow-tactile">
          <div className="relative aspect-[16/10] w-full bg-subtle">
            {currentUrl && !brokenImages[activeIndex] ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={currentUrl}
                alt={`${asset.title} preview ${activeIndex + 1}`}
                onError={() =>
                  setBrokenImages((prev) => ({ ...prev, [activeIndex]: true }))
                }
                className="h-full w-full object-contain bg-indigo-adire/5"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
                <ImageOff className="size-8" />
                <span className="text-xs font-medium">
                  This preview image couldn&apos;t be loaded.
                </span>
              </div>
            )}

            {previews.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous preview image"
                  className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full border-2 border-border-strong bg-elevated/90 p-2 text-ink shadow-tactile-sm hover:bg-canvas"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next preview image"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full border-2 border-border-strong bg-elevated/90 p-2 text-ink shadow-tactile-sm hover:bg-canvas"
                >
                  <ChevronRight className="size-4" />
                </button>
              </>
            )}
          </div>

          {previews.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t-2 border-border-soft bg-canvas p-3">
              {previews.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`size-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    idx === activeIndex
                      ? "border-accent shadow-tactile-sm"
                      : "border-border-soft opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Embedded Audio Previews */}
        {asset.audioPreviewUrls.length > 0 && (
          <div className="rounded-2xl border-2 border-border-strong bg-elevated p-5 shadow-tactile-sm space-y-3">
            <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
              <Music className="size-4 text-accent dark:text-shea" />
              <span>Audio Previews</span>
            </h2>
            <div className="space-y-3">
              {asset.audioPreviewUrls.map((url, idx) => (
                <div
                  key={url}
                  className="rounded-xl border border-border-soft bg-canvas p-3 space-y-1.5"
                >
                  <p className="font-mono text-xs font-semibold text-ink-secondary">
                    Track Preview {idx + 1}
                  </p>
                  <audio
                    controls
                    preload="metadata"
                    src={url}
                    className="h-9 w-full"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Description & Tags */}
        <div className="rounded-2xl border-2 border-border-soft bg-elevated p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            About This Pack
          </h2>
          <div className="whitespace-pre-line text-sm text-ink-secondary leading-relaxed">
            {asset.description}
          </div>

          {asset.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {asset.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border-soft bg-subtle px-3 py-1 text-xs font-semibold text-ink"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: CTA, License, Tech Specs, Creator Attribution */}
      <aside className="space-y-5 lg:col-span-4">
        <div className="rounded-2xl border-2 border-border-strong bg-elevated p-6 shadow-tactile space-y-4">
          <div className="space-y-2">
            <span className="inline-block rounded-md border border-border-soft bg-subtle px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
              {asset.category}
            </span>
            <h1 className="font-display text-2xl font-bold text-ink leading-tight">
              {asset.title}
            </h1>
          </div>

          {!isAuthenticated ? (
            <Link
              href={`/login?next=${encodeURIComponent(`/assets/${asset.slug}`)}`}
              className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-border-strong bg-accent px-5 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover transition-all"
            >
              <Download className="size-4" />
              <span>Get Pack (Free)</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={handleClaimAndDownload}
              className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-border-strong bg-accent px-5 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60 transition-all"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              <span>{claimed ? "Download Again" : "Get Pack (Free)"}</span>
            </button>
          )}

          {ctaFeedback && (
            <div
              role={ctaFeedback.type === "error" ? "alert" : "status"}
              className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                ctaFeedback.type === "error"
                  ? "border-accent bg-accent/10 text-accent dark:text-shea"
                  : "border-calabash bg-calabash-soft text-calabash dark:text-ink"
              }`}
            >
              {ctaFeedback.message}{" "}
              {ctaFeedback.type === "success" && (
                <Link href="/library" className="underline font-bold">
                  Open My Library
                </Link>
              )}
            </div>
          )}

          <div className="rounded-xl border-2 border-calabash bg-calabash-soft p-3.5 space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-calabash dark:text-ink">
              <ShieldCheck className="size-4" />
              <span>{licenseInfo.label}</span>
            </p>
            <p className="text-xs text-ink-secondary">{licenseInfo.summary}</p>
          </div>
        </div>

        {/* Technical Specs */}
        <div className="rounded-2xl border-2 border-border-soft bg-elevated p-5 space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink">
            Technical Specs
          </h2>
          <dl className="divide-y divide-border-soft text-xs">
            <div className="flex justify-between gap-2 py-2">
              <dt className="text-ink-muted">Version</dt>
              <dd className="font-mono font-semibold text-ink">
                {asset.currentVersion}
              </dd>
            </div>
            <div className="flex justify-between gap-2 py-2">
              <dt className="text-ink-muted">Archive Size</dt>
              <dd className="font-mono font-semibold text-ink">
                {(asset.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB (.zip)
              </dd>
            </div>
            {asset.techSpecs.resolutionOrSampleRate && (
              <div className="flex justify-between gap-2 py-2">
                <dt className="text-ink-muted">Spec</dt>
                <dd className="font-mono font-semibold text-ink">
                  {asset.techSpecs.resolutionOrSampleRate}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-2 py-2">
              <dt className="text-ink-muted">Engines</dt>
              <dd className="text-right font-semibold text-ink">
                {asset.engines.join(", ")}
              </dd>
            </div>
            {asset.techSpecs.sourceFileTypes &&
              asset.techSpecs.sourceFileTypes.length > 0 && (
                <div className="flex justify-between gap-2 py-2">
                  <dt className="text-ink-muted">File Types</dt>
                  <dd className="font-mono font-semibold text-ink">
                    {asset.techSpecs.sourceFileTypes.join(", ")}
                  </dd>
                </div>
              )}
            <div className="flex justify-between gap-2 py-2">
              <dt className="text-ink-muted">Total Claims</dt>
              <dd className="font-mono font-semibold text-ink">
                {asset.claimCount}
              </dd>
            </div>
          </dl>
        </div>

        {/* Creator Attribution */}
        <div className="rounded-2xl border-2 border-border-soft bg-elevated p-5 space-y-2.5">
          <p className="font-pixel text-[10px] uppercase tracking-widest text-accent dark:text-shea">
            Created By
          </p>
          <p className="font-display text-lg font-bold text-ink">
            {asset.creator?.creatorName ?? "African Indie Creator"}
          </p>
          {asset.creator?.location && (
            <p className="inline-flex items-center gap-1 text-xs text-ink-muted">
              <MapPin className="size-3.5" />
              <span>{asset.creator.location}</span>
            </p>
          )}
          {asset.creator?.bio && (
            <p className="text-xs text-ink-secondary leading-relaxed">
              {asset.creator.bio}
            </p>
          )}
          {asset.creator?.portfolioUrl && (
            <a
              href={asset.creator.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline dark:text-shea"
            >
              <span>Visit Portfolio</span>
              <ExternalLink className="size-3" />
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}
