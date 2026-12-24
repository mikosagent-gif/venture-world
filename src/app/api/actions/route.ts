import { requireIdentity } from "../../../../cursor/identity";
import { applyAction, type ActionKind } from "@/lib/combat";
import { loadCombat, logAction, saveCombat, syncFlags } from "@/lib/combat-store";
import { notifyMikos } from "@/lib/webhook";

export const dynamic = "force-dynamic";

const KINDS: ActionKind[] = [
  "decision",
  "quick_dispatch",
  "idea_slay",
  "idea_graduate",
  "standup",
  "idea_spawn",
  "log_profit",
  "open_chest",
  "open_loot",
  "use_repair_kit",
  "trophy_add",
  "trophy_edit",
  "trophy_reorder",
  "trophy_claim",
  "open_loop",
  "open_loop_spawn",
];

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 50_000) return json({ error: "Payload too large" }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  if (!body || typeof body !== "object") return json({ error: "Invalid body" }, 400);
  const raw = body as Record<string, unknown>;
  const kind = KINDS.find((item) => item === raw.type);
  if (!kind) return json({ error: "Unknown action" }, 400);

  const owner = `${identity.stage}:commander`;
  const current = await loadCombat(owner);
  let result;
  try {
    result = applyAction(current, kind, raw);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Action failed" }, 400);
  }

  await saveCombat(owner, result.world);
  const actionId = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  await logAction(owner, actionId, kind, {
    type: kind,
    enemyId: raw.enemyId ?? null,
    botId: raw.botId ?? null,
    verb: raw.verb ?? null,
    choice: raw.choice ?? null,
    task: raw.task ?? raw.title ?? raw.name ?? null,
    tests: raw.tests ?? null,
    amount: raw.amount ?? null,
    source: raw.source ?? null,
    trophyId: raw.trophyId ?? null,
    chestId: raw.chestId ?? null,
    decision: raw.decision ?? null,
    finishLine: raw.finishLine ?? null,
  });

  const webhook = await notifyMikos({
    id: actionId,
    type: kind,
    at: new Date().toISOString(),
    enemyId: raw.enemyId ?? null,
    botId: result.botId,
    verb: raw.verb ?? null,
    choice: raw.choice ?? null,
    decision: raw.decision ?? null,
    task: raw.task ?? raw.title ?? raw.name ?? null,
    tests: raw.tests ?? null,
    amount: raw.amount ?? null,
    source: raw.source ?? null,
    message: result.message,
  });

  return json({
    world: result.world,
    message: result.message,
    xpGained: result.xpGained,
    slainEnemyId: result.slainEnemyId,
    botId: result.botId,
    levelUp: result.levelUp,
    crit: result.crit,
    lootLabel: result.lootLabel,
    chestsGranted: result.chestsGranted,
    openedPerk: result.openedPerk,
    sync: { ...syncFlags(), webhookDelivery: webhook },
  });
}
