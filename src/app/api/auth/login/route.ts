import { NextRequest, NextResponse } from "next/server";
import { checkPassword, createSession } from "@/lib/auth";
import { z } from "zod";

const Body = z.object({ password: z.string().min(1) });

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  if (!checkPassword(parsed.data.password)) {
    return NextResponse.json({ error: "invalid password" }, { status: 401 });
  }
  await createSession();
  return NextResponse.json({ ok: true });
}
