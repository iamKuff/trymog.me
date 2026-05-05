import { NextResponse } from "next/server";
import { fetchProfileSummary } from "@/lib/server/app-service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const guestToken = url.searchParams.get("guestToken");
  const profile = await fetchProfileSummary(request, guestToken);
  return NextResponse.json({ worldRank: profile?.worldRank ?? null });
}
