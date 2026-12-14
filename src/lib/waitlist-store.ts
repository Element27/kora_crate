import { createClient } from "@/lib/supabase/server";

export type WaitlistRole = "developer" | "creator" | "curious";

export interface WaitlistEntry {
  id: string;
  email: string;
  role: WaitlistRole;
  focus: string;
  createdAt: string;
}

export interface AddWaitlistResult {
  entry: WaitlistEntry;
  position: number;
  totalCount: number;
  alreadyJoined: boolean;
}

interface JoinWaitlistRpcResponse {
  already_joined: boolean;
  position: number;
  total_count: number;
  entry: WaitlistEntry;
}

export async function readWaitlistCount(): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_waitlist_count");

  if (error) {
    throw new Error(`Unable to read waitlist count: ${error.message}`);
  }

  return typeof data === "number" ? data : 0;
}

export async function addWaitlistEntry(input: {
  email: string;
  role: WaitlistRole;
  focus: string;
}): Promise<AddWaitlistResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_waitlist", {
    p_email: input.email.trim().toLowerCase(),
    p_role: input.role,
    p_focus: input.focus.trim().slice(0, 60),
  });

  if (error || !data) {
    throw new Error(`Unable to join waitlist: ${error?.message ?? "No data"}`);
  }

  const payload = data as JoinWaitlistRpcResponse;

  return {
    entry: payload.entry,
    position: Number(payload.position),
    totalCount: Number(payload.total_count),
    alreadyJoined: Boolean(payload.already_joined),
  };
}
