-- AlterEnum
ALTER TYPE "ConsentPurpose" ADD VALUE 'GOOGLE_SIGN_IN';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "googleConsentAt" TIMESTAMP(3);
