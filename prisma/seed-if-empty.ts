/* Loads the demo data on a fresh database and leaves a database with real shops alone.
   It also reloads the demo when an earlier load stopped halfway (only demo shops present,
   and the last step, the second shop's stock, is missing). */
import { PrismaClient } from "@prisma/client";

const DEMO_SLUGS = ["noor-jewellers", "rupali-ornaments"];

const run = async () => {
  const db = new PrismaClient();
  const shops = await db.shop.findMany({ select: { slug: true, _count: { select: { items: true } } } });
  await db.$disconnect();
  const onlyDemo = shops.every((s) => DEMO_SLUGS.includes(s.slug));
  const complete = shops.some((s) => s.slug === "rupali-ornaments" && s._count.items >= 8);
  if (shops.length > 0 && (!onlyDemo || complete)) {
    console.log(`Database already has ${shops.length} shop(s); not seeding.`);
    return;
  }
  console.log(shops.length ? "Demo data is incomplete: reloading it." : "Empty database: loading the demo shops.");
  await import("./seed");
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
