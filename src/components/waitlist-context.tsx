"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import type { WaitlistRole } from "@/lib/waitlist-store";

interface WaitlistContextValue {
  role: WaitlistRole;
  setRole: (role: WaitlistRole) => void;
  jumpToWaitlist: (targetRole?: WaitlistRole) => void;
}

const WaitlistContext = createContext<WaitlistContextValue | null>(null);

export function WaitlistProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<WaitlistRole>("creator");

  const jumpToWaitlist = useCallback((targetRole?: WaitlistRole) => {
    if (targetRole) {
      setRole(targetRole);
    }
    const formCard = document.getElementById("waitlist-card");
    if (formCard) {
      formCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.setTimeout(() => {
      const emailInput = document.getElementById("waitlist-email");
      if (emailInput instanceof HTMLInputElement) {
        emailInput.focus({ preventScroll: true });
      }
    }, 220);
  }, []);

  return (
    <WaitlistContext.Provider value={{ role, setRole, jumpToWaitlist }}>
      {children}
    </WaitlistContext.Provider>
  );
}

export function useWaitlistContext(): WaitlistContextValue {
  const ctx = useContext(WaitlistContext);
  if (!ctx) {
    throw new Error("useWaitlistContext must be used inside WaitlistProvider");
  }
  return ctx;
}
