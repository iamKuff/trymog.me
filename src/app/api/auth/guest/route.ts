import { NextResponse } from "next/server";
import { ensureGuestSession } from "@/lib/server/app-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sessionToken?: string;
      ageAcknowledged?: boolean;
    };

    const guest = await ensureGuestSession({
      sessionToken: body.sessionToken,
      ageAcknowledged: body.ageAcknowledged,
    });

    return NextResponse.json({ guest });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create guest." },
      { status: 400 },
    );
  }
}
