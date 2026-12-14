"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border-2 border-border-strong bg-elevated px-4 text-xs font-bold text-ink shadow-tactile-sm hover:border-accent hover:text-accent disabled:opacity-60 transition-colors"
    >
      <LogOut className="size-3.5" />
      <span>{loading ? "Signing out..." : "Sign Out"}</span>
    </button>
  );
}
