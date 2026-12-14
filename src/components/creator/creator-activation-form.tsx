"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface CreatorActivationFormProps {
  initialProfile: {
    isCreator: boolean;
    creatorName: string;
    location: string;
    bio: string;
    portfolioUrl: string;
  };
}

export function CreatorActivationForm({
  initialProfile,
}: CreatorActivationFormProps) {
  const router = useRouter();
  const [creatorName, setCreatorName] = useState(initialProfile.creatorName);
  const [location, setLocation] = useState(initialProfile.location);
  const [bio, setBio] = useState(initialProfile.bio);
  const [portfolioUrl, setPortfolioUrl] = useState(initialProfile.portfolioUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/creator/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorName,
          location,
          bio,
          portfolioUrl,
        }),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Failed to activate creator profile.");
        return;
      }

      setSaved(true);
      router.refresh();
      if (!initialProfile.isCreator) {
        router.push("/dashboard");
      }
    } catch {
      setError("We couldn't reach the server. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border-2 border-border-strong bg-elevated p-6 shadow-tactile sm:p-8"
    >
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 font-pixel text-[11px] uppercase tracking-widest text-accent dark:text-shea">
          <Sparkles className="size-3.5" />
          <span>Creator Privileges</span>
        </p>
        <h1 className="font-display text-2xl font-bold text-ink">
          {initialProfile.isCreator
            ? "Edit Creator Profile"
            : "Activate Your Creator Profile"}
        </h1>
        <p className="text-sm text-ink-secondary">
          Unlock asset pack uploads under your existing KoraCrate account—no
          separate login required.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border-2 border-accent bg-accent/10 px-3.5 py-2.5 text-xs font-medium text-accent dark:text-shea"
        >
          {error}
        </div>
      )}

      {saved && (
        <div className="flex items-center gap-2 rounded-lg border-2 border-calabash bg-calabash-soft px-3.5 py-2.5 text-xs font-medium text-calabash dark:text-ink">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>Creator profile saved.</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="creator-name"
          className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
        >
          Creator Display Name (3–30 chars)
        </label>
        <input
          id="creator-name"
          type="text"
          required
          minLength={3}
          maxLength={30}
          value={creatorName}
          onChange={(e) => setCreatorName(e.target.value)}
          placeholder="e.g. EkoPixel Studio"
          className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="creator-location"
          className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
        >
          Country / City
        </label>
        <input
          id="creator-location"
          type="text"
          required
          minLength={2}
          maxLength={80}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Lagos, Nigeria"
          className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="creator-bio"
            className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            Short Bio
          </label>
          <span className="font-mono text-[11px] text-ink-muted">
            {bio.length}/280
          </span>
        </div>
        <textarea
          id="creator-bio"
          required
          rows={3}
          maxLength={280}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Pixel artist & sound designer crafting West African street tilesets and percussion loops."
          className="w-full rounded-lg border-2 border-border-soft bg-canvas p-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="creator-portfolio"
          className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
        >
          External Portfolio / Social URL{" "}
          <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <input
          id="creator-portfolio"
          type="url"
          value={portfolioUrl}
          onChange={(e) => setPortfolioUrl(e.target.value)}
          placeholder="https://itch.io/profile/yourname"
          className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-border-strong bg-accent px-5 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60 transition-all"
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        <span>
          {initialProfile.isCreator
            ? "Save Creator Profile"
            : "Activate Creator Privileges"}
        </span>
        {!loading && <ArrowRight className="size-4" />}
      </button>
    </form>
  );
}
