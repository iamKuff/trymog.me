import { NextResponse } from "next/server";
import { joinPrivateRoom } from "@/lib/server/app-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      guestToken?: string;
      code: string;
      scanReportId?: string;
    };

    const result = await joinPrivateRoom(request, body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to join room." },
      { status: 400 },
    );
  }
}
