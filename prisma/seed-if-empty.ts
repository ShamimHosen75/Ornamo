/* Loads the demo data on a fresh database and leaves a database with real shops alone. */
import { PrismaClient } from "@prisma/client";

const run = async () => {
  const db = new PrismaClient();
  const shops = await db.shop.count();
  await db.$disconnect();
  if (shops > 0) {
    console.log(`Database already has ${shops} shop(s); not seeding.`);
    return;
  }
  console.log("Empty database: loading the demo shops.");
  await import("./seed");
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
