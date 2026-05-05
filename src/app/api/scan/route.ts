import { NextResponse } from "next/server";
import { saveScan } from "@/lib/server/app-service";
import type { FaceMetricBreakdown } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      guestToken?: string;
      overallScore: number;
      verdict: string;
      metrics: FaceMetricBreakdown;
    };

    const scan = await saveScan(request, body);
    return NextResponse.json({ scan });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save scan." },
      { status: 400 },
    );
  }
}
