-- CreateTable
CREATE TABLE "McpClient" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "redirectUris" TEXT[],
    "authMethod" TEXT NOT NULL,
    "secretHash" TEXT,

    CONSTRAINT "McpClient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "McpConnection" (
    "id" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "sessionVersion" INTEGER NOT NULL,
    "resource" TEXT NOT NULL,
    "canManage" BOOLEAN NOT NULL,
    "redirectUri" TEXT NOT NULL,
    "challenge" TEXT NOT NULL,
    "codeHash" TEXT,
    "accessHash" TEXT,
    "accessUntil" TIMESTAMP(3),
    "refreshHash" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "McpConnection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "McpConnection_codeHash_key" ON "McpConnection"("codeHash");

-- CreateIndex
CREATE UNIQUE INDEX "McpConnection_accessHash_key" ON "McpConnection"("accessHash");

-- CreateIndex
CREATE UNIQUE INDEX "McpConnection_refreshHash_key" ON "McpConnection"("refreshHash");

-- CreateIndex
CREATE INDEX "McpConnection_membershipId_expiresAt_idx" ON "McpConnection"("membershipId", "expiresAt");

-- CreateIndex
CREATE INDEX "McpConnection_expiresAt_idx" ON "McpConnection"("expiresAt");

-- AddForeignKey
ALTER TABLE "McpConnection" ADD CONSTRAINT "McpConnection_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "OrganizationMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "McpConnection" ADD CONSTRAINT "McpConnection_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "McpClient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
