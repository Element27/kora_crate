import type { ComponentType } from "react";
import { Gamepad2, Layers, LayoutGrid, Music } from "lucide-react";
import {
  SUPPORTED_FORMATS,
  type FormatIconKey,
} from "@/data/waitlist-preview";

const FORMAT_ICONS: Record<
  FormatIconKey,
  ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  tilesets: Layers,
  sprites: Gamepad2,
  audio: Music,
  ui: LayoutGrid,
};

export function AssetShowcaseGrid() {
  return (
    <section
      id="formats"
      aria-labelledby="formats-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="font-pixel text-[11px] uppercase tracking-wider text-accent dark:text-shea">
            Supported Formats
          </p>
          <h2
            id="formats-heading"
            className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          >
            Built for the files your engine expects
          </h2>
        </div>

        <p className="font-mono text-xs text-ink-muted">
          CC0 Public Domain or Commercial Indie licensing
        </p>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SUPPORTED_FORMATS.map((format) => {
          const Icon = FORMAT_ICONS[format.icon];

          return (
            <article
              key={format.id}
              className="flex flex-col justify-between gap-4 rounded-xl border-2 border-border-strong bg-elevated p-5 shadow-tactile-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-border-soft bg-subtle text-accent dark:text-shea">
                  <Icon className="size-5" strokeWidth={2} />
                </span>
                <span className="rounded border border-border-soft bg-subtle px-2 py-1 font-mono text-[11px] font-semibold text-ink-secondary">
                  {format.specLabel}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display text-base font-bold leading-snug text-ink">
                  {format.title}
                </h3>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  {format.details}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
