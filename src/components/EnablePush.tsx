"use client";

import { useEffect, useState } from "react";

function urlB64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(normalized);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export default function EnablePush({ vapidPublicKey }: { vapidPublicKey: string }) {
  const [state, setState] = useState<"idle" | "subscribed" | "unsupported" | "denied" | "pending">(
    "idle"
  );
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported");
      return;
    }
    navigator.serviceWorker
      .register("/sw.js")
      .then(async (reg) => {
        const sub = await reg.pushManager.getSubscription();
        if (sub) setState("subscribed");
      })
      .catch(() => setState("unsupported"));
  }, []);

  async function enable() {
    setState("pending");
    setMessage(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlB64ToUint8Array(vapidPublicKey),
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error("subscribe failed");
      setState("subscribed");
    } catch (err) {
      setState("idle");
      setMessage(String(err));
    }
  }

  if (state === "unsupported") {
    return (
      <p className="text-xs text-zinc-500">
        Push not supported here. On iPhone, add this app to the Home Screen to enable push.
      </p>
    );
  }
  if (state === "subscribed") {
    return <p className="text-xs text-zinc-500">Push notifications enabled on this device.</p>;
  }
  if (state === "denied") {
    return (
      <p className="text-xs text-red-500">
        Notifications blocked — enable in browser settings for this site.
      </p>
    );
  }
  return (
    <button
      onClick={enable}
      disabled={state === "pending"}
      className="text-xs underline text-zinc-600 dark:text-zinc-400 disabled:opacity-50"
    >
      {state === "pending" ? "Enabling..." : "Enable push notifications"}
      {message && <span className="text-red-500 ml-2">{message}</span>}
    </button>
  );
}
