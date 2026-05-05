import { NextResponse } from "next/server";
import { claimGuestProgress } from "@/lib/server/app-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      guestToken?: string;
    };

    const profile = await claimGuestProgress(request, body.guestToken);
    return NextResponse.json({ profile });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to claim guest profile." },
      { status: 400 },
    );
  }
}
