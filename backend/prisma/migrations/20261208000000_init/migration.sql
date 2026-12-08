-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TradeType" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "TradeResult" AS ENUM ('PROFIT', 'LOSS', 'BREAKEVEN', 'RUNNING');

-- CreateEnum
CREATE TYPE "OptionKind" AS ENUM ('entry', 'pos', 'neg', 'risk');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trade" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "pair" VARCHAR(12) NOT NULL,
    "type" "TradeType" NOT NULL,
    "entryMethod" VARCHAR(60) NOT NULL,
    "riskLevel" VARCHAR(20) NOT NULL,
    "result" "TradeResult" NOT NULL,
    "pnl" DECIMAL(12,2) NOT NULL,
    "rrRatio" DOUBLE PRECISION,
    "maxRr" DOUBLE PRECISION,
    "notes" VARCHAR(2000) NOT NULL DEFAULT '',
    "marketConditions" TEXT[],
    "positiveConfluences" TEXT[],
    "negativeConfluences" TEXT[],
    "sourceId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Trade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TradeImage" (
    "id" UUID NOT NULL,
    "tradeId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "data" BYTEA NOT NULL,
    "mimeType" VARCHAR(50) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "originalName" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TradeImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomOption" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "kind" "OptionKind" NOT NULL,
    "value" VARCHAR(60) NOT NULL,
    "valueKey" VARCHAR(60) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupportMessage" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "topic" VARCHAR(40) NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "subject" VARCHAR(150) NOT NULL,
    "message" VARCHAR(5000) NOT NULL,
    "screenshotName" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Trade_userId_date_createdAt_idx" ON "Trade"("userId", "date", "createdAt");

-- CreateIndex
CREATE INDEX "Trade_userId_pair_idx" ON "Trade"("userId", "pair");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_id_userId_key" ON "Trade"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_userId_sourceId_key" ON "Trade"("userId", "sourceId");

-- CreateIndex
CREATE INDEX "TradeImage_tradeId_idx" ON "TradeImage"("tradeId");

-- CreateIndex
CREATE INDEX "TradeImage_userId_idx" ON "TradeImage"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomOption_userId_kind_valueKey_key" ON "CustomOption"("userId", "kind", "valueKey");

-- CreateIndex
CREATE INDEX "SupportMessage_userId_idx" ON "SupportMessage"("userId");

-- AddForeignKey
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TradeImage" ADD CONSTRAINT "TradeImage_tradeId_userId_fkey" FOREIGN KEY ("tradeId", "userId") REFERENCES "Trade"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomOption" ADD CONSTRAINT "CustomOption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

