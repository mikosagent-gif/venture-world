import { applyStatusUpdate } from "@/lib/combat";
import { loadCombat, saveCombat, syncFlags } from "@/lib/combat-store";
import { authorizeStatus } from "@/lib/status-auth";

export const dynamic = "force-dynamic";

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "private, no-store" } });
}

export async function GET(request: Request) {
  const auth = await authorizeStatus(request);
  if (auth instanceof Response) return auth;
  const world = await loadCombat(combatOwner(auth.owner));
  return json({ world, sync: syncFlags() });
}

export async function POST(request: Request) {
  const auth = await authorizeStatus(request);
  if (auth instanceof Response) return auth;
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 100_000) return json({ error: "Payload too large" }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Invalid body" }, 400);

  const owner = combatOwner(auth.owner);
  const current = await loadCombat(owner);
  const world = applyStatusUpdate(current, body as Record<string, unknown>);
  await saveCombat(owner, world);
  return json({ world, sync: syncFlags() });
}

function combatOwner(owner: string): string {
  const stage = owner.startsWith("preview:") ? "preview" : "production";
  return `${stage}:commander`;
}
