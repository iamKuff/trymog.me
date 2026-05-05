import { NextResponse } from "next/server";
import { createPrivateRoom, fetchPrivateRoom } from "@/lib/server/app-service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Missing room code." }, { status: 400 });
  }

  const room = await fetchPrivateRoom(code);
  return NextResponse.json({ room });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      guestToken?: string;
      scanReportId?: string;
    };

    const room = await createPrivateRoom(request, body);
    return NextResponse.json({ room });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to create room." },
      { status: 400 },
    );
  }
}
