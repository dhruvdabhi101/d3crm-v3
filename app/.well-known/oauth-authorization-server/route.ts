import { authorizationServerMetadata } from "@/lib/mcp/oauth";

export function GET() {
  return Response.json(authorizationServerMetadata());
}
