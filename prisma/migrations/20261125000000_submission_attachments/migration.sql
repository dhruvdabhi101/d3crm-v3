CREATE TABLE "SubmissionAttachment" (
    "id" UUID NOT NULL,
    "fieldId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submissionId" TEXT,

    CONSTRAINT "SubmissionAttachment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SubmissionAttachment_submissionId_createdAt_idx" ON "SubmissionAttachment"("submissionId", "createdAt");

ALTER TABLE "SubmissionAttachment" ADD CONSTRAINT "SubmissionAttachment_submissionId_fkey"
    FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
