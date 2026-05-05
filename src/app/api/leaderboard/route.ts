import { NextResponse } from "next/server";
import { fetchLeaderboard } from "@/lib/server/app-service";

export async function GET() {
  const entries = await fetchLeaderboard();
  return NextResponse.json({ entries });
}
