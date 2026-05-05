import { NextResponse } from "next/server";
import { heartbeat } from "@/lib/server/app-service";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    guestToken?: string;
  };

  const activeUsers = await heartbeat(request, body.guestToken);
  return NextResponse.json({ activeUsers });
}
