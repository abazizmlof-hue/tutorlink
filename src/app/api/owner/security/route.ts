import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwner, AuthError } from "@/lib/auth";
import { SecurityBlockType } from "@prisma/client";

const blockSchema = z.object({
  type: z.enum(["IP", "EMAIL"]),
  value: z.string().trim().min(1, "القيمة مطلوبة").max(200),
});

function normalize(type: "IP" | "EMAIL", value: string) {
  return type === "EMAIL" ? value.trim().toLowerCase() : value.trim();
}

function handleAuthError(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: "غير مصرح" }, { status: err.status });
  }
  console.error("Owner security error:", err);
  return NextResponse.json({ error: "تعذر تنفيذ العملية" }, { status: 500 });
}

export async function GET() {
  try {
    await requireOwner();
    const [attempts, blocks] = await Promise.all([
      prisma.loginAttempt.findMany({ orderBy: { createdAt: "desc" }, take: 150 }),
      prisma.securityBlock.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    return NextResponse.json({ attempts, blocks });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function POST(req: Request) {
  try {
    const owner = await requireOwner();
    const parsed = blockSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
        { status: 400 }
      );
    }
    const type = parsed.data.type as SecurityBlockType;
    const value = normalize(parsed.data.type, parsed.data.value);

    const block = await prisma.securityBlock.upsert({
      where: { type_value: { type, value } },
      update: { reason: "Blocked by owner", createdBy: owner.email },
      create: { type, value, reason: "Blocked by owner", createdBy: owner.email },
    });
    return NextResponse.json({ block });
  } catch (err) {
    return handleAuthError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireOwner();
    const parsed = blockSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
    }
    const type = parsed.data.type as SecurityBlockType;
    const value = normalize(parsed.data.type, parsed.data.value);
    await prisma.securityBlock.deleteMany({ where: { type, value } });
    return NextResponse.json({ success: true });
  } catch (err) {
    return handleAuthError(err);
  }
}
