import "server-only";
import type { Prisma, PrismaClient } from "@prisma/client";
import { db } from "./db";

type Tx = Prisma.TransactionClient | PrismaClient;

/** Next free barcode for a shop, e.g. ORN100342. */
export const nextBarcode = async (shopId: string, tx: Tx = db) => {
  const count = await tx.item.count({ where: { shopId } });
  for (let n = 100200 + count; ; n++) {
    const code = `ORN${n}`;
    if (!(await tx.item.findFirst({ where: { shopId, barcode: code }, select: { id: true } }))) return code;
  }
};

/** Reserves `count` running serials for a shop. Call inside the transaction that creates the items. */
export const takeSerials = async (tx: Tx, shopId: string, count: number) => {
  const shop = await tx.shop.update({ where: { id: shopId }, data: { itemSerialSeq: { increment: count } }, select: { itemSerialSeq: true } });
  return Array.from({ length: count }, (_, i) => shop.itemSerialSeq - count + 1 + i);
};
