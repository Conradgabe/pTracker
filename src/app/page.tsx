import Link from "next/link";
import QuickLog from "@/components/QuickLog";
import WeeklyStrip from "@/components/WeeklyStrip";
import ProgressCards from "@/components/ProgressCards";
import EnablePush from "@/components/EnablePush";
import {
  getResourcesWithProgress,
  getWeeklyMatrix,
  getSegmentsByResourceMap,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [progress, weekly, segmentsMap] = await Promise.all([
    getResourcesWithProgress(),
    getWeeklyMatrix(),
    getSegmentsByResourceMap(),
  ]);

  const resourcesForForm = progress.map((r) => ({
    slug: r.slug,
    name: r.name,
    color: r.color,
    kind: r.kind,
    nextSegmentCode: r.nextSegment?.code ?? null,
  }));

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-6 space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">pTracker</h1>
          <p className="text-xs text-zinc-500">Daily rhythm across your three tracks</p>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/notes" className="underline underline-offset-4 text-zinc-600 dark:text-zinc-400">
            Notes
          </Link>
          <form action="/api/auth/logout" method="post">
            <button className="underline underline-offset-4 text-zinc-600 dark:text-zinc-400" type="submit">
              Sign out
            </button>
          </form>
        </nav>
      </header>

      <QuickLog resources={resourcesForForm} segmentsBySlug={segmentsMap} />

      <WeeklyStrip rows={weekly} />

      <ProgressCards items={progress} />

      {vapidPublicKey && (
        <div className="pt-2">
          <EnablePush vapidPublicKey={vapidPublicKey} />
        </div>
      )}
    </main>
  );
}
