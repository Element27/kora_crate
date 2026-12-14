import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, ShieldCheck, UserCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/auth/sign-out-button";

async function DashboardContent() {
  const user = await requireUser("/dashboard");
  const supabase = await createClient();

  const { data: myAssets } =
    user.isCreator && user.dbUserId
      ? await supabase
          .from("assets")
          .select(
            "id, title, category, current_version, status, rejection_reason, claim_count"
          )
          .eq("creator_id", user.dbUserId)
          .order("updated_at", { ascending: false })
      : { data: [] };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-border-strong bg-elevated p-6 shadow-tactile">
        <div className="space-y-1">
          <p className="font-pixel text-[11px] uppercase tracking-widest text-accent dark:text-shea">
            Authenticated Session ({user.provider})
          </p>
          <h1 className="font-display text-2xl font-bold text-ink">
            {user.email}
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1 rounded-md border border-border-soft bg-subtle px-2.5 py-1 font-mono font-semibold text-ink">
              <ShieldCheck className="size-3.5 text-calabash dark:text-shea" />
              Role: {user.role}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-border-soft bg-subtle px-2.5 py-1 font-mono font-semibold text-ink">
              <UserCheck className="size-3.5 text-accent dark:text-shea" />
              Creator:{" "}
              {user.isCreator
                ? user.creatorName || "Active"
                : "Not Activated"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-border-strong bg-shea px-4 text-xs font-bold text-baobab shadow-tactile-sm hover:opacity-90 transition-opacity"
            >
              Admin Queue
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border-2 border-border-soft bg-elevated p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            Developer Library
          </h2>
          <p className="text-sm text-ink-secondary">
            Access your claimed asset packs, preserved license terms, and
            15-minute signed downloads.
          </p>
          <div className="pt-1">
            <Link
              href="/library"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-border-soft bg-canvas px-4 text-xs font-bold text-ink hover:border-border-strong transition-colors"
            >
              Open My Library
            </Link>
          </div>
        </div>

        <div className="rounded-xl border-2 border-border-soft bg-elevated p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            Creator Studio
          </h2>
          <p className="text-sm text-ink-secondary">
            {user.isCreator
              ? "Your creator profile is active. Upload new .zip asset packs or update existing releases."
              : "Activate your Creator profile in under 60 seconds to upload 2D sprites, tilesets, and audio."}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {user.isCreator && (
              <Link
                href="/creator/upload"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border-2 border-border-strong bg-accent px-4 text-xs font-bold text-accent-ink shadow-tactile-sm hover:bg-accent-hover transition-colors"
              >
                <Plus className="size-3.5" />
                <span>Upload Asset Pack</span>
              </Link>
            )}
            <Link
              href="/settings/creator"
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg border-2 px-4 text-xs font-bold transition-colors ${
                user.isCreator
                  ? "border-border-soft bg-canvas text-ink hover:border-border-strong"
                  : "border-border-strong bg-accent text-accent-ink shadow-tactile-sm hover:bg-accent-hover"
              }`}
            >
              {user.isCreator
                ? "Edit Creator Profile"
                : "Activate Creator Profile"}
            </Link>
          </div>
        </div>
      </div>

      {user.isCreator && (
        <section className="rounded-2xl border-2 border-border-soft bg-elevated p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">
              Your Submitted Asset Packs
            </h2>
            <span className="font-mono text-xs text-ink-muted">
              {(myAssets ?? []).length} total
            </span>
          </div>

          {!myAssets || myAssets.length === 0 ? (
            <p className="text-sm text-ink-secondary">
              You haven&apos;t uploaded any packs yet. Click &ldquo;Upload Asset
              Pack&rdquo; above to create your first submission.
            </p>
          ) : (
            <div className="divide-y divide-border-soft">
              {myAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-ink">
                        {asset.title}
                      </span>
                      <span className="rounded border border-border-soft bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                        {asset.status}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {asset.current_version}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {asset.category} • {asset.claim_count} claims
                    </p>
                    {asset.status === "REJECTED" && asset.rejection_reason && (
                      <p className="text-xs font-medium text-accent dark:text-shea">
                        Feedback: {asset.rejection_reason}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/creator/assets/${asset.id}/edit`}
                    className="inline-flex min-h-9 items-center rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-bold text-ink hover:border-border-strong"
                  >
                    {asset.status === "PUBLISHED" ? "Publish Update" : "Manage"}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b-2 border-border-soft bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-ink-secondary hover:text-accent dark:hover:text-shea"
          >
            <ArrowLeft className="size-4" />
            <span>Back to KoraCrate</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-muted">
              Loading your dashboard...
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}
