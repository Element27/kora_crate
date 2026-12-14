export type UserRole = "DEVELOPER" | "ADMIN";

export interface AuthUser {
  /** External auth provider ID (Supabase Auth UUID now, Clerk user ID later). */
  id: string;
  /** Internal `public.users.id` UUID when synced to the database. */
  dbUserId: string | null;
  email: string;
  role: UserRole;
  isCreator: boolean;
  creatorName?: string | null;
  isSuspended: boolean;
  provider: "supabase" | "clerk";
}
