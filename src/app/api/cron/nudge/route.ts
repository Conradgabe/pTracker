import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { resources, sessions } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { sendPushToAll } from "@/lib/push";
import { sendNudgeEmail } from "@/lib/email";
import { differenceInCalendarDays } from "date-fns";

function authorized(req: NextRequest) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const header = req.headers.get("authorization");
  if (header === `Bearer ${expected}`) return true;
  if (req.nextUrl.searchParams.get("secret") === expected) return true;
  return false;
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const allResources = await db.select().from(resources);
  const now = new Date();
  const slipping: { name: string; daysSince: number | null }[] = [];

  for (const r of allResources) {
    const last = await db
      .select({ loggedAt: sessions.loggedAt })
      .from(sessions)
      .where(eq(sessions.resourceId, r.id))
      .orderBy(desc(sessions.loggedAt))
      .limit(1);

    const lastAt = last[0]?.loggedAt ?? null;
    const days = lastAt ? differenceInCalendarDays(now, new Date(lastAt)) : null;
    const threshold = r.kind === "book" ? 8 : 4;
    if (days === null || days >= threshold) {
      slipping.push({ name: r.name, daysSince: days });
    }
  }

  if (slipping.length === 0) {
    return NextResponse.json({ ok: true, slipping: [] });
  }

  const bullets = slipping
    .map((s) => `• ${s.name} — ${s.daysSince === null ? "no sessions yet" : `${s.daysSince} days`}`)
    .join("\n");

  const pushBody =
    slipping.length === 1
      ? `${slipping[0].name} is slipping`
      : `${slipping.length} tracks slipping`;

  const pushResult = await sendPushToAll({
    title: "pTracker nudge",
    body: pushBody,
    url: "/",
  }).catch((err) => ({ error: String(err) }));

  let emailResult: unknown = null;
  if (process.env.RESEND_API_KEY && process.env.NUDGE_TO_EMAIL) {
    const html = `<p>Tracks without a recent session:</p><pre>${bullets}</pre>`;
    const text = `Tracks without a recent session:\n${bullets}`;
    emailResult = await sendNudgeEmail({
      subject: `pTracker — ${slipping.length} track${slipping.length > 1 ? "s" : ""} slipping`,
      html,
      text,
    }).catch((err) => ({ error: String(err) }));
  }

  return NextResponse.json({ ok: true, slipping, pushResult, emailResult });
}
