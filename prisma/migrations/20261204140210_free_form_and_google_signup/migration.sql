-- AlterTable
ALTER TABLE "Form" ADD COLUMN     "legacyFreeIntake" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;

-- Preserve intake for free workspaces that already have multiple live forms.
UPDATE "Form" AS form
SET "legacyFreeIntake" = true
FROM (
    SELECT workspace.id
    FROM "Organization" AS workspace
    JOIN "Form" AS live_form ON live_form."organizationId" = workspace.id
    WHERE workspace.plan = 'FREE' AND live_form.status = 'LIVE'
    GROUP BY workspace.id
    HAVING COUNT(*) > 1
) AS existing
WHERE form."organizationId" = existing.id AND form.status = 'LIVE';
