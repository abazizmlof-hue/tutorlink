import { NextResponse } from "next/server";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";

export async function GET() {
  try {
    await syncExpiredSubscriptions();
    return NextResponse.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Subscription sync error:", err);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}

export async function POST() {
  try {
    await syncExpiredSubscriptions();
    return NextResponse.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Subscription sync error:", err);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
