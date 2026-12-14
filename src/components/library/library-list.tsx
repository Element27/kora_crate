"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  ArrowUpCircle,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
} from "lucide-react";

export interface LibraryEntry {
  id: string;
  assetId: string;
  licensedAs: "CC0" | "COMMERCIAL_INDIE";
  claimedVersion: string;
  claimedAt: string;
  lastDownloadedAt: string | null;
  asset: {
    id: string;
    slug: string;
    title: string;
    category: string;
    currentVersion: string;
    status: string;
    creatorName: string | null;
  };
}

export function LibraryList({ entries }: { entries: LibraryEntry[] }) {
  const router = useRouter();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleDownload = async (assetId: string) => {
    setDownloadingId(assetId);
    setFeedback(null);

    try {
      const res = await fetch(`/api/library/${assetId}/download`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        downloadUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.downloadUrl) {
        setFeedback({
          type: "error",
          message:
            data.error ??
            "We couldn't start your download right now. Please try again.",
        });
        return;
      }

      window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
      setFeedback({
        type: "success",
        message: "Download started. Your secure link is valid for 15 minutes.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-border-soft bg-elevated p-10 text-center space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">
          Your library is empty
        </h2>
        <p className="mx-auto max-w-md text-sm text-ink-secondary">
          Explore the KoraCrate storefront and claim free 2D tilesets,
          sprites, UI kits, and audio packs to keep them here.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover"
        >
          Browse Storefront
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded-xl border-2 px-4 py-3 text-xs font-semibold ${
            feedback.type === "error"
              ? "border-accent bg-accent/10 text-accent dark:text-shea"
              : "border-calabash bg-calabash-soft text-calabash dark:text-ink"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="space-y-3">
        {entries.map((entry) => {
          const isSuspended = entry.asset.status === "SUSPENDED";
          const isArchived = entry.asset.status === "ARCHIVED";
          const hasUpdate =
            !isSuspended &&
            entry.claimedVersion !== entry.asset.currentVersion;

          return (
            <div
              key={entry.id}
              className={`rounded-2xl border-2 p-5 transition-colors ${
                isSuspended
                  ? "border-accent/60 bg-subtle/60 opacity-80"
                  : "border-border-strong bg-elevated shadow-tactile-sm"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-ink">
                      {entry.asset.title}
                    </h2>

                    <span className="inline-flex items-center gap-1 rounded-md border border-border-soft bg-calabash-soft px-2 py-0.5 font-mono text-[11px] font-bold text-calabash dark:text-ink">
                      <ShieldCheck className="size-3" />
                      <span>
                        {entry.licensedAs === "CC0"
                          ? "CC0 Public Domain"
                          : "Free Commercial Indie"}
                      </span>
                    </span>

                    {hasUpdate && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-shea px-2 py-0.5 font-mono text-[11px] font-bold text-baobab">
                        <ArrowUpCircle className="size-3" />
                        <span>
                          Update Available ({entry.asset.currentVersion})
                        </span>
                      </span>
                    )}

                    {isArchived && (
                      <span className="rounded-md border border-border-soft bg-subtle px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                        Unlisted by Creator (Access Preserved)
                      </span>
                    )}
                  </div>

                  {isSuspended ? (
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent dark:text-shea">
                      <AlertOctagon className="size-4 shrink-0" />
                      <span>Removed due to policy or copyright violation</span>
                    </p>
                  ) : (
                    <p className="text-xs text-ink-muted">
                      {entry.asset.category} • by{" "}
                      {entry.asset.creatorName ?? "African Creator"} • Claimed{" "}
                      {new Date(entry.claimedAt).toLocaleDateString()} • Your
                      version:{" "}
                      <span className="font-mono font-semibold text-ink">
                        {entry.claimedVersion}
                      </span>
                    </p>
                  )}
                </div>

                {!isSuspended && (
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.asset.status === "PUBLISHED" && (
                      <Link
                        href={`/assets/${entry.asset.slug}`}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-bold text-ink hover:border-border-strong"
                      >
                        <span>View Page</span>
                        <ExternalLink className="size-3.5" />
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={downloadingId === entry.assetId}
                      onClick={() => handleDownload(entry.assetId)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60"
                    >
                      {downloadingId === entry.assetId ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Download className="size-3.5" />
                      )}
                      <span>
                        {hasUpdate
                          ? `Download ${entry.asset.currentVersion}`
                          : "Download .zip"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
