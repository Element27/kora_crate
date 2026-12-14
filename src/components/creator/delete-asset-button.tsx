"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";

interface DeleteAssetButtonProps {
  assetId: string;
  title: string;
  claimCount: number;
}

export function DeleteAssetButton({
  assetId,
  title,
  claimCount,
}: DeleteAssetButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isArchivedPath = claimCount >= 1;

  const handleDelete = async () => {
    const confirmMessage = isArchivedPath
      ? `Unlist "${title}"? It has ${claimCount} existing claim(s), so it will be hidden from the storefront while existing claimers keep access in My Library.`
      : `Permanently delete "${title}"? It has 0 claims, so all files and database records will be removed.`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/creator/assets/${assetId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(
          data.error ?? "We couldn't remove this pack right now. Please try again."
        );
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(
        "We couldn't reach the server. Please check your connection and try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-border-soft bg-elevated p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-sm font-bold text-ink">
            {isArchivedPath ? "Unlist Asset Pack" : "Delete Asset Pack"}
          </h2>
          <p className="text-xs text-ink-secondary">
            {isArchivedPath
              ? `This pack has ${claimCount} claim(s). Unlisting hides it from public discovery while preserving downloads for existing claimers.`
              : "This pack has 0 claims. Deleting it permanently removes the .zip, previews, and listing."}
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
          <span>{isArchivedPath ? "Unlist Pack" : "Delete Permanently"}</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-semibold text-accent dark:text-shea">
          {error}
        </p>
      )}
    </div>
  );
}
