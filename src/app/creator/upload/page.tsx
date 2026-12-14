import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireCreator } from "@/lib/auth";
import { AssetSubmissionForm } from "@/components/creator/asset-submission-form";

async function UploadPageContent() {
  await requireCreator("/creator/upload");
  return <AssetSubmissionForm mode="create" />;
}

export default function CreatorUploadPage() {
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
              Loading upload studio...
            </div>
          }
        >
          <UploadPageContent />
        </Suspense>
      </main>
    </div>
  );
}
