"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileArchive, Loader2, Upload } from "lucide-react";

interface VersionUpdateFormProps {
  assetId: string;
  title: string;
  currentVersion: string;
}

function extractDisplayFilename(keyOrUrl: string): string {
  const lastSegment = keyOrUrl.split("/").pop() ?? keyOrUrl;
  const withoutUuid = lastSegment.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
    ""
  );
  try {
    return decodeURIComponent(withoutUuid);
  } catch {
    return withoutUuid;
  }
}

export function VersionUpdateForm({
  assetId,
  title,
  currentVersion,
}: VersionUpdateFormProps) {
  const router = useRouter();
  const [version, setVersion] = useState("");
  const [changelog, setChangelog] = useState("");
  const [privateZipKey, setPrivateZipKey] = useState<string | null>(null);
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "zip",
          filename: file.name,
          contentType: file.type || "application/zip",
          sizeBytes: file.size,
        }),
      });
      const data = (await presignRes.json()) as {
        uploadUrl?: string;
        objectKey?: string;
        error?: string;
      };
      if (!presignRes.ok || !data.uploadUrl || !data.objectKey) {
        throw new Error(
          data.error ?? "We couldn't start the file upload. Please try again."
        );
      }
      const putRes = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/zip" },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(
          "The file upload didn't complete. Please check your connection and try again."
        );
      }
      setPrivateZipKey(data.objectKey);
      setFileSizeBytes(file.size);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload .zip.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setDone(false);
    try {
      const res = await fetch(`/api/creator/assets/${assetId}/version`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version,
          changelog,
          privateZipKey,
          fileSizeBytes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to publish version update.");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border-2 border-border-strong bg-elevated p-6 shadow-tactile sm:p-8"
    >
      <div className="space-y-1">
        <p className="font-pixel text-[11px] uppercase tracking-widest text-calabash dark:text-shea">
          Published Pack • Current {currentVersion}
        </p>
        <h1 className="font-display text-2xl font-bold text-ink">
          Publish Version Update: {title}
        </h1>
        <p className="text-sm text-ink-secondary">
          Upload a replacement .zip archive without delisting your live
          storefront page. Existing claimers will see an &ldquo;Update
          Available&rdquo; badge in My Library.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border-2 border-accent bg-accent/10 px-4 py-3 text-xs font-semibold text-accent dark:text-shea"
        >
          {error}
        </div>
      )}

      {done && (
        <div className="flex items-center gap-2 rounded-lg border-2 border-calabash bg-calabash-soft px-4 py-3 text-xs font-semibold text-calabash dark:text-ink">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>New version published live.</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="next-version"
          className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
        >
          New Version String (e.g. v1.1)
        </label>
        <input
          id="next-version"
          type="text"
          required
          value={version}
          onChange={(e) => setVersion(e.target.value)}
          placeholder="v1.1"
          className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 font-mono text-sm text-ink focus:border-border-strong focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="version-changelog"
          className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
        >
          Changelog Notes
        </label>
        <textarea
          id="version-changelog"
          required
          rows={4}
          value={changelog}
          onChange={(e) => setChangelog(e.target.value)}
          placeholder="Added 12 new market stall variations and fixed transparent pixel edges."
          className="w-full rounded-lg border-2 border-border-soft bg-canvas p-3.5 text-sm text-ink focus:border-border-strong focus:outline-none"
        />
      </div>

      <div className="space-y-2 rounded-xl border-2 border-border-soft bg-subtle/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-secondary">
            <FileArchive className="size-4 text-accent dark:text-shea" />
            <span>Replacement .zip (Max 250 MB)</span>
          </span>
          <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border-2 border-border-strong bg-elevated px-3 text-xs font-bold text-ink hover:bg-canvas">
            {uploading && <Loader2 className="size-3.5 animate-spin" />}
            <span>{privateZipKey ? "Replace .zip" : "Upload .zip"}</span>
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={handleZipUpload}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>
        {privateZipKey && (
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-calabash dark:text-emerald-400">
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span>
              {extractDisplayFilename(privateZipKey)} (
              {(fileSizeBytes / (1024 * 1024)).toFixed(2)} MB)
            </span>
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={saving || uploading || !privateZipKey}
        className="inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-border-strong bg-accent px-5 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60"
      >
        {saving ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Upload className="size-4" />
        )}
        <span>Publish Version Update</span>
      </button>
    </form>
  );
}
