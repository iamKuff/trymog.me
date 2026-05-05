import { NextResponse } from "next/server";
import { abandonMatch } from "@/lib/server/app-service";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { matchId?: string };

  if (!body.matchId) {
    return NextResponse.json({ error: "Missing matchId." }, { status: 400 });
  }

  await abandonMatch(body.matchId);
  return NextResponse.json({ ok: true });
}
