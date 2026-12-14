import {
  ASSET_CATEGORIES,
  CATEGORY_SPECS,
  ENGINE_COMPATIBILITY,
  type AssetCategory,
  type LicenseType,
} from "./constants";

export interface AssetPayloadInput {
  title?: unknown;
  description?: unknown;
  category?: unknown;
  tags?: unknown;
  engines?: unknown;
  resolutionOrSampleRate?: unknown;
  sourceFileTypes?: unknown;
  licenseType?: unknown;
  privateZipKey?: unknown;
  fileSizeBytes?: unknown;
  previewUrls?: unknown;
  audioPreviewUrls?: unknown;
}

export interface ValidatedAssetPayload {
  title: string;
  description: string;
  category: AssetCategory;
  tags: string[];
  engines: string[];
  techSpecs: {
    resolutionOrSampleRate: string;
    sourceFileTypes: string[];
  };
  licenseType: LicenseType;
  privateZipKey: string | null;
  fileSizeBytes: number;
  previewUrls: string[];
  audioPreviewUrls: string[];
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "asset-pack"}-${suffix}`;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function validateAssetPayload(
  input: AssetPayloadInput,
  options: { requireFiles?: boolean } = {}
): { data: ValidatedAssetPayload; error: null } | { data: null; error: string } {
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const category =
    typeof input.category === "string" ? input.category.trim() : "";
  const licenseType =
    typeof input.licenseType === "string" ? input.licenseType.trim() : "";
  const resolutionOrSampleRate =
    typeof input.resolutionOrSampleRate === "string"
      ? input.resolutionOrSampleRate.trim()
      : "";

  if (title.length < 5 || title.length > 80) {
    return {
      data: null,
      error: "Title must be between 5 and 80 characters.",
    };
  }

  if (description.length < 20) {
    return {
      data: null,
      error: "Description must be at least 20 characters.",
    };
  }

  if (!ASSET_CATEGORIES.includes(category as AssetCategory)) {
    return { data: null, error: "Please select a valid primary category." };
  }

  const tags = Array.from(new Set(asStringArray(input.tags)));
  if (tags.length < 1 || tags.length > 5) {
    return {
      data: null,
      error: "Select between 1 and 5 cultural or regional tags.",
    };
  }

  const engines = Array.from(new Set(asStringArray(input.engines))).filter(
    (eng) => (ENGINE_COMPATIBILITY as readonly string[]).includes(eng)
  );
  if (engines.length < 1) {
    return {
      data: null,
      error: "Select at least one compatible game engine.",
    };
  }

  const allowedFileTypes = CATEGORY_SPECS[category as AssetCategory].sourceFileTypes;
  const sourceFileTypes = Array.from(
    new Set(asStringArray(input.sourceFileTypes))
  ).filter((ext) => allowedFileTypes.includes(ext));

  if (!resolutionOrSampleRate || sourceFileTypes.length < 1) {
    return {
      data: null,
      error:
        "Select a resolution/sample rate and at least one included file type for this category.",
    };
  }

  if (licenseType !== "CC0" && licenseType !== "COMMERCIAL_INDIE") {
    return { data: null, error: "Select a valid license preset." };
  }

  const privateZipKey =
    typeof input.privateZipKey === "string" && input.privateZipKey.trim()
      ? input.privateZipKey.trim()
      : null;

  const fileSizeBytes =
    typeof input.fileSizeBytes === "number" &&
    Number.isFinite(input.fileSizeBytes) &&
    input.fileSizeBytes > 0
      ? Math.round(input.fileSizeBytes)
      : 0;

  const previewUrls = asStringArray(input.previewUrls);
  const audioPreviewUrls = CATEGORY_SPECS[category as AssetCategory]
    .supportsAudioPreview
    ? asStringArray(input.audioPreviewUrls)
    : [];

  if (previewUrls.length > 5) {
    return { data: null, error: "Maximum 5 preview images allowed." };
  }

  if (audioPreviewUrls.length > 2) {
    return { data: null, error: "Maximum 2 audio preview clips allowed." };
  }

  if (options.requireFiles) {
    if (!privateZipKey || fileSizeBytes <= 0) {
      return {
        data: null,
        error: "A primary .zip asset archive is required before submitting.",
      };
    }
    if (previewUrls.length < 1) {
      return {
        data: null,
        error: "At least 1 cover preview image is required before submitting.",
      };
    }
  }

  return {
    data: {
      title,
      description,
      category: category as AssetCategory,
      tags,
      engines,
      techSpecs: {
        resolutionOrSampleRate,
        sourceFileTypes,
      },
      licenseType,
      privateZipKey,
      fileSizeBytes,
      previewUrls,
      audioPreviewUrls,
    },
    error: null,
  };
}
