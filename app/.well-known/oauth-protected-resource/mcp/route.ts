import { protectedResourceMetadata } from "@/lib/mcp/oauth";

export function GET() {
  return Response.json(protectedResourceMetadata());
}
