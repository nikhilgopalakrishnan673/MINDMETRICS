-- CreateEnum
CREATE TYPE "TradeType" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "TradeResult" AS ENUM ('PROFIT', 'LOSS', 'BREAKEVEN', 'RUNNING');

-- CreateEnum
CREATE TYPE "MarketSession" AS ENUM ('SYDNEY', 'TOKYO', 'LONDON', 'NEW_YORK');

-- CreateEnum
CREATE TYPE "OptionKind" AS ENUM ('entry', 'pos', 'neg', 'risk');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "familyId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trade" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "pair" VARCHAR(12) NOT NULL,
    "type" "TradeType" NOT NULL,
    "entryMethod" VARCHAR(60) NOT NULL,
    "marketConditions" TEXT[],
    "positiveConfluences" TEXT[],
    "negativeConfluences" TEXT[],
    "riskLevel" VARCHAR(20) NOT NULL,
    "rrRatio" DOUBLE PRECISION,
    "maxRr" DOUBLE PRECISION,
    "result" "TradeResult" NOT NULL,
    "pnl" DECIMAL(12,2) NOT NULL,
    "notes" VARCHAR(2000) NOT NULL DEFAULT '',
    "time" VARCHAR(5),
    "entryPrice" DECIMAL(20,8),
    "exitPrice" DECIMAL(20,8),
    "size" DECIMAL(18,4),
    "stopLoss" DECIMAL(20,8),
    "takeProfit" DECIMAL(20,8),
    "rMultiple" DOUBLE PRECISION,
    "session" "MarketSession",
    "strategy" VARCHAR(60),
    "emotions" TEXT[],
    "tags" TEXT[],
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
    "key" TEXT NOT NULL,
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
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_familyId_idx" ON "RefreshToken"("familyId");

-- CreateIndex
CREATE INDEX "Trade_userId_date_createdAt_idx" ON "Trade"("userId", "date", "createdAt");

-- CreateIndex
CREATE INDEX "Trade_userId_pair_idx" ON "Trade"("userId", "pair");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_id_userId_key" ON "Trade"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_userId_sourceId_key" ON "Trade"("userId", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "TradeImage_key_key" ON "TradeImage"("key");

-- CreateIndex
CREATE INDEX "TradeImage_tradeId_idx" ON "TradeImage"("tradeId");

-- CreateIndex
CREATE INDEX "TradeImage_userId_idx" ON "TradeImage"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomOption_userId_kind_valueKey_key" ON "CustomOption"("userId", "kind", "valueKey");

-- CreateIndex
CREATE INDEX "SupportMessage_userId_idx" ON "SupportMessage"("userId");

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TradeImage" ADD CONSTRAINT "TradeImage_tradeId_userId_fkey" FOREIGN KEY ("tradeId", "userId") REFERENCES "Trade"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomOption" ADD CONSTRAINT "CustomOption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
