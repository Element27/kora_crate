"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { humanizeAuthError } from "@/lib/errors/humanize";

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "/dashboard";
  const nextPath =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? "Authentication callback failed. Please try again."
      : searchParams.get("error") === "account_suspended"
        ? "Your account has been suspended. Contact support for assistance."
        : null
  );
  const [notice, setNotice] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(humanizeAuthError(signInError.message));
          return;
        }
        router.push(nextPath);
        router.refresh();
      } else {
        const origin = window.location.origin;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (signUpError) {
          setError(humanizeAuthError(signUpError.message));
          return;
        }
        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setNotice(
            "Account created. Check your email to confirm your address before signing in."
          );
        }
      }
    } catch {
      setError("Unexpected authentication error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "github") => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (oauthError) {
        setError(humanizeAuthError(oauthError.message));
        setLoading(false);
      }
    } catch {
      setError("We couldn't start sign-in right now. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border-2 border-border-strong bg-elevated p-6 shadow-tactile sm:p-8">
      <div className="mb-6 space-y-2">
        <p className="font-pixel text-[11px] uppercase tracking-widest text-accent dark:text-shea">
          KoraCrate Account
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          {mode === "signin" ? "Sign in to KoraCrate" : "Create your account"}
        </h1>
        <p className="text-sm text-ink-secondary">
          {mode === "signin"
            ? "Access your developer library and creator studio."
            : "Start as a Developer and activate Creator publishing anytime."}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg border-2 border-border-soft bg-subtle p-1">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
            setNotice(null);
          }}
          className={`min-h-10 rounded-md text-xs font-bold transition-colors ${
            mode === "signin"
              ? "bg-elevated text-ink shadow-tactile-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
            setNotice(null);
          }}
          className={`min-h-10 rounded-md text-xs font-bold transition-colors ${
            mode === "signup"
              ? "bg-elevated text-ink shadow-tactile-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Create Account
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border-2 border-accent bg-accent/10 px-3.5 py-2.5 text-xs font-medium text-accent dark:text-shea"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="mb-4 rounded-lg border-2 border-calabash bg-calabash-soft px-3.5 py-2.5 text-xs font-medium text-calabash dark:text-ink">
          {notice}
        </div>
      )}

      <form onSubmit={handleEmailAuth} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="auth-email"
            className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@studio.dev"
            className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="auth-password"
            className="block text-xs font-bold uppercase tracking-wide text-ink-secondary"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={6}
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full min-h-11 rounded-lg border-2 border-border-soft bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-border-strong focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-border-strong bg-accent px-4 text-sm font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover disabled:opacity-60 transition-all"
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Mail className="size-4" />
          )}
          <span>{mode === "signin" ? "Sign In" : "Create Account"}</span>
          {!loading && <ArrowRight className="size-4" />}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border-soft" />
        <span className="font-mono text-[11px] uppercase text-ink-muted">
          Or continue with
        </span>
        <div className="h-px flex-1 bg-border-soft" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => handleOAuth("google")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-bold text-ink hover:border-border-strong disabled:opacity-60 transition-colors"
        >
          <span>Google</span>
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => handleOAuth("github")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-bold text-ink hover:border-border-strong disabled:opacity-60 transition-colors"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 fill-current"
          >
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
          <span>GitHub</span>
        </button>
      </div>
    </div>
  );
}
