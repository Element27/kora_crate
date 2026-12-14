export type FormatIconKey = "tilesets" | "sprites" | "audio" | "ui";

export interface SupportedFormatSpec {
  id: string;
  icon: FormatIconKey;
  title: string;
  specLabel: string;
  details: string;
}

export interface WaitlistFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const SUPPORTED_FORMATS: SupportedFormatSpec[] = [
  {
    id: "tilesets-environments",
    icon: "tilesets",
    title: "2D Tilesets & Environments",
    specLabel: "16x16 / 32x32 PX",
    details: ".png, .aseprite, Tiled maps (Godot, Unity, GDevelop)",
  },
  {
    id: "animated-sprites",
    icon: "sprites",
    title: "Animated Characters & Sprites",
    specLabel: "8-dir / Frame loops",
    details: "Sprite sheets + JSON/Aseprite data",
  },
  {
    id: "indigenous-audio",
    icon: "audio",
    title: "Indigenous Audio & Foley",
    specLabel: "48kHz .wav / .ogg",
    details: "Loops, percussion, ambient street & nature SFX",
  },
  {
    id: "ui-parallax",
    icon: "ui",
    title: "UI Kits & Parallax Skies",
    specLabel: "9-slice SVG/PNG",
    details: "Seamless backgrounds & retro HUDs",
  },
];

export const WAITLIST_FAQS: WaitlistFaqItem[] = [
  {
    id: "how-it-works",
    question: "How does KoraCrate work for creators and developers?",
    answer:
      "KoraCrate is a community marketplace. Independent artists, pixel designers, and sound makers upload their own asset packs, and game developers browse, check out, and download ready-to-use files for their projects.",
  },
  {
    id: "who-creates",
    question: "Who creates the packs on the platform?",
    answer:
      "Users who sign up do. Whether you build 2D tilesets, animated folklore characters, UI kits, or percussion SFX, you can set up a creator page and publish packs directly to the catalog.",
  },
  {
    id: "waitlist-access",
    question: "What happens after I join the waitlist?",
    answer:
      "You get an early invite before public launch. Creators receive onboarding access to upload and organize their first packs, and developers get early entry to explore and purchase from the opening catalog.",
  },
  {
    id: "formats-licenses",
    question: "Which file formats and licenses are supported?",
    answer:
      "Creators can publish PNG sprite sheets, Aseprite and SVG source files, and 48kHz WAV audio compatible with Godot, Unity, GDevelop, and Construct, under either CC0 Public Domain or a clear Commercial Indie license.",
  },
];
