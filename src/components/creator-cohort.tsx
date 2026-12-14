"use client";

import { ArrowRight, ShieldCheck, Wallet } from "lucide-react";
import { useWaitlistContext } from "@/components/waitlist-context";

export function CreatorCohortSection() {
  const { jumpToWaitlist } = useWaitlistContext();

  return (
    <section
      id="creators"
      aria-labelledby="creators-heading"
      className="bg-shea-soft py-16 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-5xl rounded-xl border-2 border-border-strong bg-elevated p-6 shadow-tactile sm:p-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <div className="space-y-4 md:col-span-8">
            <span className="inline-block rounded border border-border-strong bg-accent px-2.5 py-1 font-pixel text-[11px] font-bold text-accent-ink">
              FOR AFRICAN ARTISTS & SOUND CREATORS
            </span>
            <h2
              id="creators-heading"
              className="font-display text-2xl font-bold text-ink sm:text-3xl"
            >
              Build the face and voice of the African story.
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed sm:text-base">
              Join a homegrown collective giving African game developers the authentic art, characters, and soundscapes our stories deserve. Publish under CC0 or Commercial Indie licensing, and get paid.
            </p>
            <div className="flex flex-wrap gap-5 pt-1 font-mono text-xs text-ink">
              <span className="flex items-center gap-1.5">
                <Wallet
                  className="size-4 shrink-0 text-accent dark:text-shea"
                  strokeWidth={2}
                />
                You set your price
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck
                  className="size-4 shrink-0 text-calabash dark:text-shea"
                  strokeWidth={2}
                />
                Signed download links
              </span>
            </div>
          </div>

          <div className="flex md:col-span-4 md:justify-end">
            <button
              type="button"
              onClick={() => jumpToWaitlist("creator")}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border-2 border-border-strong bg-accent px-6 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring transition-all duration-150 md:w-auto"
            >
              <span>Join Waitlist</span>
              <ArrowRight className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
