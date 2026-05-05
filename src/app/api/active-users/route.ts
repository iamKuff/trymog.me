import { NextResponse } from "next/server";
import { fetchActiveUsers } from "@/lib/server/app-service";

export async function GET() {
  const activeUsers = await fetchActiveUsers();
  return NextResponse.json({ activeUsers });
}
