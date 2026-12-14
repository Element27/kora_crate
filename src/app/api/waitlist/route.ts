import { NextResponse } from "next/server";
import {
  addWaitlistEntry,
  readWaitlistEntries,
  type WaitlistRole,
} from "@/lib/waitlist-store";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseRole(value: unknown): WaitlistRole {
  if (value === "creator" || value === "developer" || value === "curious") {
    return value;
  }
  return "developer";
}

export async function GET() {
  try {
    const entries = await readWaitlistEntries();
    return NextResponse.json({ count: entries.length });
  } catch {
    return NextResponse.json(
      { error: "Unable to read waitlist status." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const rawEmail = typeof record.email === "string" ? record.email.trim() : "";
  const rawRole = record.role;
  const rawFocus = typeof record.focus === "string" ? record.focus.trim() : "";

  if (!rawEmail || !EMAIL_PATTERN.test(rawEmail)) {
    return NextResponse.json(
      { error: "Enter a valid email address so we can send your invite." },
      { status: 400 }
    );
  }

  const role = parseRole(rawRole);

  try {
    const result = await addWaitlistEntry({
      email: rawEmail,
      role,
      focus: rawFocus,
    });

    return NextResponse.json(
      {
        ok: true,
        alreadyJoined: result.alreadyJoined,
        position: result.position,
        totalCount: result.totalCount,
        role: result.entry.role,
      },
      { status: result.alreadyJoined ? 200 : 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not save your spot right now. Please try again." },
      { status: 500 }
    );
  }
}
