import { NextResponse } from "next/server";
import { sendPushToAll } from "@/lib/push";

export async function POST() {
  const result = await sendPushToAll({
    title: "pTracker",
    body: "Test push working — you're all set.",
    url: "/",
  });
  return NextResponse.json(result);
}
