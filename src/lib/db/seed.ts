import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();
import { db } from "./index";
import { resources, segments } from "./schema";
import { eq } from "drizzle-orm";
import { SEED_RESOURCES } from "./seed-data";

async function main() {
  for (const r of SEED_RESOURCES) {
    const existing = await db
      .select()
      .from(resources)
      .where(eq(resources.slug, r.slug));

    let resourceId: number;
    if (existing.length === 0) {
      const [row] = await db
        .insert(resources)
        .values({
          slug: r.slug,
          name: r.name,
          kind: r.kind,
          color: r.color,
          totalSegments: r.segments.length,
        })
        .returning({ id: resources.id });
      resourceId = row.id;
      console.log(`Inserted resource: ${r.slug} (${row.id})`);
    } else {
      resourceId = existing[0].id;
      await db
        .update(resources)
        .set({
          name: r.name,
          kind: r.kind,
          color: r.color,
          totalSegments: r.segments.length,
        })
        .where(eq(resources.id, resourceId));
      console.log(`Updated resource: ${r.slug} (${resourceId})`);
    }

    const existingSegments = await db
      .select()
      .from(segments)
      .where(eq(segments.resourceId, resourceId));
    const byCode = new Map(existingSegments.map((s) => [s.code, s]));

    for (let i = 0; i < r.segments.length; i++) {
      const s = r.segments[i];
      const found = byCode.get(s.code);
      if (!found) {
        await db.insert(segments).values({
          resourceId,
          idx: i,
          code: s.code,
          title: s.title,
        });
      } else if (found.title !== s.title || found.idx !== i) {
        await db
          .update(segments)
          .set({ title: s.title, idx: i })
          .where(eq(segments.id, found.id));
      }
    }
    console.log(`  ${r.segments.length} segments ready for ${r.slug}`);
  }
  console.log("Seed complete.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
