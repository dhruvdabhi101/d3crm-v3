ALTER TABLE "Organization" ADD COLUMN "dodoCustomerId" TEXT,
ADD COLUMN "dodoSubscriptionId" TEXT,
ADD COLUMN "dodoCheckoutId" TEXT,
ADD COLUMN "dodoCheckoutUrl" TEXT,
ADD COLUMN "dodoCheckoutToken" TEXT,
ADD COLUMN "dodoCheckoutCreatedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Organization_dodoCustomerId_key" ON "Organization"("dodoCustomerId");
CREATE UNIQUE INDEX "Organization_dodoSubscriptionId_key" ON "Organization"("dodoSubscriptionId");

CREATE TABLE "DodoEvent" (
  "id" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DodoEvent_pkey" PRIMARY KEY ("id")
);
