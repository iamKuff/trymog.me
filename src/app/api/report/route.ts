import { NextResponse } from "next/server";
import { reportMatch } from "@/lib/server/app-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      guestToken?: string;
      matchId: string;
      reportedSlot: "a" | "b";
      reason: string;
      details?: string;
    };

    await reportMatch(request, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to submit report." },
      { status: 400 },
    );
  }
}
