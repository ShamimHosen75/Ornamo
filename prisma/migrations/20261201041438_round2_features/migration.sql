-- CreateEnum
CREATE TYPE "DraftKind" AS ENUM ('DRAFT', 'BOOKING');

-- CreateEnum
CREATE TYPE "DraftStatus" AS ENUM ('OPEN', 'CONVERTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PurchaseSource" AS ENUM ('SUPPLIER', 'OWN_GOLD', 'CUSTOMER');

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('EN', 'BN');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "StockLocation" ADD VALUE 'BOOKED';
ALTER TYPE "StockLocation" ADD VALUE 'MERGED';

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "parentId" TEXT;

-- AlterTable
ALTER TABLE "Invoice" ADD COLUMN     "advanceApplied" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "bookingId" TEXT,
ADD COLUMN     "paymentCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "roundOff" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "InvoiceLine" ADD COLUMN     "athaValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "athaWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "minaValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "minaWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "stoneWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "vatApplies" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "approved" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "athaValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "athaWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "bookingId" TEXT,
ADD COLUMN     "isOpening" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "minaValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "minaWeight" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "serial" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "subCategoryId" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "charge" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "draftId" TEXT;

-- AlterTable
ALTER TABLE "Purchase" ADD COLUMN     "source" "PurchaseSource" NOT NULL DEFAULT 'SUPPLIER';

-- AlterTable
ALTER TABLE "Shop" ADD COLUMN     "bookingSeq" INTEGER NOT NULL DEFAULT 100,
ADD COLUMN     "cardChargePct" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "defaultMaking" DOUBLE PRECISION NOT NULL DEFAULT 600,
ADD COLUMN     "itemSerialSeq" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "receiptNote" TEXT,
ADD COLUMN     "roundTotals" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "customRoleId" TEXT,
ADD COLUMN     "language" "Language" NOT NULL DEFAULT 'EN',
ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "phone" TEXT;

-- CreateTable
CREATE TABLE "SaleDraft" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "kind" "DraftKind" NOT NULL,
    "status" "DraftStatus" NOT NULL DEFAULT 'OPEN',
    "partyId" TEXT,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "payload" JSONB NOT NULL,
    "estimate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "advance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deliveryDate" TIMESTAMP(3),
    "note" TEXT,
    "invoiceId" TEXT,
    "createdByName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SaleDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomRole" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "permissions" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeightTransfer" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "fromItemId" TEXT NOT NULL,
    "toItemId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,
    "note" TEXT,
    "byName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeightTransfer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SaleDraft_shopId_kind_status_idx" ON "SaleDraft"("shopId", "kind", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SaleDraft_shopId_number_key" ON "SaleDraft"("shopId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "CustomRole_shopId_name_key" ON "CustomRole"("shopId", "name");

-- CreateIndex
CREATE INDEX "WeightTransfer_shopId_createdAt_idx" ON "WeightTransfer"("shopId", "createdAt");

-- CreateIndex
CREATE INDEX "Item_shopId_serial_idx" ON "Item"("shopId", "serial");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_customRoleId_fkey" FOREIGN KEY ("customRoleId") REFERENCES "CustomRole"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_subCategoryId_fkey" FOREIGN KEY ("subCategoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_draftId_fkey" FOREIGN KEY ("draftId") REFERENCES "SaleDraft"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleDraft" ADD CONSTRAINT "SaleDraft_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleDraft" ADD CONSTRAINT "SaleDraft_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomRole" ADD CONSTRAINT "CustomRole_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeightTransfer" ADD CONSTRAINT "WeightTransfer_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
