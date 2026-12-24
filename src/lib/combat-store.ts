import { sql } from "./db";
import { applyPassiveDamage, sanitizeCombat, seedCombat, type CombatWorld } from "./combat";

export function ownerKey(sub: string, stage: string): string {
  return `${stage}:${sub}`;
}

export function commanderKey(stage: string): string {
  return `${stage}:commander`;
}

export async function loadCombat(owner: string): Promise<CombatWorld> {
  const rows = await sql<{ payload: CombatWorld }>("select payload from combat_world where owner = $1", [owner]);
  const raw = rows[0]?.payload;
  const base = rows.length === 0 ? seedCombat() : sanitizeCombat(raw);
  const ticked = applyPassiveDamage(base);
  const missingRewards = !raw || typeof raw !== "object" || !("rewards" in (raw as object));
  const rawEnemies = raw && typeof raw === "object" && Array.isArray((raw as CombatWorld).enemies) ? (raw as CombatWorld).enemies : [];
  const missingLoop = !rawEnemies.some((enemy) => enemy && enemy.id === "rory-digital-products");
  if (rows.length === 0 || missingRewards || missingLoop || ticked.updatedAt !== base.updatedAt) {
    await saveCombat(owner, ticked);
  }
  return ticked;
}

export async function saveCombat(owner: string, world: CombatWorld): Promise<void> {
  await sql(
    `insert into combat_world (owner, payload, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (owner) do update set payload = excluded.payload, updated_at = now()`,
    [owner, JSON.stringify(world)],
  );
}

export async function logAction(owner: string, id: string, kind: string, payload: unknown): Promise<void> {
  await sql("insert into action_log (id, owner, kind, payload) values ($1, $2, $3, $4::jsonb)", [
    id,
    owner,
    kind,
    JSON.stringify(payload),
  ]);
}

export function syncFlags() {
  const webhookUrl = process.env.MIKOS_WEBHOOK_URL?.trim() ?? "";
  const webhookKey = process.env.MIKOS_WEBHOOK_KEY?.trim() ?? "";
  const statusToken = process.env.STATUS_API_TOKEN?.trim() ?? "";
  return {
    webhook: webhookUrl !== "" && webhookKey !== "",
    statusToken: statusToken !== "",
  };
}
