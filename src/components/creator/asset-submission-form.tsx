"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileArchive,
  ImagePlus,
  Loader2,
  Music,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  ASSET_CATEGORIES,
  CATEGORY_SPECS,
  CULTURAL_TAGS,
  ENGINE_COMPATIBILITY,
  LICENSE_PRESETS,
  type AssetCategory,
  type AssetStatus,
  type LicenseType,
} from "@/lib/assets/constants";

export interface InitialAssetData {
  id: string;
  title: string;
  description: string;
  category: AssetCategory;
  tags: string[];
  engines: string[];
  resolutionOrSampleRate: string;
  sourceFileTypes: string[];
  licenseType: LicenseType;
  privateZipKey: string | null;
  fileSizeBytes: number;
  previewUrls: string[];
  audioPreviewUrls: string[];
  status: AssetStatus;
  rejectionReason: string | null;
}

interface AssetSubmissionFormProps {
  mode: "create" | "edit";
  initialAsset?: InitialAssetData;
}

function extractDisplayFilename(keyOrUrl: string): string {
  const lastSegment = keyOrUrl.split("/").pop() ?? keyOrUrl;
  const withoutQuery = lastSegment.split("?")[0] ?? lastSegment;
  const withoutUuid = withoutQuery.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
    ""
  );
  try {
    return decodeURIComponent(withoutUuid);
  } catch {
    return withoutUuid;
  }
}

async function uploadToPresignedUrl(
  kind: "zip" | "image" | "audio",
  file: File
): Promise<{ objectKey: string; publicUrl: string | null }> {
  const presignRes = await fetch("/api/uploads/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind,
      filename: file.name,
      contentType: file.type || (kind === "zip" ? "application/zip" : ""),
      sizeBytes: file.size,
    }),
  });

  const presignData = (await presignRes.json()) as {
    uploadUrl?: string;
    objectKey?: string;
    publicUrl?: string | null;
    error?: string;
  };

  if (!presignRes.ok || !presignData.uploadUrl || !presignData.objectKey) {
    throw new Error(
      presignData.error ?? "We couldn't start the file upload. Please try again."
    );
  }

  const putRes = await fetch(presignData.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type":
        file.type || (kind === "zip" ? "application/zip" : "application/octet-stream"),
    },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(
      "The file upload didn't complete. Please check your connection and try again."
    );
  }

  return {
    objectKey: presignData.objectKey,
    publicUrl: presignData.publicUrl ?? null,
  };
}

export function AssetSubmissionForm({
  mode,
  initialAsset,
}: AssetSubmissionFormProps) {
  const router = useRouter();
  const initialCategory = initialAsset?.category ?? ASSET_CATEGORIES[0];
  const initialSpec = CATEGORY_SPECS[initialCategory];

  const [title, setTitle] = useState(initialAsset?.title ?? "");
  const [description, setDescription] = useState(
    initialAsset?.description ?? ""
  );
  const [category, setCategory] = useState<AssetCategory>(initialCategory);
  const [tags, setTags] = useState<string[]>(initialAsset?.tags ?? []);
  const [tagQuery, setTagQuery] = useState("");
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);

  const [engines, setEngines] = useState<string[]>(
    initialAsset?.engines ?? ["Godot", "Unity"]
  );
  const [resolutionOrSampleRate, setResolutionOrSampleRate] = useState(
    initialAsset?.resolutionOrSampleRate || initialSpec.resolutions[0]
  );
  const [sourceFileTypes, setSourceFileTypes] = useState<string[]>(
    initialAsset?.sourceFileTypes?.length
      ? initialAsset.sourceFileTypes
      : [initialSpec.sourceFileTypes[0]]
  );
  const [licenseType, setLicenseType] = useState<LicenseType>(
    initialAsset?.licenseType ?? "CC0"
  );

  const [privateZipKey, setPrivateZipKey] = useState<string | null>(
    initialAsset?.privateZipKey ?? null
  );
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(
    initialAsset?.fileSizeBytes ?? 0
  );
  const [previewUrls, setPreviewUrls] = useState<string[]>(
    initialAsset?.previewUrls ?? []
  );
  const [audioPreviewUrls, setAudioPreviewUrls] = useState<string[]>(
    initialAsset?.audioPreviewUrls ?? []
  );

  const [uploadingKind, setUploadingKind] = useState<
    "zip" | "image" | "audio" | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activeCategorySpec = CATEGORY_SPECS[category];

  const handleCategoryChange = (nextCategory: AssetCategory) => {
    const nextSpec = CATEGORY_SPECS[nextCategory];
    setCategory(nextCategory);

    if (!nextSpec.resolutions.includes(resolutionOrSampleRate)) {
      setResolutionOrSampleRate(nextSpec.resolutions[0]);
    }

    setSourceFileTypes((prev) => {
      const compatible = prev.filter((ext) =>
        nextSpec.sourceFileTypes.includes(ext)
      );
      return compatible.length > 0 ? compatible : [nextSpec.sourceFileTypes[0]];
    });

    if (!nextSpec.supportsAudioPreview) {
      setAudioPreviewUrls([]);
    }
  };

  const filteredTagSuggestions = useMemo(() => {
    const q = tagQuery.trim().toLowerCase();
    return CULTURAL_TAGS.filter(
      (tag) =>
        !tags.includes(tag) &&
        (q === "" || tag.toLowerCase().includes(q))
    );
  }, [tagQuery, tags]);

  const canAddCustomTag = useMemo(() => {
    const trimmed = tagQuery.trim();
    if (trimmed.length < 2 || trimmed.length > 30) return false;
    if (tags.length >= 5) return false;
    const lower = trimmed.toLowerCase();
    const alreadySelected = tags.some((t) => t.toLowerCase() === lower);
    const inSuggestions = CULTURAL_TAGS.some((t) => t.toLowerCase() === lower);
    return !alreadySelected && !inSuggestions;
  }, [tagQuery, tags]);

  const addTag = (tag: string) => {
    const clean = tag.trim();
    if (!clean || tags.length >= 5) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setTagQuery("");
    setTagDropdownOpen(false);
  };

  const removeTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const toggleItem = (
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    value: string
  ) => {
    setList((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  };

  const handleZipChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKind("zip");
    setError(null);
    try {
      const uploaded = await uploadToPresignedUrl("zip", file);
      setPrivateZipKey(uploaded.objectKey);
      setFileSizeBytes(file.size);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload .zip.");
    } finally {
      setUploadingKind(null);
      e.target.value = "";
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (previewUrls.length + files.length > 5) {
      setError("Maximum 5 preview images allowed.");
      return;
    }

    setUploadingKind("image");
    setError(null);
    try {
      const nextUrls: string[] = [];
      for (const file of files) {
        const uploaded = await uploadToPresignedUrl("image", file);
        if (!uploaded.publicUrl) {
          throw new Error(
            "Image previews aren't available right now. Please try again later."
          );
        }
        nextUrls.push(uploaded.publicUrl);
      }
      setPreviewUrls((prev) => [...prev, ...nextUrls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image.");
    } finally {
      setUploadingKind(null);
      e.target.value = "";
    }
  };

  const handleAudioChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (audioPreviewUrls.length + files.length > 2) {
      setError("Maximum 2 audio preview clips allowed.");
      return;
    }

    setUploadingKind("audio");
    setError(null);
    try {
      const nextUrls: string[] = [];
      for (const file of files) {
        const uploaded = await uploadToPresignedUrl("audio", file);
        if (!uploaded.publicUrl) {
          throw new Error(
            "Audio previews aren't available right now. Please try again later."
          );
        }
        nextUrls.push(uploaded.publicUrl);
      }
      setAudioPreviewUrls((prev) => [...prev, ...nextUrls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload audio.");
    } finally {
      setUploadingKind(null);
      e.target.value = "";
    }
  };

  const saveOrSubmit = async (submitNow: boolean) => {
    setSaving(true);
    setError(null);
    setNotice(null);

    const payload = {
      title,
      description,
      category,
      tags,
      engines,
      resolutionOrSampleRate,
      sourceFileTypes,
      licenseType,
      privateZipKey,
      fileSizeBytes,
      previewUrls,
      audioPreviewUrls: activeCategorySpec.supportsAudioPreview
        ? audioPreviewUrls
        : [],
      submitNow,
    };

    try {
      if (mode === "create") {
        const res = await fetch("/api/creator/assets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          asset?: { id: string };
          error?: string;
        };
        if (!res.ok || !data.asset) {
          setError(data.error ?? "Failed to create asset pack.");
          return;
        }
        router.push("/dashboard");
        router.refresh();
      } else if (initialAsset) {
        const patchRes = await fetch(`/api/creator/assets/${initialAsset.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const patchData = (await patchRes.json()) as { error?: string };
        if (!patchRes.ok) {
          setError(patchData.error ?? "Failed to update asset pack.");
          return;
        }

        if (submitNow) {
          const submitRes = await fetch(
            `/api/creator/assets/${initialAsset.id}/submit`,
            { method: "POST" }
          );
          const submitData = (await submitRes.json()) as { error?: string };
          if (!submitRes.ok) {
            setError(submitData.error ?? "Failed to submit for review.");
            return;
          }
          router.push("/dashboard");
          router.refresh();
        } else {
          setNotice("Draft saved.");
          router.refresh();
        }
      }
    } catch {
      setError(
        "We couldn't reach the server. Please check your connection and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 rounded-2xl border-2 border-border-strong bg-elevated p-6 shadow-tactile sm:p-8">
      <div className="space-y-1">
        <p className="font-pixel text-[11px] uppercase tracking-widest text-accent dark:text-shea">
          Creator Studio
        </p>
        <h1 className="font-display text-2xl font-bold text-ink">
          {mode === "create" ? "Upload New Asset Pack" : "Edit Asset Pack"}
        </h1>
        <p className="text-sm text-ink-secondary">
          Package a single .zip archive with public previews and a clear
          license. Submissions enter moderation before appearing on the
          storefront.
        </p>
      </div>

      {initialAsset?.status === "REJECTED" && initialAsset.rejectionReason && (
        <div className="flex items-start gap-3 rounded-xl border-2 border-accent bg-accent/10 p-4 text-sm text-ink">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-accent" />
          <div className="space-y-1">
            <p className="font-bold text-accent dark:text-shea">
              Moderation Feedback (Action Needed)
            </p>
            <p className="text-ink-secondary">{initialAsset.rejectionReason}</p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border-2 border-accent bg-accent/10 px-4 py-3 text-xs font-semibold text-accent dark:text-shea"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border-2 border-calabash bg-calabash-soft px-4 py-3 text-xs font-semibold text-calabash dark:text-ink">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Title & Primary Category */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="asset-title"
            className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            Pack Title (5–80 chars)
          </label>
          <input
            id="asset-title"
            type="text"
            minLength={5}
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Lagos Danfo & Street Market 16x16 Tileset"
            className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="asset-category"
            className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            Primary Category
          </label>
          <select
            id="asset-category"
            value={category}
            onChange={(e) =>
              handleCategoryChange(e.target.value as AssetCategory)
            }
            className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-border-strong focus:outline-none"
          >
            {ASSET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <label
          htmlFor="asset-description"
          className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
        >
          Description (Markdown supported)
        </label>
        <textarea
          id="asset-description"
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Detail pack contents, sprite counts, animation frames, or audio tracklists..."
          className="w-full rounded-lg border-2 border-border-soft bg-canvas p-3.5 text-sm text-ink focus:border-border-strong focus:outline-none"
        />
      </div>

      {/* Cultural / Regional Tags Combobox + Pills */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="cultural-tag-input"
            className="text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            Cultural / Regional Tags (1–5 tags)
          </label>
          <span className="font-mono text-[11px] text-ink-muted">
            {tags.length}/5 selected
          </span>
        </div>

        <div className="relative">
          <input
            id="cultural-tag-input"
            type="text"
            value={tagQuery}
            disabled={tags.length >= 5}
            onFocus={() => setTagDropdownOpen(true)}
            onBlur={() => {
              // Delay closing so option clicks register
              setTimeout(() => setTagDropdownOpen(false), 150);
            }}
            onChange={(e) => {
              setTagQuery(e.target.value);
              setTagDropdownOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (filteredTagSuggestions.length > 0) {
                  addTag(filteredTagSuggestions[0]);
                } else if (canAddCustomTag) {
                  addTag(tagQuery);
                }
              } else if (e.key === "Escape") {
                setTagDropdownOpen(false);
              }
            }}
            placeholder={
              tags.length >= 5
                ? "Maximum of 5 tags selected"
                : "Type to search or add a cultural tag (e.g. Lagos / Urban)..."
            }
            className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          {tagDropdownOpen &&
            tags.length < 5 &&
            (filteredTagSuggestions.length > 0 || canAddCustomTag) && (
              <div className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border-2 border-border-strong bg-elevated p-1.5 shadow-tactile">
                {filteredTagSuggestions.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTag(tag);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-ink hover:bg-subtle"
                  >
                    <span>{tag}</span>
                    <Plus className="size-3.5 text-ink-muted" />
                  </button>
                ))}

                {canAddCustomTag && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTag(tagQuery);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-accent dark:text-shea hover:bg-subtle"
                  >
                    <span>Add &ldquo;{tagQuery.trim()}&rdquo;</span>
                    <Plus className="size-3.5" />
                  </button>
                )}
              </div>
            )}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-border-strong bg-accent px-3 py-1 text-xs font-bold text-accent-ink shadow-tactile-sm"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove ${tag}`}
                  className="rounded-full p-0.5 hover:bg-black/20"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Engine Compatibility */}
      <div className="space-y-2">
        <span className="block text-xs font-bold uppercase tracking-wide text-ink-secondary">
          Engine Compatibility
        </span>
        <div className="flex flex-wrap gap-2">
          {ENGINE_COMPATIBILITY.map((engine) => {
            const active = engines.includes(engine);
            return (
              <button
                key={engine}
                type="button"
                onClick={() => toggleItem(setEngines, engine)}
                className={`rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-border-strong bg-calabash text-calabash-ink"
                    : "border-border-soft bg-canvas text-ink-secondary hover:border-border-strong"
                }`}
              >
                {engine}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category-driven Tech Specs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="asset-resolution"
            className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            {activeCategorySpec.resolutionLabel}
          </label>
          <select
            id="asset-resolution"
            value={resolutionOrSampleRate}
            onChange={(e) => setResolutionOrSampleRate(e.target.value)}
            className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-border-strong focus:outline-none"
          >
            {activeCategorySpec.resolutions.map((resOpt) => (
              <option key={resOpt} value={resOpt}>
                {resOpt}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-bold uppercase tracking-wide text-ink-secondary">
            Included Source File Types ({category})
          </span>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {activeCategorySpec.sourceFileTypes.map((ext) => {
              const active = sourceFileTypes.includes(ext);
              return (
                <button
                  key={ext}
                  type="button"
                  onClick={() => toggleItem(setSourceFileTypes, ext)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? "border-border-strong bg-shea text-baobab"
                      : "border-border-soft bg-canvas text-ink-muted hover:border-border-strong"
                  }`}
                >
                  {ext}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* License Preset */}
      <div className="space-y-2">
        <span className="block text-xs font-bold uppercase tracking-wide text-ink-secondary">
          License Preset (Mandatory)
        </span>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {LICENSE_PRESETS.map((preset) => {
            const active = licenseType === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => setLicenseType(preset.value)}
                className={`rounded-xl border-2 p-4 text-left transition-all ${
                  active
                    ? "border-border-strong bg-shea-soft shadow-tactile-sm"
                    : "border-border-soft bg-canvas hover:border-border-strong"
                }`}
              >
                <p className="font-display text-sm font-bold text-ink">
                  {preset.label}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  {preset.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* File Uploads */}
      <div className="space-y-4 rounded-xl border-2 border-border-soft bg-subtle/60 p-4 sm:p-5">
        <h2 className="font-display text-base font-bold text-ink">
          Package &amp; Preview Files
        </h2>

        {/* Primary ZIP */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-secondary">
              <FileArchive className="size-4 text-accent dark:text-shea" />
              <span>Primary .zip Archive (Max 250 MB, Private Bucket)</span>
            </label>
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border-2 border-border-strong bg-elevated px-3 text-xs font-bold text-ink hover:bg-canvas">
              {uploadingKind === "zip" && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              <span>{privateZipKey ? "Replace .zip" : "Upload .zip"}</span>
              <input
                type="file"
                accept=".zip,application/zip"
                onChange={handleZipChange}
                disabled={uploadingKind !== null}
                className="sr-only"
              />
            </label>
          </div>
          {privateZipKey ? (
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-calabash dark:text-emerald-400">
              <CheckCircle2 className="size-3.5 shrink-0" />
              <span>
                {extractDisplayFilename(privateZipKey)} (
                {(fileSizeBytes / (1024 * 1024)).toFixed(2)} MB)
              </span>
            </p>
          ) : (
            <p className="text-xs text-ink-muted">No .zip uploaded yet.</p>
          )}
        </div>

        {/* Preview Images */}
        <div className="space-y-2 border-t border-border-soft pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-secondary">
              <ImagePlus className="size-4 text-accent dark:text-shea" />
              <span>Preview Images (1–5, Max 5 MB each)</span>
            </label>
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border-2 border-border-soft bg-elevated px-3 text-xs font-bold text-ink hover:border-border-strong">
              {uploadingKind === "image" && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              <span>Add Images ({previewUrls.length}/5)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                multiple
                onChange={handleImageChange}
                disabled={uploadingKind !== null || previewUrls.length >= 5}
                className="sr-only"
              />
            </label>
          </div>
          {previewUrls.length > 0 && (
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {previewUrls.map((url, idx) => (
                <li
                  key={url}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-soft bg-canvas p-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={extractDisplayFilename(url)}
                      className="size-14 shrink-0 rounded-lg border border-border-soft bg-subtle object-cover"
                    />
                    <div className="min-w-0 space-y-0.5">
                      {idx === 0 && (
                        <span className="inline-block rounded bg-shea-soft px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">
                          Cover
                        </span>
                      )}
                      <p className="inline-flex max-w-full items-center gap-1 truncate font-mono font-semibold text-calabash dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5 shrink-0" />
                        <span className="truncate">
                          {extractDisplayFilename(url)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewUrls((prev) => prev.filter((u) => u !== url))
                    }
                    className="shrink-0 p-1 text-ink-muted hover:text-accent"
                    aria-label="Remove preview image"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Audio Previews (only shown for Audio & SFX) */}
        {activeCategorySpec.supportsAudioPreview && (
          <div className="space-y-2 border-t border-border-soft pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-secondary">
                <Music className="size-4 text-accent dark:text-shea" />
                <span>Audio Previews (0–2 .mp3/.ogg, Max 10 MB each)</span>
              </label>
              <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border-2 border-border-soft bg-elevated px-3 text-xs font-bold text-ink hover:border-border-strong">
                {uploadingKind === "audio" && (
                  <Loader2 className="size-3.5 animate-spin" />
                )}
                <span>Add Audio ({audioPreviewUrls.length}/2)</span>
                <input
                  type="file"
                  accept="audio/mpeg,audio/ogg,.mp3,.ogg"
                  multiple
                  onChange={handleAudioChange}
                  disabled={
                    uploadingKind !== null || audioPreviewUrls.length >= 2
                  }
                  className="sr-only"
                />
              </label>
            </div>
            {audioPreviewUrls.length > 0 && (
              <ul className="space-y-2.5">
                {audioPreviewUrls.map((url) => (
                  <li
                    key={url}
                    className="space-y-2 rounded-xl border border-border-soft bg-canvas p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 truncate font-mono font-semibold text-calabash dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5 shrink-0" />
                        <span className="truncate">
                          {extractDisplayFilename(url)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAudioPreviewUrls((prev) =>
                            prev.filter((u) => u !== url)
                          )
                        }
                        className="shrink-0 p-1 text-ink-muted hover:text-accent"
                        aria-label="Remove audio preview"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <audio
                      controls
                      preload="metadata"
                      src={url}
                      className="h-9 w-full"
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Submit Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={saving || uploadingKind !== null}
          onClick={() => saveOrSubmit(false)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-border-strong bg-elevated px-4 text-xs font-bold text-ink shadow-tactile-sm hover:bg-canvas disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          <span>Save Draft</span>
        </button>

        <button
          type="button"
          disabled={saving || uploadingKind !== null}
          onClick={() => saveOrSubmit(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-border-strong bg-accent px-5 text-xs font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          <span>Submit for Review</span>
        </button>
      </div>
    </div>
  );
}
