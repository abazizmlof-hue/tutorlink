import { NextResponse } from "next/server";
import { syncExpiredSubscriptions } from "@/lib/subscriptions";
import { getSessionUser } from "@/lib/auth";
import { UserRole } from "@prisma/client";

async function isAuthorized(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const user = await getSessionUser();
  return user?.role === UserRole.OWNER;
}

async function run(req: Request) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await syncExpiredSubscriptions();
    return NextResponse.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error("Subscription sync error:", err);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return run(req);
}

export async function POST(req: Request) {
  return run(req);
}
