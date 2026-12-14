"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Download,
  Loader2,
  Star,
  XCircle,
} from "lucide-react";

export interface AdminQueueAsset {
  id: string;
  slug: string;
  title: string;
  category: string;
  license_type: string;
  current_version: string;
  file_size_bytes: number;
  is_featured: boolean;
  created_at: string;
  published_at: string | null;
  creator: {
    creator_name: string | null;
    email: string;
    location: string | null;
  } | null;
}

export interface AdminUserRow {
  id: string;
  email: string;
  role: string;
  is_creator: boolean;
  creator_name: string | null;
  is_suspended: boolean;
}

export interface ModerationLogRow {
  id: string;
  asset_id: string;
  action: string;
  notes: string | null;
  created_at: string;
}

interface ModerationQueueProps {
  pendingAssets: AdminQueueAsset[];
  publishedAssets: AdminQueueAsset[];
  users: AdminUserRow[];
  logs: ModerationLogRow[];
  currentAdminDbId: string | null;
}

export function ModerationQueue({
  pendingAssets,
  publishedAssets,
  users,
  logs,
  currentAdminDbId,
}: ModerationQueueProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"queue" | "published" | "users" | "logs">(
    "queue"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [suspendingAssetId, setSuspendingAssetId] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleInspect = async (assetId: string) => {
    setBusyId(assetId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/assets/${assetId}/inspect`);
      const data = (await res.json()) as {
        downloadUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.downloadUrl) {
        setFeedback({
          type: "error",
          message:
            data.error ?? "We couldn't open the .zip preview right now.",
        });
        return;
      }
      window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
      setFeedback({
        type: "success",
        message: "Temporary inspection download started.",
      });
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (assetId: string) => {
    setBusyId(assetId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/assets/${assetId}/approve`, {
        method: "POST",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error ?? "We couldn't approve this pack right now.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: "Pack approved and published to the storefront.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (assetId: string) => {
    setBusyId(assetId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/assets/${assetId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rejectionReason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error ?? "We couldn't decline this pack right now.",
        });
        return;
      }
      setRejectingId(null);
      setRejectionReason("");
      setFeedback({
        type: "success",
        message: "Pack declined and feedback sent to the creator.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (assetId: string) => {
    setBusyId(assetId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/assets/${assetId}/feature`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        isFeatured?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message:
            data.error ?? "We couldn't update the Staff Pick status right now.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: data.isFeatured
          ? "Marked as a Staff Pick on the storefront."
          : "Removed from Staff Picks.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspendAsset = async (assetId: string, title: string) => {
    if (
      !window.confirm(
        `Suspend "${title}"? Its .zip file will be permanently deleted and all downloads will be blocked immediately.`
      )
    ) {
      return;
    }

    setBusyId(assetId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/assets/${assetId}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: suspendReason }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message:
            data.error ?? "We couldn't suspend this pack right now.",
        });
        return;
      }
      setSuspendingAssetId(null);
      setSuspendReason("");
      setFeedback({
        type: "success",
        message: "Pack suspended, .zip purged, and downloads revoked.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSuspendUser = async (
    userId: string,
    currentlySuspended: boolean,
    email: string
  ) => {
    if (
      !currentlySuspended &&
      !window.confirm(
        `Suspend ${email}? They will be blocked from signing in or uploading packs.`
      )
    ) {
      return;
    }

    setBusyId(userId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/suspend`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        isSuspended?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message:
            data.error ?? "We couldn't update this user's status right now.",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: data.isSuspended
          ? `Suspended ${email}.`
          : `Restored access for ${email}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message:
          "We couldn't reach the server. Please check your connection and try again.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-pixel text-[11px] uppercase tracking-widest text-accent dark:text-shea">
            Super Admin Console
          </p>
          <h1 className="font-display text-2xl font-bold text-ink">
            Moderation &amp; Curation Queue
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["queue", `Pending Queue (${pendingAssets.length})`],
              ["published", `Published (${publishedAssets.length})`],
              ["users", `Users (${users.length})`],
              ["logs", `Audit Logs (${logs.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-10 rounded-lg border-2 px-3.5 text-xs font-bold transition-colors ${
                tab === key
                  ? "border-border-strong bg-accent text-accent-ink shadow-tactile-sm"
                  : "border-border-soft bg-elevated text-ink-secondary hover:border-border-strong"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded-lg border-2 px-4 py-3 text-xs font-semibold ${
            feedback.type === "error"
              ? "border-accent bg-accent/10 text-accent dark:text-shea"
              : "border-calabash bg-calabash-soft text-calabash dark:text-ink"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {tab === "queue" && (
        <section className="space-y-4">
          {pendingAssets.length === 0 ? (
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-secondary">
              No asset packs are currently waiting in `PENDING_REVIEW`.
            </div>
          ) : (
            pendingAssets.map((asset) => (
              <div
                key={asset.id}
                className="rounded-2xl border-2 border-border-strong bg-elevated p-5 shadow-tactile-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-ink">
                        {asset.title}
                      </h2>
                      <span className="rounded border border-border-soft bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                        {asset.category}
                      </span>
                      <span className="rounded border border-border-soft bg-shea-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                        {asset.license_type}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Creator:{" "}
                      <span className="font-semibold text-ink">
                        {asset.creator?.creator_name ?? asset.creator?.email ?? "Unknown"}
                      </span>{" "}
                      {asset.creator?.location ? `(${asset.creator.location})` : ""} •{" "}
                      {(asset.file_size_bytes / (1024 * 1024)).toFixed(2)} MB •
                      Submitted {new Date(asset.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === asset.id}
                      onClick={() => handleInspect(asset.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-border-soft bg-canvas px-3 text-xs font-bold text-ink hover:border-border-strong disabled:opacity-60"
                    >
                      {busyId === asset.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Download className="size-3.5" />
                      )}
                      <span>Inspect .zip</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === asset.id}
                      onClick={() => handleApprove(asset.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-border-strong bg-calabash px-3 text-xs font-bold text-calabash-ink hover:opacity-90 disabled:opacity-60"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>Approve</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === asset.id}
                      onClick={() => {
                        setRejectingId(
                          rejectingId === asset.id ? null : asset.id
                        );
                        setRejectionReason("");
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-border-strong bg-accent px-3 text-xs font-bold text-accent-ink hover:bg-accent-hover disabled:opacity-60"
                    >
                      <XCircle className="size-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>

                {rejectingId === asset.id && (
                  <div className="space-y-2 rounded-xl border-2 border-border-soft bg-canvas p-4">
                    <label className="block text-xs font-bold uppercase tracking-wide text-ink-secondary">
                      Rejection Reason (sent to creator)
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain what needs to be fixed (e.g., broken .zip structure, missing cover preview, licensing mismatch)..."
                      className="w-full rounded-lg border-2 border-border-soft bg-elevated p-2.5 text-sm text-ink focus:border-border-strong focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="rounded-lg border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-secondary"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyId === asset.id}
                        onClick={() => handleReject(asset.id)}
                        className="rounded-lg border-2 border-border-strong bg-accent px-3 py-1.5 text-xs font-bold text-accent-ink"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {tab === "published" && (
        <section className="rounded-2xl border-2 border-border-soft bg-elevated divide-y divide-border-soft">
          {publishedAssets.length === 0 ? (
            <p className="p-6 text-sm text-ink-secondary">
              No published assets yet.
            </p>
          ) : (
            publishedAssets.map((asset) => (
              <div key={asset.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold text-ink">
                      {asset.title}{" "}
                      <span className="font-mono text-xs font-normal text-ink-muted">
                        ({asset.current_version})
                      </span>
                    </p>
                    <p className="text-xs text-ink-muted">
                      {asset.category} •{" "}
                      {asset.creator?.creator_name ?? asset.creator?.email}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === asset.id}
                      onClick={() => handleToggleFeatured(asset.id)}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 px-3 text-xs font-bold transition-colors ${
                        asset.is_featured
                          ? "border-border-strong bg-shea text-baobab"
                          : "border-border-soft bg-canvas text-ink-secondary hover:border-border-strong"
                      }`}
                    >
                      <Star className="size-3.5" />
                      <span>
                        {asset.is_featured
                          ? "Staff Pick (Active)"
                          : "Mark Staff Pick"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === asset.id}
                      onClick={() => {
                        setSuspendingAssetId(
                          suspendingAssetId === asset.id ? null : asset.id
                        );
                        setSuspendReason("");
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 border-border-strong bg-accent px-3 text-xs font-bold text-accent-ink hover:bg-accent-hover disabled:opacity-60"
                    >
                      <Ban className="size-3.5" />
                      <span>Takedown</span>
                    </button>
                  </div>
                </div>

                {suspendingAssetId === asset.id && (
                  <div className="space-y-2 rounded-xl border-2 border-border-soft bg-canvas p-4">
                    <label className="block text-xs font-bold uppercase tracking-wide text-ink-secondary">
                      Policy / Copyright Takedown Reason
                    </label>
                    <textarea
                      rows={2}
                      value={suspendReason}
                      onChange={(e) => setSuspendReason(e.target.value)}
                      placeholder="Describe the copyright or policy violation..."
                      className="w-full rounded-lg border-2 border-border-soft bg-elevated p-2.5 text-sm text-ink focus:border-border-strong focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSuspendingAssetId(null)}
                        className="rounded-lg border border-border-soft px-3 py-1.5 text-xs font-semibold text-ink-secondary"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyId === asset.id}
                        onClick={() =>
                          handleSuspendAsset(asset.id, asset.title)
                        }
                        className="rounded-lg border-2 border-border-strong bg-accent px-3 py-1.5 text-xs font-bold text-accent-ink"
                      >
                        Confirm Takedown
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {tab === "users" && (
        <section className="rounded-2xl border-2 border-border-soft bg-elevated divide-y divide-border-soft">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <p className="font-mono text-xs font-bold text-ink">
                  {u.email}{" "}
                  {u.creator_name ? `• ${u.creator_name}` : ""}
                </p>
                <p className="text-xs text-ink-muted">
                  Role: {u.role} • Creator: {u.is_creator ? "Yes" : "No"} •{" "}
                  {u.is_suspended ? "SUSPENDED" : "Active"}
                </p>
              </div>

              {u.id !== currentAdminDbId && (
                <button
                  type="button"
                  disabled={busyId === u.id}
                  onClick={() =>
                    handleToggleSuspendUser(u.id, u.is_suspended, u.email)
                  }
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border-2 px-3 text-xs font-bold ${
                    u.is_suspended
                      ? "border-calabash bg-calabash-soft text-calabash dark:text-ink"
                      : "border-border-strong bg-accent text-accent-ink"
                  }`}
                >
                  <Ban className="size-3.5" />
                  <span>{u.is_suspended ? "Unsuspend" : "Suspend User"}</span>
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {tab === "logs" && (
        <section className="rounded-2xl border-2 border-border-soft bg-elevated divide-y divide-border-soft">
          {logs.length === 0 ? (
            <p className="p-6 text-sm text-ink-secondary">
              No moderation actions logged yet.
            </p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs"
              >
                <div className="space-y-0.5">
                  <span className="font-mono font-bold text-ink">
                    {log.action}
                  </span>{" "}
                  <span className="text-ink-muted">on asset {log.asset_id}</span>
                  {log.notes && (
                    <p className="text-ink-secondary">{log.notes}</p>
                  )}
                </div>
                <span className="font-mono text-ink-muted">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
}
