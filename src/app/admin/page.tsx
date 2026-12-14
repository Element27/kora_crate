import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  ModerationQueue,
  type AdminQueueAsset,
} from "@/components/admin/moderation-queue";

async function AdminQueueContent() {
  const admin = await requireAdmin();
  const supabase = await createClient();

  const [pendingRes, publishedRes, usersRes, logsRes] = await Promise.all([
    supabase
      .from("assets")
      .select(
        "id, slug, title, category, license_type, current_version, file_size_bytes, is_featured, created_at, published_at, creator:users!assets_creator_id_fkey(creator_name, email, location)"
      )
      .eq("status", "PENDING_REVIEW")
      .order("created_at", { ascending: true }), // FIFO oldest-first
    supabase
      .from("assets")
      .select(
        "id, slug, title, category, license_type, current_version, file_size_bytes, is_featured, created_at, published_at, creator:users!assets_creator_id_fkey(creator_name, email, location)"
      )
      .eq("status", "PUBLISHED")
      .order("published_at", { ascending: false })
      .limit(50),
    supabase
      .from("users")
      .select("id, email, role, is_creator, creator_name, is_suspended")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("moderation_logs")
      .select("id, asset_id, action, notes, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const normalizeAssets = (rows: unknown[] | null): AdminQueueAsset[] =>
    (rows ?? []).map((row) => {
      const r = row as AdminQueueAsset & {
        creator: AdminQueueAsset["creator"] | AdminQueueAsset["creator"][];
      };
      return {
        ...r,
        creator: Array.isArray(r.creator) ? (r.creator[0] ?? null) : r.creator,
      };
    });

  return (
    <ModerationQueue
      pendingAssets={normalizeAssets(pendingRes.data)}
      publishedAssets={normalizeAssets(publishedRes.data)}
      users={usersRes.data ?? []}
      logs={logsRes.data ?? []}
      currentAdminDbId={admin.dbUserId}
    />
  );
}

export default function AdminPage() {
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

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-muted">
              Loading moderation queue...
            </div>
          }
        >
          <AdminQueueContent />
        </Suspense>
      </main>
    </div>
  );
}
