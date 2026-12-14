export const ASSET_CATEGORIES = [
  "2D Tilesets",
  "Sprites & Characters",
  "Audio & SFX",
  "UI & Environments",
  "Parallax & Backgrounds",
] as const;

export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

export const CULTURAL_TAGS = [
  "Lagos / Urban",
  "Folklore & Myth",
  "Afro-Percussion",
  "Savanna & Nature",
  "Street Food & Buka",
  "Traditional Attire",
  "Afrofuturism",
  "Market & Danfo",
  "Ancient Kingdoms",
  "Coastal & Mangrove",
] as const;

export const ENGINE_COMPATIBILITY = [
  "Godot",
  "Unity",
  "GDevelop",
  "Construct",
  "All Engines",
] as const;

export const CATEGORY_SPECS: Record<
  AssetCategory,
  {
    resolutions: readonly string[];
    sourceFileTypes: readonly string[];
    supportsAudioPreview: boolean;
    resolutionLabel: string;
  }
> = {
  "2D Tilesets": {
    resolutionLabel: "Tile Resolution",
    resolutions: [
      "16x16 px",
      "32x32 px",
      "48x48 px",
      "64x64 px",
      "Mixed / Custom",
    ],
    sourceFileTypes: [".png", ".aseprite", ".tmx", ".json"],
    supportsAudioPreview: false,
  },
  "Sprites & Characters": {
    resolutionLabel: "Sprite Resolution",
    resolutions: [
      "16x16 px",
      "32x32 px",
      "48x48 px",
      "64x64 px",
      "128x128 px",
      "Mixed / Custom",
    ],
    sourceFileTypes: [".png", ".aseprite", ".json"],
    supportsAudioPreview: false,
  },
  "Audio & SFX": {
    resolutionLabel: "Sample Rate / Format",
    resolutions: [
      "44.1 kHz / 16-bit WAV",
      "48 kHz / 24-bit WAV",
      "96 kHz / 24-bit WAV",
      "320 kbps MP3 / OGG",
    ],
    sourceFileTypes: [".wav", ".ogg", ".mp3"],
    supportsAudioPreview: true,
  },
  "UI & Environments": {
    resolutionLabel: "UI / Canvas Scale",
    resolutions: [
      "9-Slice / Vector (SVG)",
      "1920x1080 (Full HD)",
      "1280x720 (HD)",
      "320x180 (Pixel Art)",
      "Mixed / Custom",
    ],
    sourceFileTypes: [".png", ".svg", ".aseprite", ".json"],
    supportsAudioPreview: false,
  },
  "Parallax & Backgrounds": {
    resolutionLabel: "Background Resolution",
    resolutions: [
      "1920x1080 (Full HD)",
      "1280x720 (HD)",
      "320x180 (Pixel Art)",
      "480x270 (Pixel Art)",
      "Mixed / Custom",
    ],
    sourceFileTypes: [".png", ".aseprite", ".svg"],
    supportsAudioPreview: false,
  },
};

export const LICENSE_PRESETS = [
  {
    value: "CC0",
    label: "CC0 Public Domain",
    summary:
      "Unrestricted personal and commercial use; no attribution required.",
  },
  {
    value: "COMMERCIAL_INDIE",
    label: "Free Commercial Indie",
    summary:
      "Free for personal and commercial games; attribution appreciated; redistribution or resale of raw asset files prohibited.",
  },
] as const;

export type LicenseType = (typeof LICENSE_PRESETS)[number]["value"];

export type AssetStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "ARCHIVED"
  | "SUSPENDED";
