import { NextResponse } from "next/server";
import { fetchMatchStatus, fetchQueueStatus, queueRankedMatch } from "@/lib/server/app-service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const queueId = url.searchParams.get("queueId");
  const matchId = url.searchParams.get("matchId");
  const guestToken = url.searchParams.get("guestToken");

  if (queueId) {
    const queue = await fetchQueueStatus(request, queueId, guestToken);
    return NextResponse.json(queue);
  }

  if (matchId) {
    const match = await fetchMatchStatus(request, matchId, guestToken);
    return NextResponse.json(match);
  }

  return NextResponse.json({ error: "Missing queueId or matchId." }, { status: 400 });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      guestToken?: string;
      scanReportId?: string;
    };

    const result = await queueRankedMatch(request, body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to queue." },
      { status: 400 },
    );
  }
}
