import { requireIdentity } from "../../../../cursor/identity";
import { sql } from "@/lib/db";
import { sanitizeState, seedState, type AppState } from "@/lib/state";

export const dynamic = "force-dynamic";

function ownerKey(sub: string, stage: string): string {
  return `${stage}:${sub}`;
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const owner = ownerKey(identity.sub, identity.stage);
  const rows = await sql<{ payload: AppState }>("select payload from app_state where owner = $1", [owner]);
  if (rows.length === 0) {
    const fresh = seedState();
    await sql(
      "insert into app_state (owner, payload) values ($1, $2::jsonb) on conflict (owner) do nothing",
      [owner, JSON.stringify(fresh)],
    );
    return json({ state: fresh, viewer: identity.kind === "person" ? identity.name : "" });
  }
  return json({
    state: sanitizeState(rows[0]?.payload),
    viewer: identity.kind === "person" ? identity.name : "",
  });
}

export async function PUT(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 200_000) {
    return json({ error: "Payload too large" }, 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const state = sanitizeState(body);
  const owner = ownerKey(identity.sub, identity.stage);
  await sql(
    `insert into app_state (owner, payload, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (owner) do update set payload = excluded.payload, updated_at = now()`,
    [owner, JSON.stringify(state)],
  );
  return json({ state });
}
