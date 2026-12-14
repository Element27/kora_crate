"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Code2, Compass, Palette } from "lucide-react";
import { useWaitlistContext } from "@/components/waitlist-context";
import type { WaitlistRole } from "@/lib/waitlist-store";

const ROLE_OPTIONS: {
  value: WaitlistRole;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  focusLabel: string;
  focusOptions: string[];
  emailHelp: string;
  confirmationBadge: string;
  confirmationDetail: string;
}[] = [
  {
    value: "creator",
    label: "Asset Creator",
    icon: Palette,
    focusLabel: "What you create",
    focusOptions: [
      "2D Pixel Tilesets",
      "Animated Sprites",
      "Audio & Foley SFX",
      "UI & Game HUDs",
    ],
    emailHelp: "Get notified when creator storefronts and pack uploads open.",
    confirmationBadge: "Asset Creator early access",
    confirmationDetail:
      "When early access opens, we will send your creator onboarding link so you can publish your first packs before public launch.",
  },
  {
    value: "developer",
    label: "Game Dev",
    icon: Code2,
    focusLabel: "Primary engine",
    focusOptions: [
      "Godot",
      "Unity",
      "GDevelop",
      "Construct / Web",
      "Other engine",
    ],
    emailHelp: "Get notified when community packs are ready to browse and buy.",
    confirmationBadge: "Game Developer early access",
    confirmationDetail:
      "When early access opens, we will email your invite link to browse, discover, and check out packs from community creators.",
  },
  {
    value: "curious",
    label: "Just Curious",
    icon: Compass,
    focusLabel: "What brings you here",
    focusOptions: [
      "Following the launch",
      "Supporting African indie games",
      "Exploring game art & audio",
      "Community or partnership",
    ],
    emailHelp: "We will send occasional launch updates when doors open.",
    confirmationBadge: "Launch updates list",
    confirmationDetail:
      "We will keep you posted on launch milestones so you can explore the packs community creators share when KoraCrate opens.",
  },
];

interface SubmissionState {
  position: number;
  totalCount: number;
  alreadyJoined: boolean;
  role: WaitlistRole;
  email: string;
}

export function WaitlistForm({ initialCount = null }: { initialCount?: number | null }) {
  const { role, setRole } = useWaitlistContext();
  const [email, setEmail] = useState("");
  const [focus, setFocus] = useState(ROLE_OPTIONS[0].focusOptions[0]);
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitted, setSubmitted] = useState<SubmissionState | null>(null);
  const [liveCount, setLiveCount] = useState<number | null>(initialCount);

  useEffect(() => {
    let active = true;
    fetch("/api/waitlist")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { count?: number } | null) => {
        if (active && typeof data?.count === "number") {
          setLiveCount(data.count);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const currentRoleConfig =
    ROLE_OPTIONS.find((item) => item.value === role) ?? ROLE_OPTIONS[0];
  const focusOptions = currentRoleConfig.focusOptions;
  const activeFocus = focusOptions.includes(focus) ? focus : focusOptions[0];

  const handleRoleSwitch = (nextRole: WaitlistRole) => {
    setRole(nextRole);
    const nextConfig =
      ROLE_OPTIONS.find((item) => item.value === nextRole) ?? ROLE_OPTIONS[0];
    setFocus(nextConfig.focusOptions[0]);
    if (status === "error") {
      setStatus("idle");
      setErrorMessage("");
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus("error");
      setErrorMessage("Enter a valid email address so we can send your invite.");
      return;
    }

    setStatus("submitting");
    setErrorMessage("");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, role, focus: activeFocus }),
      });

      const payload = (await response.json()) as {
        error?: string;
        position?: number;
        totalCount?: number;
        alreadyJoined?: boolean;
        role?: WaitlistRole;
      };

      if (!response.ok || typeof payload.position !== "number") {
        setStatus("error");
        setErrorMessage(
          payload.error ?? "Unable to reserve your spot. Please try again."
        );
        return;
      }

      setLiveCount(payload.totalCount ?? payload.position);
      setSubmitted({
        position: payload.position,
        totalCount: payload.totalCount ?? payload.position,
        alreadyJoined: Boolean(payload.alreadyJoined),
        role: payload.role ?? role,
        email: trimmed,
      });
      setStatus("idle");
    } catch {
      setStatus("error");
      setErrorMessage("Network error while saving your spot. Please try again.");
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setEmail("");
    setStatus("idle");
    setErrorMessage("");
  };

  const submittedRoleConfig = submitted
    ? (ROLE_OPTIONS.find((item) => item.value === submitted.role) ??
      ROLE_OPTIONS[0])
    : null;

  return (
    <div
      id="waitlist-card"
      className="rounded-xl border-2 border-border-strong bg-elevated p-6 shadow-tactile sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border-soft pb-4">
        <div>
          <p className="font-pixel text-[11px] uppercase tracking-wider text-accent dark:text-shea">
            Early Access
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-ink">
            Reserve your spot
          </h2>
        </div>
        {liveCount !== null && liveCount > 0 ? (
          <span className="rounded-md border border-border-soft bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-ink-secondary">
            {liveCount} on waitlist
          </span>
        ) : (
          <span className="rounded-md border border-border-soft bg-subtle px-2.5 py-1 font-mono text-xs font-semibold text-ink-secondary">
            Waitlist open
          </span>
        )}
      </div>

      {submitted && submittedRoleConfig ? (
        <div className="mt-6 space-y-5" role="status" aria-live="polite">
          <div className="rounded-lg border-2 border-calabash bg-calabash-soft p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0 text-calabash dark:text-shea"
                strokeWidth={2}
              />
              <div className="space-y-1">
                <p className="font-display text-base font-bold text-ink">
                  {submitted.alreadyJoined
                    ? "You are already on the list"
                    : "Your slot has been reserved"}
                </p>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Welcome in. You&apos;re officially on the early-access
                  list—keep an eye on{" "}
                  <span className="font-mono font-semibold text-ink">
                    {submitted.email}
                  </span>{" "}
                  for launch updates and creator drops.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border-soft bg-subtle p-4 text-xs text-ink-secondary leading-relaxed">
            {submittedRoleConfig.confirmationDetail}
          </div>

          <button
            type="button"
            onClick={resetForm}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border-2 border-border-soft bg-elevated px-4 text-xs font-bold text-ink hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring transition-colors duration-150"
          >
            Register another email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-xs font-bold uppercase tracking-wide text-ink-secondary">
              I am joining as
            </legend>
            <div className="flex flex-wrap gap-2">
              {ROLE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = role === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleRoleSwitch(option.value)}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border-2 px-3 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                      isSelected
                        ? "border-border-strong bg-accent text-accent-ink shadow-tactile-sm"
                        : "border-border-soft bg-subtle text-ink hover:border-border-strong"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" strokeWidth={2} />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label
              htmlFor="waitlist-email"
              className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
            >
              Email address
            </label>
            <input
              id="waitlist-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (status === "error") {
                  setStatus("idle");
                  setErrorMessage("");
                }
              }}
              aria-invalid={status === "error"}
              aria-describedby={
                status === "error" ? "waitlist-email-error" : "waitlist-email-help"
              }
              placeholder="you@studio.com"
              className="min-h-11 w-full rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {status === "error" ? (
              <p
                id="waitlist-email-error"
                role="alert"
                className="text-xs font-semibold text-accent dark:text-shea"
              >
                {errorMessage}
              </p>
            ) : (
              <p id="waitlist-email-help" className="text-xs text-ink-muted">
                {currentRoleConfig.emailHelp}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="waitlist-focus"
              className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
            >
              {currentRoleConfig.focusLabel}
            </label>
            <select
              id="waitlist-focus"
              name="focus"
              value={activeFocus}
              onChange={(event) => setFocus(event.target.value)}
              className="min-h-11 w-full rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink focus:border-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {focusOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={status === "submitting"}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border-2 border-border-strong bg-accent px-5 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring transition-all duration-150"
          >
            <span>
              {status === "submitting" ? "Reserving spot..." : "Join Waitlist"}
            </span>
            <ArrowRight className="size-4" strokeWidth={2} />
          </button>
        </form>
      )}
    </div>
  );
}
