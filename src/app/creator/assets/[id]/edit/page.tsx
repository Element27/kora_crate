import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { requireCreator } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AssetCategory, AssetStatus, LicenseType } from "@/lib/assets/constants";
import { AssetSubmissionForm } from "@/components/creator/asset-submission-form";
import { DeleteAssetButton } from "@/components/creator/delete-asset-button";
import { VersionUpdateForm } from "@/components/creator/version-update-form";

async function EditAssetContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const user = await requireCreator("/dashboard");
  const { id } = await paramsPromise;
  const supabase = await createClient();

  const { data: asset } = await supabase
    .from("assets")
    .select("*")
    .eq("id", id)
    .eq("creator_id", user.dbUserId)
    .maybeSingle();

  if (!asset) {
    notFound();
  }

  const status = asset.status as AssetStatus;

  if (status === "PENDING_REVIEW") {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border-2 border-border-strong bg-elevated p-8 shadow-tactile space-y-3">
          <div className="inline-flex items-center gap-2 font-pixel text-xs uppercase tracking-widest text-shea">
            <Clock className="size-4" />
            <span>Pending Moderation Review</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">
            {asset.title}
          </h1>
          <p className="text-sm text-ink-secondary">
            This pack is currently in the moderation queue and is locked from
            structural edits until an admin approves or returns it with feedback.
          </p>
        </div>

        <DeleteAssetButton
          assetId={asset.id}
          title={asset.title}
          claimCount={Number(asset.claim_count ?? 0)}
        />
      </div>
    );
  }

  if (status === "PUBLISHED") {
    return (
      <div className="space-y-6">
        <VersionUpdateForm
          assetId={asset.id}
          title={asset.title}
          currentVersion={asset.current_version}
        />
        <DeleteAssetButton
          assetId={asset.id}
          title={asset.title}
          claimCount={Number(asset.claim_count ?? 0)}
        />
      </div>
    );
  }

  if (status === "ARCHIVED" || status === "SUSPENDED") {
    return (
      <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 space-y-2">
        <h1 className="font-display text-xl font-bold text-ink">
          {asset.title} ({status})
        </h1>
        <p className="text-sm text-ink-secondary">
          This asset pack is {status.toLowerCase()} and can no longer be edited.
        </p>
      </div>
    );
  }

  const techSpecs =
    typeof asset.tech_specs === "object" && asset.tech_specs !== null
      ? (asset.tech_specs as {
          resolutionOrSampleRate?: string;
          sourceFileTypes?: string[];
        })
      : {};

  return (
    <div className="space-y-6">
      <AssetSubmissionForm
        mode="edit"
        initialAsset={{
          id: asset.id,
          title: asset.title,
          description: asset.description,
          category: asset.category as AssetCategory,
          tags: Array.isArray(asset.tags) ? asset.tags : [],
          engines: Array.isArray(asset.engines) ? asset.engines : [],
          resolutionOrSampleRate: techSpecs.resolutionOrSampleRate ?? "",
          sourceFileTypes: Array.isArray(techSpecs.sourceFileTypes)
            ? techSpecs.sourceFileTypes
            : [],
          licenseType: asset.license_type as LicenseType,
          privateZipKey: asset.private_zip_key ?? null,
          fileSizeBytes: Number(asset.file_size_bytes ?? 0),
          previewUrls: Array.isArray(asset.preview_urls)
            ? asset.preview_urls
            : [],
          audioPreviewUrls: Array.isArray(asset.audio_preview_urls)
            ? asset.audio_preview_urls
            : [],
          status,
          rejectionReason: asset.rejection_reason ?? null,
        }}
      />
      <DeleteAssetButton
        assetId={asset.id}
        title={asset.title}
        claimCount={Number(asset.claim_count ?? 0)}
      />
    </div>
  );
}

export default function EditCreatorAssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="rounded-2xl border-2 border-border-soft bg-elevated p-8 text-sm text-ink-muted">
              Loading asset pack...
            </div>
          }
        >
          <EditAssetContent paramsPromise={params} />
        </Suspense>
      </main>
    </div>
  );
}
