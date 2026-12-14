# KoraCrate MVP v1.0 — Implementation Checklist

This checklist tracks the end-to-end build of the KoraCrate MVP v1.0 Free Community Distribution Release against the Functional Requirements Document (FRD). Tasks are checked off as they are implemented and verified.

---

## Phase 1: Core Infrastructure, Database & Storage
- [x] Install Supabase SDK (`@supabase/supabase-js`, `@supabase/ssr`) and configure `.env.local` / `.env.example`
- [x] Create Supabase browser, server, and Next.js 16 proxy clients (`src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/proxy.ts`, `src/proxy.ts`)
- [x] Write initial PostgreSQL schema, RLS policies, grants, storage buckets, and full-text search migrations (`001`–`007` in `supabase/migrations/`)
- [x] Apply `001`–`007` migrations in Supabase SQL Editor *(keep `002_full_text_search.sql` verified via check query)*
- [x] Configure Object Storage (`src/lib/storage.ts`) with strict bucket separation (S3-compatible R2/B2 with automatic Supabase Storage fallback):
  - [x] Private bucket for `.zip` archives (public HTTP access disabled, max 15-minute / 900s presigned GET URLs)
  - [x] Public CDN bucket for preview images and audio clips
- [x] Configure transactional email service (`src/lib/email.ts`) for approval, rejection, and suspension notifications
- [x] Configure rate limiting (`src/lib/rate-limit.ts`) for auth, asset claims, and signed download URLs (max 20 download URL requests/user/hour)
- [x] Add shared error-humanizer helper (`src/lib/errors/humanize.ts`) so technical storage/auth errors are logged server-side and shown in plain English to users

---

## Phase 2: Authentication & Unified Role Management (Module 1)
- [x] Create Clerk-ready, provider-agnostic auth abstraction layer (`src/lib/auth/types.ts`, `src/lib/auth/index.ts`)
- [x] Build `/auth/callback`, `/login` (Email/Password + Google/GitHub OAuth), and protected `/dashboard` (wrapped in `<Suspense>` for Next.js 16 `cacheComponents`)
- [x] Add `Sign In` / `Dashboard` session-aware link in `src/components/header.tsx`
- [x] Enforce RBAC route & API guards (`requireCreator()`, `requireAdmin()`, `is_suspended` check) across `/dashboard`, `/creator/*`, `/library`, `/settings/*`, and `/admin`
- [x] Build One-Click Creator Activation flow (`/settings/creator` + `POST /api/creator/activate`):
  - [x] Unique `creator_name` (3–30 chars), `location` (Country/City), `bio` (max 280 chars), optional `portfolio_url`
  - [x] Flip `is_creator = true` without requiring a separate login
- [x] Humanize auth & creator-activation error/feedback messages (no raw Postgres/Supabase codes exposed)
- [ ] *(Post-MVP / Planned Auth Swap)* Migrate `src/lib/auth/`, `src/proxy.ts`, and login UI from Supabase Auth to Clerk

---

## Phase 3: Asset Submission & Packaging Pipeline (Module 2)
- [x] Add creator RLS policies (`003_creator_assets_rls.sql`) and shared asset validation (`src/lib/assets/constants.ts`, `src/lib/assets/validation.ts`)
- [x] Build presigned upload API (`POST /api/uploads/presign`) with MIME-type & size validation:
  - [x] Primary `.zip` archive (max 250 MB) -> private bucket
  - [x] 1–5 preview images (`.png`, `.jpg`, `.gif`, `.webp`, max 5 MB each, >= 1 cover required) -> public bucket
  - [x] 0–2 audio preview clips (`.mp3`, `.ogg`, max 10 MB each) -> public bucket
- [x] Build Creator Submission Form (`/creator/upload`) and Edit Form (`/creator/assets/[id]/edit`) with clean green filename feedback on uploaded files:
  - [x] Title (5–80 chars) & Markdown description
  - [x] Single-select Category (`2D Tilesets`, `Sprites & Characters`, `Audio & SFX`, `UI & Environments`, `Parallax & Backgrounds`)
  - [x] Multi-select Cultural/Regional Tags (1–5 tags) & Engine Compatibility (`Godot`, `Unity`, `GDevelop`, `Construct`, `All Engines`)
  - [x] Technical Specifications (`tech_specs` JSONB: resolution/sample rate, source file types)
  - [x] Mandatory License Preset (`CC0` vs `COMMERCIAL_INDIE`)
- [x] Implement Submission State Machine (`DRAFT` -> `PENDING_REVIEW` -> `PUBLISHED` / `REJECTED`):
  - [x] `POST /api/creator/assets` (create draft)
  - [x] `PATCH /api/creator/assets/[id]` (edit only in `DRAFT` or `REJECTED`)
  - [x] `POST /api/creator/assets/[id]/submit` (lock structural edits, move to `PENDING_REVIEW`)
- [x] Implement Version Updates (`POST /api/creator/assets/[id]/version`) to upload replacement `.zip`, increment `current_version` (e.g., `v1.0` -> `v1.1`), and attach changelog notes on `PUBLISHED` packs without delisting
- [x] Humanize upload, validation, and submission error/feedback messages across creator APIs and forms

---

## Phase 4: Admin Moderation & Curation Queue (Module 3)
- [x] Add Admin RLS policies (`004_admin_moderation_rls.sql`)
- [x] Build Super Admin Moderation Queue (`/admin`) listing `PENDING_REVIEW` packs oldest-first (FIFO)
- [x] Add Admin `.zip` inspection endpoint (`GET /api/admin/assets/[id]/inspect`) generating a temporary admin-scoped signed GET URL
- [x] Implement Approve action (`POST /api/admin/assets/[id]/approve`): set `PUBLISHED`, set `published_at`, insert `moderation_logs`, email creator
- [x] Implement Reject action (`POST /api/admin/assets/[id]/reject`): require non-empty `rejection_reason`, set `REJECTED`, insert `moderation_logs`, email creator
- [x] Implement Staff Pick curation (`POST /api/admin/assets/[id]/feature`): toggle `is_featured` on `PUBLISHED` packs and log `FEATURED`
- [x] Implement Admin user suspension (`is_suspended`) controls (`POST /api/admin/users/[id]/suspend`)
- [x] **Error Handling & Feedback**: Humanize admin API/UI error messages and add clear inline confirmation/toast feedback for approve, reject, feature, and user-suspension actions

---

## Phase 5: Storefront Discovery & Asset Detail Pages (Module 4)
- [x] Apply Hybrid Theme default on storefront (Deep Adire Indigo `#141829` header/hero/footer + Warm Harmattan Cream `#FAF6F0` catalog canvas) while keeping persistent Dark Mode toggle
- [x] Replace waitlist landing hero/form on `/` with the live Storefront Catalog (`GET /api/assets`):
  - [x] Staff Picks (`is_featured`) highlight section
  - [x] Full-text keyword search (titles, descriptions, creator names, cultural tags)
  - [x] Faceted filters (Category, Engine Compatibility, License Type) & sorting (`Featured`, `Newest Drops`, `Most Claimed`)
  - [x] Responsive mobile layout down to `360px` with optimized preview thumbnails
- [x] Build Asset Detail Page (`/assets/[slug]`):
  - [x] Interactive preview image carousel & embedded HTML5 audio player
  - [x] Technical specifications table, explicit license summary, and creator attribution block
  - [x] Primary CTA (`Get Pack (Free)` or `Download Again`)
  - [x] Unlisted (`ARCHIVED`) and removed (`SUSPENDED`) direct-visit states
- [x] **Error Handling & Feedback**:
  - [x] Friendly empty-search state with one-click filter reset
  - [x] Graceful image/audio load fallbacks and non-technical error states on `GET /api/assets` failures
  - [x] Clear, plain-English notices for unlisted (`ARCHIVED`), removed (`SUSPENDED`), or missing (`/assets/[slug]` 404) packs

---

## Phase 6: Developer Library, Secure Delivery & Deletion Lifecycle (Module 5)
- [x] Add library RLS & atomic `claim_asset` RPC (`supabase/migrations/008_library_and_deletion_rls.sql`)
- [x] Implement Instant Claim Flow (`POST /api/assets/[id]/claim`):
  - [x] Redirect unauthenticated guests to `/login?next=/assets/[slug]`
  - [x] Insert `user_library` row with frozen `licensed_as` snapshot & `claimed_version`, and increment `claim_count`
- [x] Build My Library (`/library`) & 15-minute signed download endpoint (`POST /api/library/[assetId]/download`):
  - [x] Verify `user_library` entitlement and `asset.status !== 'SUSPENDED'`
  - [x] Enforce 20 req/hr rate limit and return 900s pre-signed GET URL
  - [x] Display `Update Available` badge when `claimed_version < asset.current_version`
- [x] Implement 3-Path Deletion Lifecycle:
  - [x] **Case A (`claim_count == 0`)**: Hard delete DB row + purge private `.zip` and public previews from storage
  - [x] **Case B (`claim_count >= 1`)**: Creator soft-delete to `ARCHIVED` (`archived_at` set, hidden from storefront, permanent download + frozen license preserved in claimers' `/library`)
  - [x] **Case C (Admin Takedown)**: `POST /api/admin/assets/[id]/suspend` sets `SUSPENDED`, immediately purges private `.zip` from storage, blocks all signed URLs, and shows disabled policy-removal warning in `/library`
- [x] **Error Handling & Feedback**:
  - [x] Humanize claim, download, rate-limit (e.g., `"You've reached the hourly download limit. Please try again shortly."`), and deletion error messages without exposing DB/storage internals
  - [x] Add clear confirmation dialogs before Case A hard delete, Case B unlisting, and Case C takedown, plus non-technical inline feedback on completion

---

## Phase 7: Verification & Acceptance Sign-Off
- [ ] *(Manual Browser E2E)* Verify signup -> <60s creator activation -> `.zip` + preview upload -> hidden `PENDING_REVIEW` state
- [ ] *(Manual Browser E2E)* Verify Admin FIFO inspection -> Approve -> live storefront discovery + Hybrid Light / Full Dark mode rendering
- [ ] *(Manual Browser E2E)* Verify Developer claim -> `/library` -> 15-minute signed URL download & expiry + `Update Available` badge on `v1.1`
- [ ] *(Manual Browser E2E)* Verify Case A hard delete, Case B `ARCHIVED` claimer preservation, and Case C `SUSPENDED` global revocation
- [x] Verify all error & empty states across auth, upload, storefront, library, and admin show plain-English copy with zero raw DB/stack leaks (static audit passed)
- [x] Run `npm run lint` and `npm run build` with zero errors (exit code 0 across all 18 routes)
