"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { WAITLIST_FAQS } from "@/data/waitlist-preview";

export function WaitlistFaq() {
  const [openId, setOpenId] = useState<string | null>(
    WAITLIST_FAQS[0]?.id ?? null
  );

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="space-y-2">
        <p className="font-pixel text-[11px] uppercase tracking-wider text-accent dark:text-shea">
          Questions
        </p>
        <h2
          id="faq-heading"
          className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
        >
          How the waitlist works
        </h2>
      </div>

      <div className="mt-8 border-t-2 border-border-soft">
        {WAITLIST_FAQS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `faq-panel-${item.id}`;
          const buttonId = `faq-button-${item.id}`;

          return (
            <div key={item.id} className="border-b-2 border-border-soft">
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left font-display text-base font-bold text-ink hover:text-accent dark:hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:text-lg"
                >
                  <span>{item.question}</span>
                  {isOpen ? (
                    <Minus
                      className="size-5 shrink-0 text-accent dark:text-shea"
                      strokeWidth={2}
                    />
                  ) : (
                    <Plus
                      className="size-5 shrink-0 text-ink-muted"
                      strokeWidth={2}
                    />
                  )}
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="pb-5 pr-8 text-sm text-ink-secondary leading-relaxed sm:text-base"
              >
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
