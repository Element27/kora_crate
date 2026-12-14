import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CreatorActivationForm } from "@/components/creator/creator-activation-form";

async function CreatorSettingsContent() {
  const user = await requireUser("/settings/creator");
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("users")
    .select("is_creator, creator_name, location, bio, portfolio_url")
    .eq("auth_provider_id", user.id)
    .maybeSingle();

  return (
    <CreatorActivationForm
      initialProfile={{
        isCreator: Boolean(profile?.is_creator),
        creatorName: profile?.creator_name ?? "",
        location: profile?.location ?? "",
        bio: profile?.bio ?? "",
        portfolioUrl: profile?.portfolio_url ?? "",
      }}
    />
  );
}

export default function CreatorSettingsPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b-2 border-border-soft bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-bold text-ink-secondary hover:text-accent dark:hover:text-shea"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-muted">
              Loading creator settings...
            </div>
          }
        >
          <CreatorSettingsContent />
        </Suspense>
      </main>
    </div>
  );
}
