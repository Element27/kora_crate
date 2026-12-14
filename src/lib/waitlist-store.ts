import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type WaitlistRole = "developer" | "creator" | "curious";

export interface WaitlistEntry {
  id: string;
  email: string;
  role: WaitlistRole;
  focus: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const WAITLIST_FILE = path.join(DATA_DIR, "waitlist.json");

let writeChain: Promise<unknown> = Promise.resolve();

async function ensureStoreFile(): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  try {
    await readFile(WAITLIST_FILE, "utf8");
  } catch {
    await writeFile(WAITLIST_FILE, "[]\n", "utf8");
  }
}

export async function readWaitlistEntries(): Promise<WaitlistEntry[]> {
  await ensureStoreFile();
  const raw = await readFile(WAITLIST_FILE, "utf8");
  if (!raw.trim()) return [];
  const parsed: unknown = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as WaitlistEntry[]) : [];
}

export interface AddWaitlistResult {
  entry: WaitlistEntry;
  position: number;
  totalCount: number;
  alreadyJoined: boolean;
}

export function addWaitlistEntry(input: {
  email: string;
  role: WaitlistRole;
  focus: string;
}): Promise<AddWaitlistResult> {
  const run = async (): Promise<AddWaitlistResult> => {
    const entries = await readWaitlistEntries();
    const normalizedEmail = input.email.trim().toLowerCase();

    const existingIndex = entries.findIndex(
      (item) => item.email.toLowerCase() === normalizedEmail
    );

    if (existingIndex !== -1) {
      return {
        entry: entries[existingIndex],
        position: existingIndex + 1,
        totalCount: entries.length,
        alreadyJoined: true,
      };
    }

    const entry: WaitlistEntry = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      role: input.role,
      focus: input.focus.trim().slice(0, 60),
      createdAt: new Date().toISOString(),
    };

    const nextEntries = [...entries, entry];
    await writeFile(
      WAITLIST_FILE,
      `${JSON.stringify(nextEntries, null, 2)}\n`,
      "utf8"
    );

    return {
      entry,
      position: nextEntries.length,
      totalCount: nextEntries.length,
      alreadyJoined: false,
    };
  };

  const queued = writeChain.then(run, run);
  writeChain = queued.catch(() => undefined);
  return queued;
}
