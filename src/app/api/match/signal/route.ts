import { NextResponse } from "next/server";
import { listSignals, sendSignal } from "@/lib/server/app-service";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const matchId = url.searchParams.get("matchId");
  const recipientSlot = url.searchParams.get("recipientSlot");
  const afterId = url.searchParams.get("afterId");

  if (!matchId || (recipientSlot !== "a" && recipientSlot !== "b")) {
    return NextResponse.json({ error: "Missing matchId or recipientSlot." }, { status: 400 });
  }

  const signals = await listSignals({
    matchId,
    recipientSlot,
    afterId: afterId ? Number(afterId) : undefined,
  });

  return NextResponse.json({ signals });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    matchId?: string;
    senderSlot?: "a" | "b";
    recipientSlot?: "a" | "b";
    signalType?: string;
    payload?: unknown;
  };

  if (
    !body.matchId ||
    (body.senderSlot !== "a" && body.senderSlot !== "b") ||
    (body.recipientSlot !== "a" && body.recipientSlot !== "b") ||
    !body.signalType
  ) {
    return NextResponse.json({ error: "Invalid signal payload." }, { status: 400 });
  }

  await sendSignal({
    matchId: body.matchId,
    senderSlot: body.senderSlot,
    recipientSlot: body.recipientSlot,
    signalType: body.signalType,
    payload: body.payload ?? {},
  });

  return NextResponse.json({ ok: true });
}
