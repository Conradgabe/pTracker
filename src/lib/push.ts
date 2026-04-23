import webpush from "web-push";
import { db } from "./db";
import { pushSubscriptions } from "./db/schema";
import { eq } from "drizzle-orm";

let configured = false;
function configure() {
  if (configured) return;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!pub || !priv || !subject) {
    throw new Error("VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT must be set");
  }
  webpush.setVapidDetails(subject, pub, priv);
  configured = true;
}

export async function sendPushToAll(payload: { title: string; body: string; url?: string }) {
  configure();
  const subs = await db.select().from(pushSubscriptions);
  const results = await Promise.allSettled(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          JSON.stringify(payload)
        );
      } catch (err) {
        const status = (err as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
        } else {
          throw err;
        }
      }
    })
  );
  const failed = results.filter((r) => r.status === "rejected").length;
  return { total: subs.length, failed };
}
