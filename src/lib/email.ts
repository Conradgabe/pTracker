import { Resend } from "resend";

let client: Resend | null = null;
function getClient() {
  if (client) return client;
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  client = new Resend(key);
  return client;
}

export async function sendNudgeEmail(opts: { subject: string; html: string; text: string }) {
  const to = process.env.NUDGE_TO_EMAIL;
  const from = process.env.NUDGE_FROM_EMAIL || "pTracker <onboarding@resend.dev>";
  if (!to) throw new Error("NUDGE_TO_EMAIL is not set");

  return getClient().emails.send({
    from,
    to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });
}
