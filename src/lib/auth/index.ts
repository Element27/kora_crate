import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { AuthUser, UserRole } from "./types";

export type { AuthUser, UserRole } from "./types";

/**
 * Returns the currently authenticated user mapped to a provider-agnostic shape.
 * Swap this implementation when migrating from Supabase Auth to Clerk.
 *
 * Note: Reads request cookies, so Server Components calling this must be
 * rendered inside a `<Suspense>` boundary when `cacheComponents: true` is enabled.
 */
export async function getSessionUser(): Promise<AuthUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("id, role, is_creator, creator_name, is_suspended")
    .eq("auth_provider_id", user.id)
    .maybeSingle();

  const role: UserRole =
    profile?.role === "ADMIN" ? "ADMIN" : "DEVELOPER";

  return {
    id: user.id,
    dbUserId: profile?.id ?? null,
    email: user.email,
    role,
    isCreator: Boolean(profile?.is_creator),
    creatorName: profile?.creator_name ?? null,
    isSuspended: Boolean(profile?.is_suspended),
    provider: "supabase",
  };
}

/**
 * Server Component guard: ensures an active, non-suspended session exists.
 */
export async function requireUser(nextPath?: string): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) {
    const target = nextPath
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : "/login";
    redirect(target);
  }
  if (user.isSuspended) {
    redirect("/login?error=account_suspended");
  }
  return user;
}

/**
 * Server Component guard: ensures the user has activated Creator privileges.
 */
export async function requireCreator(nextPath = "/creator/upload"): Promise<AuthUser> {
  const user = await requireUser(nextPath);
  if (!user.isCreator) {
    redirect("/settings/creator");
  }
  return user;
}

/**
 * Server Component guard: ensures the user has `ADMIN` privileges.
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser("/admin");
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return user;
}

type ApiAuthResult =
  | { user: AuthUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse };

/**
 * Route Handler guard: returns 401/403 JSON responses instead of redirecting.
 */
export async function requireApiUser(): Promise<ApiAuthResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (user.isSuspended) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Your account has been suspended." },
        { status: 403 }
      ),
    };
  }
  return { user, errorResponse: null };
}

/**
 * Route Handler guard: requires an active Creator profile.
 */
export async function requireApiCreator(): Promise<ApiAuthResult> {
  const result = await requireApiUser();
  if (result.errorResponse) return result;
  if (!result.user.isCreator) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Creator profile activation required." },
        { status: 403 }
      ),
    };
  }
  return result;
}

/**
 * Route Handler guard: requires `ADMIN` role.
 */
export async function requireApiAdmin(): Promise<ApiAuthResult> {
  const result = await requireApiUser();
  if (result.errorResponse) return result;
  if (result.user.role !== "ADMIN") {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Admin privileges required." },
        { status: 403 }
      ),
    };
  }
  return result;
}
