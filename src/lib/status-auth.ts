import { timingSafeEqual } from "node:crypto";
import { requireIdentity } from "../../cursor/identity";

function bearer(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

function tokenMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function authorizeStatus(request: Request): Promise<{ owner: string } | Response> {
  const expected = process.env.STATUS_API_TOKEN?.trim() ?? "";
  const provided = bearer(request);
  if (expected && provided && tokenMatches(provided, expected)) {
    return { owner: "service:status" };
  }
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return { owner: `${identity.stage}:${identity.sub}` };
}
