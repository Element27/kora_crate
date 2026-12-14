"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Compass, Library, Moon, Plus, Sun, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function subscribeToTheme(onStoreChange: () => void) {
  if (typeof document === "undefined") return () => {};
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function getIsDarkSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function getIsDarkServerSnapshot(): boolean {
  return false;
}

export function SiteHeader({ waitlistMode = false }: { waitlistMode?: boolean }) {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    getIsDarkSnapshot,
    getIsDarkServerSnapshot
  );

  useEffect(() => {
    if (waitlistMode) return;

    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!error) {
          setUserEmail(data.user?.email ?? null);
        }
      })
      .catch(() => undefined);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, [waitlistMode]);

  const toggleTheme = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("koracrate-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b-2 border-indigo-border bg-indigo-adire text-cream-harmattan">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea"
        >
          <span className="flex size-10 items-center justify-center rounded-lg border-2 border-shea bg-accent shadow-[2px_2px_0px_#F4A922]">
            <span className="font-pixel text-base font-bold text-accent-ink">
              K
            </span>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-cream-harmattan sm:text-xl">
              KoraCrate
            </span>
            <span className="hidden font-pixel text-[10px] uppercase tracking-widest text-shea sm:block">
              African Game Assets
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-sm font-medium text-cream-harmattan/85 md:flex"
        >
          {waitlistMode ? (
            <>
              <a
                href="#formats"
                className="inline-flex items-center gap-1.5 rounded py-2 hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
              >
                <span>Formats</span>
              </a>
              <a
                href="#creators"
                className="inline-flex items-center gap-1.5 rounded py-2 hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
              >
                <span>For Creators</span>
              </a>
              <a
                href="#faq"
                className="inline-flex items-center gap-1.5 rounded py-2 hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
              >
                <span>FAQ</span>
              </a>
            </>
          ) : (
            <>
              <Link
                href="/#catalog"
                className="inline-flex items-center gap-1.5 rounded py-2 hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
              >
                <Compass className="size-4" />
                <span>Explore Catalog</span>
              </Link>
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 rounded py-2 hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
              >
                <Library className="size-4" />
                <span>My Library</span>
              </Link>
              <Link
                href="/creator/upload"
                className="inline-flex items-center gap-1.5 rounded py-2 hover:text-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
              >
                <Plus className="size-4" />
                <span>Publish Assets</span>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to hybrid light theme" : "Switch to dark theme"}
            className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg border-2 border-indigo-border bg-indigo-surface px-3 text-xs font-semibold text-cream-harmattan hover:border-shea focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-colors"
          >
            {isDark ? (
              <Sun className="size-4 text-shea" strokeWidth={2} />
            ) : (
              <Moon className="size-4 text-shea" strokeWidth={2} />
            )}
            <span className="hidden sm:inline" suppressHydrationWarning>
              {isDark ? "Light" : "Dark"}
            </span>
          </button>

          {waitlistMode ? (
            <a
              href="#waitlist-card"
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-shea bg-accent px-3.5 text-xs font-bold text-accent-ink shadow-[2px_2px_0px_#F4A922] hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-all"
            >
              <span>Join Waitlist</span>
            </a>
          ) : (
            <Link
              href={userEmail ? "/dashboard" : "/login"}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border-2 border-shea bg-accent px-3.5 text-xs font-bold text-accent-ink shadow-[2px_2px_0px_#F4A922] hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shea transition-all"
            >
              <User className="size-3.5" strokeWidth={2} />
              <span>{userEmail ? "Dashboard" : "Sign In"}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
