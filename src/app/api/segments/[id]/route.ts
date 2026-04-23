import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { segments } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const Body = z.object({ done: z.boolean() });

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: "bad id" }, { status: 400 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  await db
    .update(segments)
    .set({ completedAt: parsed.data.done ? new Date() : null })
    .where(eq(segments.id, numId));
  return NextResponse.json({ ok: true });
}
