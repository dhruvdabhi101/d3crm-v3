import { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { attachmentDisposition, attachmentId } from "@/lib/forms/attachments";
import { getCurrentContext } from "@/lib/permissions";
import { downloadAttachment } from "@/lib/r2-attachments";

const cacheHeaders = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: { params: Promise<{ id: string; attachmentId: string }> }) {
  const { organization, membership, user } = await getCurrentContext();
  const { id, attachmentId: rawAttachmentId } = await params;
  const attachment = attachmentId.safeParse(rawAttachmentId);
  if (membership.role !== Role.OWNER || !attachment.success) {
    return Response.json({ error: "File not found." }, { status: 404, headers: cacheHeaders });
  }
  const file = await db.submissionAttachment.findFirst({
    where: {
      id: attachment.data,
      submissionId: id,
      submission: {
        form: {
          organizationId: organization.id,
          organization: { members: { some: { userId: user.id, role: Role.OWNER } } },
        },
      },
    },
    select: { id: true, filename: true },
  });
  if (!file) return Response.json({ error: "File not found." }, { status: 404, headers: cacheHeaders });

  try {
    const { body, size } = await downloadAttachment(file.id, request.signal);
    return new Response(body, {
      headers: {
        ...cacheHeaders,
        "Content-Type": "application/octet-stream",
        "Content-Disposition": attachmentDisposition(file.filename),
        "X-Content-Type-Options": "nosniff",
        ...(size === undefined ? {} : { "Content-Length": String(size) }),
      },
    });
  } catch (error) {
    console.error("Submission attachment download failed", { attachmentId: file.id, error });
    return Response.json({ error: "Unable to download this file. Please try again." }, { status: 503, headers: cacheHeaders });
  }
}
