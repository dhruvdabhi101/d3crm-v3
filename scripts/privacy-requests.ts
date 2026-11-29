// Operator register for privacy requests (DPDP Sections 11-14, Rule 14).
// List open requests and close them after replying:
//   node --env-file=.env scripts/privacy-requests.ts
//   node --env-file=.env scripts/privacy-requests.ts --resolve ID
import { db } from "../lib/db.ts";

const args = process.argv.slice(2);
const resolveIndex = args.indexOf("--resolve");
const targetId = resolveIndex !== -1 ? args[resolveIndex + 1] : undefined;

if (targetId) {
  const resolved = await db.privacyRequest.updateMany({ where: { id: targetId, status: "OPEN" }, data: { status: "RESOLVED", resolvedAt: new Date() } });
  console.log(resolved.count ? `Resolved request ${targetId}. A cron job removes resolved requests one year after resolution.` : `No open request with id ${targetId}.`);
  process.exit(resolved.count ? 0 : 1);
}

const requests = await db.privacyRequest.findMany({ where: { status: "OPEN" }, orderBy: { dueAt: "asc" }, include: { user: { select: { email: true, name: true } } } });
const now = new Date();
if (!requests.length) {
  console.log("No open privacy requests.");
  process.exit(0);
}
console.log(`${requests.length} open privacy request(s), earliest due first:\n`);
for (const request of requests) {
  const overdue = request.dueAt < now ? "OVERDUE" : "due";
  const details = request.details as Record<string, unknown>;
  const excerpt = typeof details.message === "string" ? details.message.slice(0, 120)
    : typeof details.note === "string" ? details.note.slice(0, 120)
    : details.nomineeEmail ? `nominee ${details.nomineeName} <${details.nomineeEmail}>`
    : "";
  console.log(`${request.id}  ${request.kind.padEnd(10)} ${overdue} ${request.dueAt.toISOString().slice(0, 16).replace("T", " ")} UTC`);
  console.log(`  from ${request.user.email} (${request.user.name}), filed ${request.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC`);
  if (excerpt) console.log(`  ${excerpt}${excerpt.length >= 120 ? "…" : ""}`);
  console.log("");
}
console.log("Resolve after replying: node --env-file=.env scripts/privacy-requests.ts --resolve <id>");
