import type { BuildingId } from "./state";
import { isBuildingId } from "./state";
import {
  addSeasonXp,
  bossBoostActive,
  grantChests,
  money,
  refreshVault,
  rollCrit,
  rollLoot,
  rollPerk,
  sanitizeRewards,
  seedRewards,
  type ProfitSource,
  type RewardState,
  type TrophySilhouette,
} from "./rewards";

export const BOT_IDS = [
  "mikos",
  "mary",
  "mettie",
  "sniper",
  "brandy",
  "noggie",
  "mike",
  "finnie",
  "rory",
  "pinky",
] as const;

export type BotId = (typeof BOT_IDS)[number];
export type BotStatus = "WORKING" | "NEEDS_YOU" | "REVIEW" | "BLOCKED" | "IDLE";
export type EnemyKind = "minion" | "mirage" | "boss" | "open_loop";
export type EnemyStatus = "fighting" | "needs_you" | "review" | "blocked" | "slain";
export type DecisionVerb = "approve" | "reject" | "revise" | "pick";
export type StatKey = "revenue" | "shipping" | "dealflow" | "discipline";

export type DecisionChoice = {
  id: string;
  label: string;
  verb: DecisionVerb;
};

export type DecisionCard = {
  prompt: string;
  data: string[];
  benchmarks: string[];
  tradeoffs: string[];
  choices: DecisionChoice[];
};

export type Bot = {
  id: BotId;
  name: string;
  className: string;
  level: number;
  xp: number;
  kills: number;
  status: BotStatus;
  buildingId: BuildingId;
  enemyId: string | null;
  task: string;
  updatedAt: string;
};

export type Enemy = {
  id: string;
  name: string;
  kind: EnemyKind;
  buildingId: BuildingId;
  botId: BotId | null;
  hp: number;
  maxHp: number;
  status: EnemyStatus;
  overdue: boolean;
  x: number;
  y: number;
  decision: DecisionCard | null;
  ideaTitle: string | null;
  finishLine: string | null;
};

export type Founder = {
  xp: number;
  stats: Record<StatKey, number>;
  streak: number;
  lastDecisionDay: string | null;
  freezeWeek: string | null;
  standupDay: string | null;
  standupCleared: string[];
  fundHp: number;
  fundHpMax: number;
  lastDamageAt: string | null;
};

export type LedgerBucket = {
  decisions: number;
  enemiesSlain: number;
  ideasSlain: number;
  botQuestsShipped: number;
  bossesDefeated: number;
};

export type CombatWorld = {
  founder: Founder;
  bots: Bot[];
  enemies: Enemy[];
  ledger: LedgerBucket;
  week: LedgerBucket & { start: string };
  buildingTiers: Record<BuildingId, number>;
  rewards: RewardState;
  updatedAt: string;
};

export type ActionKind =
  | "decision"
  | "quick_dispatch"
  | "idea_slay"
  | "idea_graduate"
  | "standup"
  | "idea_spawn"
  | "log_profit"
  | "open_chest"
  | "open_loot"
  | "use_repair_kit"
  | "trophy_add"
  | "trophy_edit"
  | "trophy_reorder"
  | "trophy_claim"
  | "open_loop"
  | "open_loop_spawn";

const DOORS: Record<BuildingId, { x: number; y: number }> = {
  moon: { x: 39, y: 11.4 },
  brand: { x: 10.2, y: 16.4 },
  trading: { x: 67, y: 17.6 },
  hq: { x: 39, y: 27.4 },
  pink: { x: 10.1, y: 30.4 },
  offer: { x: 67, y: 31.6 },
  cashflow: { x: 12.2, y: 35.1 },
  lot: { x: 62, y: 40.4 },
  garage: { x: 53, y: 25.4 },
};

const BOT_META: Record<BotId, { name: string; className: string; buildingId: BuildingId }> = {
  mikos: { name: "Mikos", className: "Chief Strategist", buildingId: "hq" },
  mary: { name: "Mary", className: "Creative Archer", buildingId: "offer" },
  mettie: { name: "Mettie", className: "Systems Engineer", buildingId: "offer" },
  sniper: { name: "Data Sniper", className: "Recon Sniper", buildingId: "offer" },
  brandy: { name: "Brandy", className: "Brand Alchemist", buildingId: "brand" },
  noggie: { name: "Noggie", className: "Quant Rogue", buildingId: "trading" },
  mike: { name: "Mike", className: "Macro Sage", buildingId: "trading" },
  finnie: { name: "Finnie", className: "Treasury Warden", buildingId: "trading" },
  rory: { name: "Rory", className: "Deep Scout", buildingId: "moon" },
  pinky: { name: "Pinky", className: "Venture Knight", buildingId: "pink" },
};

export function isBotId(value: unknown): value is BotId {
  return typeof value === "string" && (BOT_IDS as readonly string[]).includes(value);
}

export function xpToNext(level: number): number {
  return Math.round(50 * Math.pow(Math.max(1, level), 1.4));
}

export function levelFromXp(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  while (level < 99 && remaining >= xpToNext(level)) {
    remaining -= xpToNext(level);
    level += 1;
  }
  return { level, into: remaining, need: xpToNext(level) };
}

export function gearTier(level: number): number {
  if (level >= 8) return 4;
  if (level >= 5) return 3;
  if (level >= 3) return 2;
  return 1;
}

export function todayKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function weekKey(now = new Date()): string {
  const day = todayKey(now);
  const date = new Date(`${day}T12:00:00Z`);
  const weekday = date.getUTCDay();
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  date.setUTCDate(date.getUTCDate() + mondayOffset);
  return date.toISOString().slice(0, 10);
}

function emptyLedger(): LedgerBucket {
  return { decisions: 0, enemiesSlain: 0, ideasSlain: 0, botQuestsShipped: 0, bossesDefeated: 0 };
}

function nowIso(): string {
  return new Date().toISOString();
}

function bot(id: BotId, status: BotStatus, task: string, enemyId: string | null, buildingId?: BuildingId): Bot {
  const meta = BOT_META[id];
  return {
    id,
    name: meta.name,
    className: meta.className,
    level: 1,
    xp: 0,
    kills: 0,
    status,
    buildingId: buildingId ?? meta.buildingId,
    enemyId,
    task,
    updatedAt: nowIso(),
  };
}

function enemy(
  partial: Omit<Enemy, "decision" | "ideaTitle" | "finishLine"> & {
    decision?: DecisionCard | null;
    ideaTitle?: string | null;
    finishLine?: string | null;
  },
): Enemy {
  return {
    ...partial,
    decision: partial.decision ?? null,
    ideaTitle: partial.ideaTitle ?? null,
    finishLine: partial.finishLine ?? null,
  };
}

export const RORY_OPEN_LOOP_ID = "rory-digital-products";
export const RORY_FINISH_LINE = "Learn the digital products for agents industry → Trash it or Promote to a Project";
export const FOCUS_DRAIN_AT = 5;

export function openLoops(world: CombatWorld): Enemy[] {
  return world.enemies.filter((enemy) => enemy.kind === "open_loop" && enemy.status !== "slain");
}

function seedRoryLoop(): Enemy {
  return enemy({
    id: RORY_OPEN_LOOP_ID,
    name: "Rory's Research: Digital Products for Agents",
    kind: "open_loop",
    buildingId: "moon",
    botId: "rory",
    hp: 36,
    maxHp: 36,
    status: "review",
    overdue: false,
    x: 43.4,
    y: 11.8,
    finishLine: RORY_FINISH_LINE,
    decision: {
      prompt: "Close Rory's digital-products research loop?",
      data: ["Exploratory research stream", "Finish Line: Learn the digital products for agents industry"],
      benchmarks: ["Trash a dead end", "Or promote a real project"],
      tradeoffs: ["Trash / Close Loop awards Discipline XP.", "Promote to Project awards Shipping + Discipline XP."],
      choices: [
        { id: "trash", label: "Trash / Close Loop", verb: "reject" },
        { id: "promote", label: "Promote to Project", verb: "approve" },
      ],
    },
  });
}

export function seedCombat(): CombatWorld {
  const updatedAt = nowIso();
  const enemies: Enemy[] = [
    enemy({
      id: "boss-meta-launch",
      name: "Offer Quick Meta Launch",
      kind: "boss",
      buildingId: "offer",
      botId: "mary",
      hp: 78,
      maxHp: 100,
      status: "fighting",
      overdue: true,
      x: 62.2,
      y: 32.6,
    }),
    enemy({
      id: "mary-wave1",
      name: "Wave 1 Meta Ads Review",
      kind: "minion",
      buildingId: "offer",
      botId: "mary",
      hp: 18,
      maxHp: 40,
      status: "review",
      overdue: false,
      x: 70.8,
      y: 33.4,
      decision: {
        prompt: "Sign off Mary’s Wave 1 Meta ads package?",
        data: ["12 primary texts", "16 headlines", "8 creatives", "Written lead form only. No sales calls."],
        benchmarks: ["Jan 1 hard launch", "$5,000/mo budget", "4 locked angles"],
        tradeoffs: ["Approve and Mettie can wire the pixel.", "Revise delays the Jan 1 spend start.", "Reject sends Wave 1 back to rewrite."],
        choices: [
          { id: "approve", label: "Approve Wave 1", verb: "approve" },
          { id: "revise", label: "Revise", verb: "revise" },
          { id: "reject", label: "Reject", verb: "reject" },
        ],
      },
    }),
    enemy({
      id: "mettie-ghl",
      name: "GoHighLevel go.offerquick.com + Meta Pixel",
      kind: "minion",
      buildingId: "offer",
      botId: "mettie",
      hp: 26,
      maxHp: 36,
      status: "needs_you",
      overdue: true,
      x: 63.2,
      y: 33.6,
      decision: {
        prompt: "Lock the landing page and pixel path?",
        data: ["Domain: go.offerquick.com", "Stack: GoHighLevel + Meta Pixel", "Lead form, no sales calls"],
        benchmarks: ["Pixel must fire on form submit", "Housing-ad safe copy", "Jan 1 launch"],
        tradeoffs: ["Approve the current GHL page and pixel events.", "Pick a lighter page if pixel setup slips.", "Revise if the form fields are wrong."],
        choices: [
          { id: "approve", label: "Approve setup", verb: "approve" },
          { id: "pick-light", label: "Pick lighter page", verb: "pick" },
          { id: "revise", label: "Revise", verb: "revise" },
        ],
      },
    }),
    enemy({
      id: "sniper-county",
      name: "Pick Next County",
      kind: "minion",
      buildingId: "offer",
      botId: "sniper",
      hp: 22,
      maxHp: 30,
      status: "needs_you",
      overdue: false,
      x: 67.1,
      y: 34.2,
      decision: {
        prompt: "Which county does Data Sniper pull next?",
        data: ["Oklahoma OSCN: $0 court pull", "Palm Beach lis pendens: paid county feed", "Daily pre-foreclosure / probate only"],
        benchmarks: ["Cost per usable lead", "Freshness of filings", "Fit with Offer Quick buy box"],
        tradeoffs: ["Oklahoma is free and slower to verify.", "Palm Beach is richer and costs cash.", "Doing both splits the daily sniper list."],
        choices: [
          { id: "oklahoma", label: "Pick Oklahoma", verb: "pick" },
          { id: "palm", label: "Pick Palm Beach", verb: "pick" },
          { id: "revise", label: "Revise criteria", verb: "revise" },
        ],
      },
    }),
    enemy({
      id: "boss-sniper-pipeline",
      name: "Data Sniper Live Pipeline",
      kind: "boss",
      buildingId: "offer",
      botId: "sniper",
      hp: 64,
      maxHp: 100,
      status: "fighting",
      overdue: false,
      x: 72.6,
      y: 32.8,
    }),
    enemy({
      id: "aov-floor",
      name: "Confirm $75 vs $100 Ecom AOV Floor",
      kind: "minion",
      buildingId: "cashflow",
      botId: "mikos",
      hp: 20,
      maxHp: 28,
      status: "needs_you",
      overdue: true,
      x: 12.2,
      y: 35.1,
      decision: {
        prompt: "Keep the hard ecom floor at $75, or raise it to $100?",
        data: [
          "Filtered Showerhead $139",
          "Ultrasonic Retainer Cleaner $109–$159",
          "Hydrogen Water Bottle $149",
          "Red Light LED Mask $219–$289",
          "Microcurrent Kit $139",
        ],
        benchmarks: ["Current rule: $75+ ecom AOV", "Proposed raise: $100+", "All 5 winners already clear $100"],
        tradeoffs: ["$75 keeps more tests alive.", "$100 kills thin offers sooner.", "The 5 named winners survive either floor."],
        choices: [
          { id: "keep-75", label: "Keep $75", verb: "pick" },
          { id: "raise-100", label: "Raise to $100", verb: "pick" },
          { id: "revise", label: "Revise", verb: "revise" },
        ],
      },
    }),
    enemy({
      id: "boss-cashflow-winner",
      name: "Cashflow First Winner",
      kind: "boss",
      buildingId: "cashflow",
      botId: "mary",
      hp: 88,
      maxHp: 100,
      status: "fighting",
      overdue: false,
      x: 16.4,
      y: 35.3,
    }),
    enemy({
      id: "brandy-playbooks",
      name: "Brand Playbooks",
      kind: "minion",
      buildingId: "brand",
      botId: "brandy",
      hp: 24,
      maxHp: 40,
      status: "fighting",
      overdue: false,
      x: 12.4,
      y: 16.4,
    }),
    enemy({
      id: "boss-brand-system",
      name: "Brandy Brand System",
      kind: "boss",
      buildingId: "brand",
      botId: "brandy",
      hp: 70,
      maxHp: 100,
      status: "fighting",
      overdue: false,
      x: 8.2,
      y: 16.2,
    }),
    enemy({
      id: "noggie-levels",
      name: "NOGP Level Card",
      kind: "minion",
      buildingId: "trading",
      botId: "noggie",
      hp: 16,
      maxHp: 24,
      status: "fighting",
      overdue: false,
      x: 64.2,
      y: 18.5,
    }),
    enemy({
      id: "mirage-newsletter",
      name: "AI Newsletter Empire",
      kind: "mirage",
      buildingId: "lot",
      botId: null,
      hp: 30,
      maxHp: 30,
      status: "needs_you",
      overdue: false,
      x: 56.5,
      y: 40.2,
      ideaTitle: "AI Newsletter Empire",
    }),
    enemy({
      id: "mirage-pets",
      name: "Pet Gadget Dropship",
      kind: "mirage",
      buildingId: "lot",
      botId: null,
      hp: 30,
      maxHp: 30,
      status: "needs_you",
      overdue: false,
      x: 60.5,
      y: 42.4,
      ideaTitle: "Pet Gadget Dropship",
    }),
    enemy({
      id: "mirage-discord",
      name: "Crypto Signal Discord",
      kind: "mirage",
      buildingId: "lot",
      botId: null,
      hp: 30,
      maxHp: 30,
      status: "needs_you",
      overdue: false,
      x: 68.2,
      y: 41.1,
      ideaTitle: "Crypto Signal Discord",
    }),
    seedRoryLoop(),
  ];

  return {
    founder: {
      xp: 0,
      stats: { revenue: 1, shipping: 1, dealflow: 1, discipline: 1 },
      streak: 0,
      lastDecisionDay: null,
      freezeWeek: null,
      standupDay: null,
      standupCleared: [],
      fundHp: 86,
      fundHpMax: 100,
      lastDamageAt: updatedAt,
    },
    bots: [
      bot("mikos", "NEEDS_YOU", "Confirm $75 vs $100 Ecom AOV Floor", "aov-floor", "cashflow"),
      bot("mary", "REVIEW", "Wave 1 Meta Ads Review · 12 texts, 16 headlines, 8 creatives", "mary-wave1"),
      bot("mettie", "NEEDS_YOU", "GoHighLevel go.offerquick.com + Meta Pixel Setup", "mettie-ghl"),
      bot("sniper", "NEEDS_YOU", "Pick Next County: Oklahoma (OSCN, $0) vs Palm Beach Lis Pendens", "sniper-county"),
      bot("brandy", "WORKING", "Building brand playbooks", "brandy-playbooks"),
      bot("noggie", "WORKING", "Marking NOGP levels", "noggie-levels"),
      bot("mike", "IDLE", "Macro watch · coffee break", null),
      bot("finnie", "IDLE", "Treasury desk quiet", null),
      bot("rory", "REVIEW", "Research: Digital Products for Agents", RORY_OPEN_LOOP_ID),
      bot("pinky", "IDLE", "Pink St ready · Fair Cash Offer parked", null),
    ],
    enemies,
    ledger: emptyLedger(),
    week: { ...emptyLedger(), start: weekKey() },
    buildingTiers: {
      hq: 2,
      offer: 2,
      trading: 2,
      cashflow: 1,
      brand: 1,
      pink: 1,
      moon: 1,
      lot: 1,
      garage: 2,
    },
    rewards: seedRewards(),
    updatedAt,
  };
}

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function num(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function sanitizeCombat(input: unknown): CombatWorld {
  const seed = seedCombat();
  if (!input || typeof input !== "object") return seed;
  const raw = input as Record<string, unknown>;
  const founderRaw = raw.founder && typeof raw.founder === "object" ? (raw.founder as Record<string, unknown>) : {};
  const statsRaw = founderRaw.stats && typeof founderRaw.stats === "object" ? (founderRaw.stats as Record<string, unknown>) : {};

  const botsIn = Array.isArray(raw.bots) ? raw.bots : seed.bots;
  const bots: Bot[] = [];
  for (const id of BOT_IDS) {
    const found = botsIn.find((item) => item && typeof item === "object" && (item as Bot).id === id) as Record<string, unknown> | undefined;
    const base = seed.bots.find((b) => b.id === id)!;
    if (!found) {
      bots.push(base);
      continue;
    }
    const status: BotStatus =
      found.status === "WORKING" || found.status === "NEEDS_YOU" || found.status === "REVIEW" || found.status === "BLOCKED" || found.status === "IDLE"
        ? found.status
        : base.status;
    bots.push({
      ...base,
      level: num(found.level, base.level, 1, 99),
      xp: num(found.xp, base.xp, 0, 1_000_000),
      kills: num(found.kills, base.kills, 0, 100_000),
      status,
      buildingId: isBuildingId(found.buildingId) ? found.buildingId : base.buildingId,
      enemyId: typeof found.enemyId === "string" ? found.enemyId.slice(0, 64) : null,
      task: clip(found.task, 180) || base.task,
      updatedAt: typeof found.updatedAt === "string" ? found.updatedAt : base.updatedAt,
    });
  }

  const enemiesIn = Array.isArray(raw.enemies) ? raw.enemies.slice(0, 80) : seed.enemies;
  const enemies: Enemy[] = [];
  for (const item of enemiesIn) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const id = clip(row.id, 64);
    const name = clip(row.name, 120);
    if (!id || !name || !isBuildingId(row.buildingId)) continue;
    const kind: EnemyKind =
      row.kind === "boss" || row.kind === "mirage" || row.kind === "open_loop" ? row.kind : "minion";
    const status: EnemyStatus =
      row.status === "needs_you" || row.status === "review" || row.status === "blocked" || row.status === "slain" ? row.status : "fighting";
    enemies.push({
      id,
      name,
      kind,
      buildingId: row.buildingId,
      botId: isBotId(row.botId) ? row.botId : null,
      hp: num(row.hp, 10, 0, 500),
      maxHp: num(row.maxHp, 10, 1, 500),
      status,
      overdue: row.overdue === true,
      x: num(row.x, 10, 1, 76),
      y: num(row.y, 10, 1, 48),
      decision: sanitizeDecision(row.decision),
      ideaTitle: typeof row.ideaTitle === "string" ? clip(row.ideaTitle, 120) : null,
      finishLine: typeof row.finishLine === "string" ? clip(row.finishLine, 180) : kind === "open_loop" ? RORY_FINISH_LINE : null,
    });
  }
  if (!enemies.some((enemy) => enemy.id === RORY_OPEN_LOOP_ID)) enemies.push(seedRoryLoop());
  const liveRoryLoop = enemies.find((enemy) => enemy.id === RORY_OPEN_LOOP_ID && enemy.status !== "slain");
  const rory = bots.find((item) => item.id === "rory");
  if (liveRoryLoop && rory && (rory.status === "IDLE" || !rory.enemyId)) {
    rory.status = "REVIEW";
    rory.enemyId = liveRoryLoop.id;
    rory.task = "Research: Digital Products for Agents";
  }

  const tiers = { ...seed.buildingTiers };
  if (raw.buildingTiers && typeof raw.buildingTiers === "object") {
    for (const [key, value] of Object.entries(raw.buildingTiers as Record<string, unknown>)) {
      if (isBuildingId(key)) tiers[key] = num(value, tiers[key], 1, 4);
    }
  }

  return {
    founder: {
      xp: num(founderRaw.xp, 0, 0, 1_000_000),
      stats: {
        revenue: num(statsRaw.revenue, 1, 1, 99),
        shipping: num(statsRaw.shipping, 1, 1, 99),
        dealflow: num(statsRaw.dealflow, 1, 1, 99),
        discipline: num(statsRaw.discipline, 1, 1, 99),
      },
      streak: num(founderRaw.streak, 0, 0, 10_000),
      lastDecisionDay: typeof founderRaw.lastDecisionDay === "string" ? founderRaw.lastDecisionDay.slice(0, 10) : null,
      freezeWeek: typeof founderRaw.freezeWeek === "string" ? founderRaw.freezeWeek.slice(0, 10) : null,
      standupDay: typeof founderRaw.standupDay === "string" ? founderRaw.standupDay.slice(0, 10) : null,
      standupCleared: Array.isArray(founderRaw.standupCleared)
        ? founderRaw.standupCleared.filter((id): id is string => typeof id === "string").slice(0, 3)
        : [],
      fundHp: num(founderRaw.fundHp, seed.founder.fundHp, 0, 100),
      fundHpMax: 100,
      lastDamageAt: typeof founderRaw.lastDamageAt === "string" ? founderRaw.lastDamageAt : null,
    },
    bots,
    enemies: enemies.length > 0 ? enemies : seed.enemies,
    ledger: sanitizeLedger(raw.ledger, seed.ledger),
    week: { ...sanitizeLedger(raw.week, seed.week), start: typeof (raw.week as { start?: string } | undefined)?.start === "string" ? String((raw.week as { start: string }).start).slice(0, 10) : weekKey() },
    buildingTiers: tiers,
    rewards: sanitizeRewards(raw.rewards),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : nowIso(),
  };
}

function sanitizeLedger(input: unknown, fallback: LedgerBucket): LedgerBucket {
  const row = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  return {
    decisions: num(row.decisions, fallback.decisions, 0, 1_000_000),
    enemiesSlain: num(row.enemiesSlain, fallback.enemiesSlain, 0, 1_000_000),
    ideasSlain: num(row.ideasSlain, fallback.ideasSlain, 0, 1_000_000),
    botQuestsShipped: num(row.botQuestsShipped, fallback.botQuestsShipped, 0, 1_000_000),
    bossesDefeated: num(row.bossesDefeated, fallback.bossesDefeated, 0, 1_000_000),
  };
}

function sanitizeDecision(input: unknown): DecisionCard | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const prompt = clip(row.prompt, 180);
  if (!prompt) return null;
  const list = (value: unknown) =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").map((item) => clip(item, 140)).filter(Boolean).slice(0, 8) : [];
  const choices: DecisionChoice[] = [];
  if (Array.isArray(row.choices)) {
    for (const choice of row.choices.slice(0, 6)) {
      if (!choice || typeof choice !== "object") continue;
      const c = choice as Record<string, unknown>;
      const verb: DecisionVerb = c.verb === "reject" || c.verb === "revise" || c.verb === "pick" ? c.verb : "approve";
      const label = clip(c.label, 40);
      const id = clip(c.id, 40);
      if (label && id) choices.push({ id, label, verb });
    }
  }
  return { prompt, data: list(row.data), benchmarks: list(row.benchmarks), tradeoffs: list(row.tradeoffs), choices };
}

export function dailyQuests(world: CombatWorld): Enemy[] {
  return world.enemies.filter((enemy) => enemy.status === "needs_you" || enemy.status === "review").slice(0, 3);
}

export function attackers(world: CombatWorld): Enemy[] {
  return world.enemies.filter((enemy) => enemy.overdue && enemy.status !== "slain");
}

export function applyPassiveDamage(world: CombatWorld, now = Date.now()): CombatWorld {
  const live = attackers(world);
  if (live.length === 0) return world;
  const last = world.founder.lastDamageAt ? Date.parse(world.founder.lastDamageAt) : 0;
  if (Number.isFinite(last) && now - last < 45_000) return world;
  const next = structuredClone(world);
  next.founder.fundHp = Math.max(15, next.founder.fundHp - live.length);
  next.founder.lastDamageAt = new Date(now).toISOString();
  next.updatedAt = next.founder.lastDamageAt;
  return next;
}

function bumpWeek(world: CombatWorld) {
  const start = weekKey();
  if (world.week.start !== start) world.week = { ...emptyLedger(), start };
}

function award(world: CombatWorld, botId: BotId | null, founderXp: number, botXp: number, stat: StatKey, combo = false) {
  const gained = combo ? Math.round(founderXp * 1.5) : founderXp;
  world.founder.xp += gained;
  world.founder.stats[stat] = Math.min(99, world.founder.stats[stat] + 1);
  if (botId) {
    const bot = world.bots.find((item) => item.id === botId);
    if (bot) {
      bot.xp += botXp;
      bot.kills += 1;
      bot.level = levelFromXp(bot.xp).level;
      bot.status = "IDLE";
      bot.enemyId = null;
      bot.task = "Quest shipped · standing by";
      bot.updatedAt = nowIso();
    }
  }
  return gained;
}

function noteDecisionDay(world: CombatWorld) {
  const today = todayKey();
  if (world.founder.lastDecisionDay === today) return;
  const shieldPaused = attackers(world).length > 0;
  const yesterday = todayKey(new Date(Date.now() - 86_400_000));
  if (world.founder.lastDecisionDay === yesterday) world.founder.streak += 1;
  else if (!shieldPaused && world.founder.freezeWeek !== weekKey() && world.founder.lastDecisionDay) {
    world.founder.freezeWeek = weekKey();
    world.founder.streak += 1;
  } else world.founder.streak = 1;
  world.founder.lastDecisionDay = today;
}

function chipBoss(world: CombatWorld, buildingId: BuildingId) {
  const boss = world.enemies.find((enemy) => enemy.buildingId === buildingId && enemy.kind === "boss" && enemy.status !== "slain");
  if (!boss) return;
  const hit = bossBoostActive(world.rewards.inventory) ? 56 : 28;
  boss.hp = Math.max(0, boss.hp - hit);
  if (boss.hp === 0) {
    boss.status = "needs_you";
    boss.decision = {
      prompt: `Finish the raid boss ${boss.name}?`,
      data: [`Boss HP reached 0 after real milestone clears`, `Building: ${buildingId}`],
      benchmarks: ["Only a Commander finishing blow defeats a raid boss"],
      tradeoffs: ["Approve to defeat the boss and upgrade the building.", "Revise sends the boss back into the fight."],
      choices: [
        { id: "approve", label: "Finishing blow", verb: "approve" },
        { id: "revise", label: "Revise", verb: "revise" },
      ],
    };
  }
  refreshTier(world, buildingId);
}

function markStandup(world: CombatWorld, enemyId: string): boolean {
  if (world.founder.standupDay !== todayKey()) return false;
  if (world.founder.standupCleared.includes(enemyId)) return world.founder.standupCleared.length >= 3;
  if (world.founder.standupCleared.length < 3) world.founder.standupCleared.push(enemyId);
  return world.founder.standupCleared.length >= 3;
}

function refreshTier(world: CombatWorld, buildingId: BuildingId) {
  const bosses = world.enemies.filter((enemy) => enemy.buildingId === buildingId && enemy.kind === "boss");
  if (bosses.length === 0) return;
  const cleared = bosses.filter((enemy) => enemy.status === "slain" || enemy.hp <= enemy.maxHp * 0.35).length;
  world.buildingTiers[buildingId] = Math.min(4, 1 + cleared + (bosses.every((b) => b.status === "slain") ? 1 : 0));
}

export type ActionResult = {
  world: CombatWorld;
  message: string;
  xpGained: number;
  slainEnemyId: string | null;
  botId: BotId | null;
  levelUp: boolean;
  crit: number;
  lootLabel: string | null;
  chestsGranted: number;
  openedPerk: string | null;
};

export function applyAction(world: CombatWorld, kind: ActionKind, payload: Record<string, unknown>): ActionResult {
  const next = structuredClone(world);
  bumpWeek(next);
  const beforeLevel = levelFromXp(next.founder.xp).level;

  if (kind === "standup") {
    next.founder.standupDay = todayKey();
    next.founder.standupCleared = [];
    next.updatedAt = nowIso();
    return emptyResult(next, "Morning standup started", "mikos");
  }

  if (kind === "log_profit") {
    const amount = money(num(payload.amount, 0, 0, 10_000_000));
    if (amount <= 0) throw new Error("Log a real net profit amount");
    const source: ProfitSource = payload.source === "trading" || payload.source === "cashflow" ? payload.source : "offer_quick";
    next.rewards.vault.logs.unshift({
      id: `profit-${Date.now().toString(36)}`,
      amount,
      source,
      note: clip(payload.note, 140),
      at: nowIso(),
    });
    next.rewards.vault.logs = next.rewards.vault.logs.slice(0, 200);
    next.rewards.vault.netProfit = money(next.rewards.vault.netProfit + amount);
    next.rewards.vault = refreshVault(next.rewards.vault);
    const granted = grantChests(next.rewards);
    next.rewards.season = addSeasonXp(next.rewards.season, 8);
    next.updatedAt = nowIso();
    return {
      ...emptyResult(next, `Logged $${amount.toLocaleString()} net profit`, null),
      chestsGranted: granted.length,
    };
  }

  if (kind === "open_chest") {
    const chestId = clip(payload.chestId, 40);
    const index = next.rewards.chests.unopened.findIndex((chest) => chest.id === chestId || (!chestId && true));
    const chest = index >= 0 ? next.rewards.chests.unopened[index] : null;
    if (!chest) throw new Error("No supply chest ready");
    next.rewards.chests.unopened.splice(index, 1);
    const perk = rollPerk(chest.kind);
    next.rewards.chests.opened.unshift({
      ...chest,
      perkId: perk.id,
      perkName: perk.name,
      perkDetail: perk.detail,
      openedAt: nowIso(),
    });
    next.updatedAt = nowIso();
    return { ...emptyResult(next, `${chest.kind === "epic" ? "Epic Boss Chest" : "Supply Chest"} opened`, null), openedPerk: perk.name };
  }

  if (kind === "open_loot") {
    const lootId = clip(payload.lootId, 40);
    const index = next.rewards.loot.findIndex((item) => item.id === lootId || (!lootId && true));
    const loot = index >= 0 ? next.rewards.loot[index] : null;
    if (!loot) throw new Error("No loot chest ready");
    next.rewards.loot.splice(index, 1);
    if (loot.kind === "repair") next.rewards.inventory.repairKits += 1;
    if (loot.kind === "boss_boost") next.rewards.inventory.bossBoostUntil = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    if (loot.kind === "skin") {
      if (!next.rewards.inventory.skins.includes(loot.label)) next.rewards.inventory.skins.push(loot.label);
      next.rewards.inventory.equippedSkin = loot.label;
    }
    next.updatedAt = nowIso();
    return { ...emptyResult(next, `${loot.label} claimed`, null), lootLabel: loot.label };
  }

  if (kind === "use_repair_kit") {
    if (next.rewards.inventory.repairKits < 1) throw new Error("No Campus Repair Kit");
    next.rewards.inventory.repairKits -= 1;
    next.founder.fundHp = Math.min(100, next.founder.fundHp + 12);
    next.updatedAt = nowIso();
    return emptyResult(next, "Campus repaired · Fund HP restored", null);
  }

  if (kind === "open_loop_spawn") {
    const title = clip(payload.title ?? payload.name, 80);
    const finishLine = clip(payload.finishLine, 180) || "Finish the research → Trash it or Promote to a Project";
    if (!title) throw new Error("Open loop needs a title");
    const id = `loop-${Date.now().toString(36)}`;
    const slot = openLoops(next).length;
    next.enemies.push(
      enemy({
        id,
        name: title,
        kind: "open_loop",
        buildingId: "moon",
        botId: "rory",
        hp: 30,
        maxHp: 30,
        status: "review",
        overdue: false,
        x: 34.5 + (slot % 4) * 3.6,
        y: 13.6 + Math.floor(slot / 4) * 2.4,
        finishLine,
      }),
    );
    const rory = next.bots.find((item) => item.id === "rory");
    if (rory) {
      rory.status = "WORKING";
      rory.enemyId = id;
      rory.task = title;
      rory.updatedAt = nowIso();
    }
    next.updatedAt = nowIso();
    return emptyResult(next, "Open loop spawned", "rory");
  }

  if (kind === "open_loop" || (kind === "decision" && (payload.decision === "promote" || payload.decision === "trash"))) {
    return closeOpenLoop(next, payload, beforeLevel);
  }

  if (kind === "trophy_add" || kind === "trophy_edit" || kind === "trophy_reorder" || kind === "trophy_claim") {
    applyTrophyAction(next, kind, payload);
    next.updatedAt = nowIso();
    return emptyResult(next, "Prize ladder updated", null);
  }

  if (kind === "idea_spawn") {
    const title = clip(payload.title, 80);
    if (!title) throw new Error("Idea needs a title");
    const id = `mirage-${Date.now().toString(36)}`;
    const slot = next.enemies.filter((enemy) => enemy.kind === "mirage" && enemy.status !== "slain").length;
    next.enemies.push({
      id,
      name: title,
      kind: "mirage",
      buildingId: "lot",
      botId: null,
      hp: 30,
      maxHp: 30,
      status: "needs_you",
      overdue: false,
      x: 56 + (slot % 4) * 3.2,
      y: 40.2 + (slot % 2) * 1.6,
      decision: null,
      ideaTitle: title,
      finishLine: null,
    });
    next.updatedAt = nowIso();
    return emptyResult(next, "Mirage spawned", null);
  }

  if (kind === "quick_dispatch") {
    const botId = payload.botId;
    const task = clip(payload.task, 140);
    if (!isBotId(botId) || !task) throw new Error("Dispatch needs a bot and a task");
    const bot = next.bots.find((item) => item.id === botId);
    if (!bot) throw new Error("Unknown bot");
    const id = `dispatch-${Date.now().toString(36)}`;
    const door = DOORS[bot.buildingId];
    next.enemies.push({
      id,
      name: task,
      kind: "minion",
      buildingId: bot.buildingId,
      botId,
      hp: 24,
      maxHp: 24,
      status: "fighting",
      overdue: false,
      x: door.x + 1.4,
      y: door.y + 0.6,
      decision: {
        prompt: `Sign off ${bot.name}'s dispatch: ${task}?`,
        data: [`Assigned to ${bot.name}`, `Zone: ${bot.buildingId}`],
        benchmarks: ["A real deliverable, not a checkbox"],
        tradeoffs: ["Approve when the work is done.", "Revise sends the bot back in."],
        choices: [
          { id: "approve", label: "Approve", verb: "approve" },
          { id: "revise", label: "Revise", verb: "revise" },
          { id: "reject", label: "Reject", verb: "reject" },
        ],
      },
      ideaTitle: null,
      finishLine: null,
    });
    bot.status = "WORKING";
    bot.enemyId = id;
    bot.task = task;
    bot.updatedAt = nowIso();
    next.updatedAt = bot.updatedAt;
    return emptyResult(next, `${bot.name} dispatched`, botId);
  }

  if (kind === "idea_slay" || kind === "idea_graduate") {
    const enemyId = clip(payload.enemyId, 64);
    const target = next.enemies.find((enemy) => enemy.id === enemyId && enemy.kind === "mirage" && enemy.status !== "slain");
    if (!target) throw new Error("Mirage not found");
    const tests = payload.tests && typeof payload.tests === "object" ? (payload.tests as Record<string, unknown>) : {};
    const answered = ["focus", "failure", "floor", "cooloff"].every((key) => tests[key] === true || tests[key] === false);
    if (!answered) throw new Error("Run all 4 Hormozi tests first");
    if (kind === "idea_graduate" && !["focus", "failure", "floor", "cooloff"].every((key) => tests[key] === true)) {
      throw new Error("Only a survivor can graduate");
    }
    target.status = "slain";
    target.hp = 0;
    noteDecisionDay(next);
    const combo = markStandup(next, target.id);
    const stat: StatKey = kind === "idea_slay" ? "discipline" : "dealflow";
    const crit = rollCrit();
    const xp = award(next, kind === "idea_graduate" ? "mikos" : null, (kind === "idea_slay" ? 25 : 20) * crit, 15 * crit, stat, combo);
    const loot = rollLoot();
    if (loot) next.rewards.loot.push(loot);
    next.rewards.season = addSeasonXp(next.rewards.season, 10);
    next.ledger.decisions += 1;
    next.week.decisions += 1;
    if (kind === "idea_slay") {
      next.ledger.ideasSlain += 1;
      next.week.ideasSlain += 1;
      next.ledger.enemiesSlain += 1;
      next.week.enemiesSlain += 1;
    }
    next.updatedAt = nowIso();
    return {
      world: next,
      message: `${kind === "idea_slay" ? "Mirage slain" : "Survivor graduated to Mikos"}${crit > 1 ? ` · CRITICAL ×${crit}` : ""}`,
      xpGained: xp,
      slainEnemyId: target.id,
      botId: kind === "idea_graduate" ? "mikos" : null,
      levelUp: levelFromXp(next.founder.xp).level > beforeLevel,
      crit,
      lootLabel: loot?.label ?? null,
      chestsGranted: 0,
      openedPerk: null,
    };
  }

  const enemyId = clip(payload.enemyId, 64);
  const target = next.enemies.find((enemy) => enemy.id === enemyId && enemy.status !== "slain");
  if (!target) throw new Error("Enemy not found");
  if (target.kind === "open_loop") return closeOpenLoop(next, payload, beforeLevel);
  const verb: DecisionVerb =
    payload.verb === "reject" || payload.verb === "revise" || payload.verb === "pick" ? payload.verb : "approve";

  if (verb === "revise") {
    target.status = "fighting";
    target.hp = Math.max(target.hp, Math.round(target.maxHp * 0.6));
    const bot = target.botId ? next.bots.find((item) => item.id === target.botId) : null;
    if (bot) {
      bot.status = "WORKING";
      bot.task = `Revising · ${target.name}`;
      bot.updatedAt = nowIso();
    }
    next.updatedAt = nowIso();
    return emptyResult(next, "Sent back for revision", target.botId);
  }

  target.status = "slain";
  target.hp = 0;
  target.overdue = false;
  noteDecisionDay(next);
  const combo = markStandup(next, target.id);
  const stat: StatKey = target.buildingId === "trading" ? "revenue" : target.kind === "mirage" ? "discipline" : "shipping";
  const baseXp = target.kind === "boss" ? 80 : 40;
  const crit = rollCrit();
  const xp = award(next, target.botId, baseXp * crit, (target.kind === "boss" ? 50 : 30) * crit, stat, combo);
  const loot = rollLoot();
  if (loot) next.rewards.loot.push(loot);
  next.rewards.season = addSeasonXp(next.rewards.season, target.kind === "boss" ? 18 : 12);
  if (target.kind !== "boss") chipBoss(next, target.buildingId);
  next.ledger.decisions += 1;
  next.week.decisions += 1;
  next.ledger.enemiesSlain += 1;
  next.week.enemiesSlain += 1;
  next.ledger.botQuestsShipped += 1;
  next.week.botQuestsShipped += 1;
  if (target.kind === "boss") {
    next.ledger.bossesDefeated += 1;
    next.week.bossesDefeated += 1;
  }
  if (attackers(next).length === 0) next.founder.fundHp = Math.min(100, next.founder.fundHp + 8);
  refreshTier(next, target.buildingId);
  next.updatedAt = nowIso();
  return {
    world: next,
    message: `${verb === "reject" ? "Rejected and cleared" : "Commander finishing blow"}${crit > 1 ? ` · CRITICAL ×${crit}` : ""}`,
    xpGained: xp,
    slainEnemyId: target.id,
    botId: target.botId,
    levelUp: levelFromXp(next.founder.xp).level > beforeLevel,
    crit,
    lootLabel: loot?.label ?? null,
    chestsGranted: 0,
    openedPerk: null,
  };
}

function closeOpenLoop(world: CombatWorld, payload: Record<string, unknown>, beforeLevel: number): ActionResult {
  const enemyId = clip(payload.enemyId, 64);
  const target = world.enemies.find((enemy) => enemy.id === enemyId && enemy.kind === "open_loop" && enemy.status !== "slain");
  if (!target) throw new Error("Open loop not found");
  const decision = payload.decision === "promote" || payload.verb === "approve" || payload.choice === "promote" ? "promote" : "trash";
  target.status = "slain";
  target.hp = 0;
  noteDecisionDay(world);
  const combo = markStandup(world, target.id);
  const crit = rollCrit();
  let xp = 0;
  if (decision === "promote") {
    xp = award(world, target.botId, 35 * crit, 20 * crit, "shipping", combo);
    world.founder.stats.discipline = Math.min(99, world.founder.stats.discipline + 1);
  } else {
    xp = award(world, target.botId, 30 * crit, 15 * crit, "discipline", combo);
  }
  const loot = rollLoot();
  if (loot) world.rewards.loot.push(loot);
  world.rewards.season = addSeasonXp(world.rewards.season, 12);
  world.ledger.decisions += 1;
  world.week.decisions += 1;
  world.ledger.enemiesSlain += 1;
  world.week.enemiesSlain += 1;
  world.updatedAt = nowIso();
  return {
    world,
    message: `${decision === "promote" ? "Promoted to Project" : "Loop trashed and closed"}${crit > 1 ? ` · CRITICAL ×${crit}` : ""}`,
    xpGained: xp,
    slainEnemyId: target.id,
    botId: target.botId,
    levelUp: levelFromXp(world.founder.xp).level > beforeLevel,
    crit,
    lootLabel: loot?.label ?? null,
    chestsGranted: 0,
    openedPerk: null,
  };
}

function emptyResult(world: CombatWorld, message: string, botId: BotId | null): ActionResult {
  return {
    world,
    message,
    xpGained: 0,
    slainEnemyId: null,
    botId,
    levelUp: false,
    crit: 1,
    lootLabel: null,
    chestsGranted: 0,
    openedPerk: null,
  };
}

function applyTrophyAction(world: CombatWorld, kind: ActionKind, payload: Record<string, unknown>) {
  const trophies = world.rewards.trophies;
  if (kind === "trophy_add") {
    const name = clip(payload.name, 80);
    if (!name) throw new Error("Trophy needs a name");
    const budget = money(num(payload.budget, 0, 1, 5_000_000));
    const silhouette = trophySilhouette(payload.silhouette);
    trophies.push({
      id: `trophy-${Date.now().toString(36)}`,
      name,
      tier: clip(payload.tier, 60) || "Custom trophy",
      budget,
      netNeeded: money(budget / 0.3),
      silhouette,
      claimed: false,
    });
    return;
  }
  const id = clip(payload.trophyId, 40);
  const index = trophies.findIndex((trophy) => trophy.id === id);
  if (index < 0) throw new Error("Trophy not found");
  const trophy = trophies[index];
  if (!trophy) throw new Error("Trophy not found");
  if (kind === "trophy_claim") {
    if (world.rewards.vault.prizeVault < trophy.budget) throw new Error("Prize is not funded yet");
    trophy.claimed = true;
    return;
  }
  if (kind === "trophy_reorder") {
    const direction = payload.direction === "down" ? 1 : -1;
    const swap = index + direction;
    if (swap < 0 || swap >= trophies.length) return;
    const other = trophies[swap];
    if (!other) return;
    trophies[index] = other;
    trophies[swap] = trophy;
    return;
  }
  const name = clip(payload.name, 80);
  if (name) trophy.name = name;
  if (payload.budget !== undefined) {
    trophy.budget = money(num(payload.budget, trophy.budget, 1, 5_000_000));
    trophy.netNeeded = money(trophy.budget / 0.3);
  }
  if (typeof payload.tier === "string") trophy.tier = clip(payload.tier, 60) || trophy.tier;
  if (payload.silhouette) trophy.silhouette = trophySilhouette(payload.silhouette);
}

function trophySilhouette(value: unknown): TrophySilhouette {
  return value === "rod" || value === "clubs" || value === "charter" || value === "trip" || value === "house" || value === "boat" || value === "car"
    ? value
    : "golf";
}

export function applyStatusUpdate(world: CombatWorld, body: Record<string, unknown>): CombatWorld {
  const next = structuredClone(world);
  if (Array.isArray(body.bots)) {
    for (const item of body.bots.slice(0, 10)) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      if (!isBotId(row.id)) continue;
      const bot = next.bots.find((entry) => entry.id === row.id);
      if (!bot) continue;
      if (row.status === "WORKING" || row.status === "NEEDS_YOU" || row.status === "REVIEW" || row.status === "BLOCKED" || row.status === "IDLE") {
        bot.status = row.status;
      }
      if (typeof row.task === "string") bot.task = clip(row.task, 180);
      if (typeof row.enemyId === "string" || row.enemyId === null) bot.enemyId = row.enemyId === null ? null : clip(row.enemyId, 64);
      if (isBuildingId(row.buildingId)) bot.buildingId = row.buildingId;
      bot.updatedAt = nowIso();
    }
  }
  if (Array.isArray(body.enemies)) {
    for (const item of body.enemies.slice(0, 40)) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const id = clip(row.id, 64);
      if (!id) continue;
      let enemy = next.enemies.find((entry) => entry.id === id);
      if (!enemy && typeof row.name === "string" && isBuildingId(row.buildingId)) {
        enemy = {
          id,
          name: clip(row.name, 120),
          kind: row.kind === "boss" || row.kind === "mirage" || row.kind === "open_loop" ? row.kind : "minion",
          buildingId: row.buildingId,
          botId: isBotId(row.botId) ? row.botId : null,
          hp: num(row.hp, 20, 0, 500),
          maxHp: num(row.maxHp, 20, 1, 500),
          status: "fighting",
          overdue: row.overdue === true,
          x: num(row.x, 20, 1, 76),
          y: num(row.y, 20, 1, 48),
          decision: sanitizeDecision(row.decision),
          ideaTitle: null,
          finishLine: typeof row.finishLine === "string" ? clip(row.finishLine, 180) : null,
        };
        next.enemies.push(enemy);
      }
      if (!enemy) continue;
      if (typeof row.hp === "number") enemy.hp = num(row.hp, enemy.hp, 0, enemy.maxHp);
      if (row.status === "fighting" || row.status === "needs_you" || row.status === "review" || row.status === "blocked" || row.status === "slain") {
        enemy.status = row.status;
      }
      if (typeof row.overdue === "boolean") enemy.overdue = row.overdue;
      if (row.decision) enemy.decision = sanitizeDecision(row.decision);
      if (typeof row.finishLine === "string") enemy.finishLine = clip(row.finishLine, 180);
      if (row.kind === "open_loop") enemy.kind = "open_loop";
    }
  }
  next.updatedAt = nowIso();
  return sanitizeCombat(next);
}
