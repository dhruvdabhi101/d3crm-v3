import { DeleteObjectsCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { db } from "./db.ts";
import { attachmentName } from "./forms/attachments.ts";
import { RequestError } from "./request-error.ts";

let client: S3Client | undefined;

export function attachmentStorageConfigured() {
  return Boolean(process.env.R2_ENDPOINT && process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);
}

function storage() {
  const { R2_ENDPOINT: endpoint, R2_BUCKET: bucket, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey } = process.env;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new RequestError("File storage is unavailable. Please try again later.", 503);
  }
  client ??= new S3Client({
    endpoint,
    region: "auto",
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket };
}

function objectKey(id: string) {
  return `submission-attachments/${id}`;
}

export async function storeAttachments(files: ReadonlyMap<string, File>) {
  const { client, bucket } = storage();
  const attachments = await db.submissionAttachment.createManyAndReturn({
    data: Array.from(files, ([fieldId, file]) => ({ fieldId, filename: attachmentName(file.name) })),
    select: { id: true, fieldId: true },
  });
  try {
    for (const { id, fieldId } of attachments) {
      const file = files.get(fieldId);
      if (!file) throw new Error("Attachment bytes are missing.");
      await client.send(new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey(id),
        Body: Buffer.from(await file.arrayBuffer()),
        ContentType: "application/octet-stream",
      }), { abortSignal: AbortSignal.timeout(15_000) });
    }
  } catch (error) {
    console.error("Submission attachment upload failed", { error });
    throw new RequestError("Unable to upload your files. Please try again.", 503);
  }
  return attachments.map(({ id }) => ({ id, submissionId: null }));
}

export async function downloadAttachment(id: string, signal: AbortSignal) {
  const { client, bucket } = storage();
  const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: objectKey(id) }), {
    abortSignal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  });
  if (!object.Body) throw new Error("Attachment content is missing.");
  return { body: object.Body.transformToWebStream(), size: object.ContentLength };
}

export async function cleanUpAttachments() {
  if (!attachmentStorageConfigured()) return;
  // The grace period gives in-flight uploads time to finish linking their rows.
  const detached = await db.submissionAttachment.findMany({
    where: { submissionId: null, createdAt: { lt: new Date(Date.now() - 3600_000) } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
    take: 100,
  });
  if (!detached.length) return;
  const { client, bucket } = storage();
  const { Errors } = await client.send(new DeleteObjectsCommand({
    Bucket: bucket,
    Delete: { Objects: detached.map(({ id }) => ({ Key: objectKey(id) })), Quiet: true },
  }), { abortSignal: AbortSignal.timeout(15_000) });
  const failures = new Set(Errors?.map(error => error.Key));
  if (failures.size) console.error("Submission attachment cleanup failed", { count: failures.size });
  await db.submissionAttachment.deleteMany({
    where: { submissionId: null, id: { in: detached.filter(({ id }) => !failures.has(objectKey(id))).map(({ id }) => id) } },
  });
}
