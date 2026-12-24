export type TrophySilhouette = "rod" | "clubs" | "charter" | "golf" | "trip" | "house" | "boat" | "car";

export type Trophy = {
  id: string;
  name: string;
  tier: string;
  budget: number;
  netNeeded: number;
  silhouette: TrophySilhouette;
  claimed: boolean;
};

export type ProfitSource = "offer_quick" | "trading" | "cashflow";

export type ProfitLog = {
  id: string;
  amount: number;
  source: ProfitSource;
  note: string;
  at: string;
};

export type ChestKind = "standard" | "epic";

export type SupplyChest = {
  id: string;
  kind: ChestKind;
  threshold: number;
};

export type OpenedChest = SupplyChest & {
  perkId: string;
  perkName: string;
  perkDetail: string;
  openedAt: string;
};

export type LootKind = "skin" | "repair" | "boss_boost";

export type LootDrop = {
  id: string;
  kind: LootKind;
  label: string;
};

export type Vault = {
  netProfit: number;
  prizeVault: number;
  reserve: number;
  logs: ProfitLog[];
};

export type SeasonState = {
  id: string;
  name: string;
  month: string;
  xp: number;
  tier: number;
  unlocked: number[];
};

export type Inventory = {
  repairKits: number;
  bossBoostUntil: string | null;
  skins: string[];
  equippedSkin: string | null;
};

export type RewardState = {
  vault: Vault;
  trophies: Trophy[];
  chests: { unopened: SupplyChest[]; opened: OpenedChest[] };
  inventory: Inventory;
  season: SeasonState;
  loot: LootDrop[];
};

export const PRIZE_SHARE = 0.3;
export const CHEST_EVERY = 1000;
export const EPIC_EVERY = 2000;

export const PERKS = [
  { id: "recovery", name: "Recovery Day", detail: "Massage, sauna, or cold plunge · $150–$300" },
  { id: "gear", name: "Gear Drop", detail: "Outdoor, tech, or golf gear upgrade · $150–$500" },
  { id: "style", name: "Style Drop", detail: "Clothes, sneakers, or cologne · $200–$500" },
  { id: "nyc", name: "NYC Night Out", detail: "Steakhouse or omakase · $250–$400" },
  { id: "event", name: "Live Event", detail: "NYC sports, concert, or comedy · $300–$600" },
] as const;

export const SEASON_UNLOCKS: Record<number, string> = {
  5: "Campus landmark: Victory Fountain glow",
  10: "Trophy statue on the plaza",
  15: "Rare bot aura skin",
  20: "Title: First Cashflow",
  25: "Campus landmark: Season banner",
  30: "Title: Season Champion",
};

const DEFAULT_TROPHIES: Omit<Trophy, "claimed">[] = [
  { id: "rod", name: "Saltwater Rod & Reel Arsenal", tier: "Tier 1 · Gear & Day Charters", budget: 3000, netNeeded: 10000, silhouette: "rod" },
  { id: "golf-set", name: "Custom-Fitted Full Golf Club Set", tier: "Tier 1 · Gear & Day Charters", budget: 3500, netNeeded: 11700, silhouette: "clubs" },
  { id: "charter", name: "Private Offshore Fishing Charter", tier: "Tier 1 · Gear & Day Charters", budget: 3500, netNeeded: 11700, silhouette: "charter" },
  { id: "pinehurst", name: "Pinehurst No. 2 & No. 4 Weekend", tier: "Tier 2 · Famous Mid-Tier Golf Trips", budget: 4500, netNeeded: 15000, silhouette: "golf" },
  { id: "kiawah", name: "Kiawah Island Ocean Course or Streamsong", tier: "Tier 2 · Famous Mid-Tier Golf Trips", budget: 5000, netNeeded: 16700, silhouette: "golf" },
  { id: "whistling", name: "Whistling Straits / Kohler", tier: "Tier 2 · Famous Mid-Tier Golf Trips", budget: 5500, netNeeded: 18300, silhouette: "golf" },
  { id: "bandon", name: "Bandon Dunes Golf Pilgrimage", tier: "Tier 2 · Famous Mid-Tier Golf Trips", budget: 7000, netNeeded: 23300, silhouette: "golf" },
  { id: "pebble", name: "Pebble Beach & Spyglass Hill", tier: "Tier 2 · Famous Mid-Tier Golf Trips", budget: 8000, netNeeded: 26700, silhouette: "golf" },
  { id: "cabot", name: "Cabot Cape Breton or Banff Springs", tier: "Tier 2 · Famous Mid-Tier Golf Trips", budget: 9000, netNeeded: 30000, silhouette: "golf" },
  { id: "deepsea", name: "Costa Rica or Bahamas Deep-Sea Fishing Trip", tier: "Tier 3 · Fishing, Ski & European Escapes", budget: 6000, netNeeded: 20000, silhouette: "charter" },
  { id: "amalfi", name: "Amalfi Coast or St. Barts Summer Escape", tier: "Tier 3 · Fishing, Ski & European Escapes", budget: 8000, netNeeded: 26700, silhouette: "trip" },
  { id: "aspen", name: "Aspen or Jackson Hole Ski Week", tier: "Tier 3 · Fishing, Ski & European Escapes", budget: 9000, netNeeded: 30000, silhouette: "trip" },
  { id: "alps", name: "Switzerland / Dolomites Alpine Outdoor Trip", tier: "Tier 3 · Fishing, Ski & European Escapes", budget: 14000, netNeeded: 46700, silhouette: "trip" },
  { id: "rental", name: "Month-Long Hamptons, Aspen, or Beach House Rental", tier: "Tier 4 · Lifestyle Milestone", budget: 25000, netNeeded: 83300, silhouette: "house" },
  { id: "boat", name: "Center Console Fishing Boat", tier: "Tier 5 · The Boat", budget: 125000, netNeeded: 416700, silhouette: "boat" },
  { id: "gt3", name: "Porsche 911 GT3 RS", tier: "Tier 6 · Endgame Trophy", budget: 350000, netNeeded: 1167000, silhouette: "car" },
];

export function monthKey(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
  }).format(now);
}

export function money(value: number): number {
  return Math.round(value * 100) / 100;
}

export function seedTrophies(): Trophy[] {
  return DEFAULT_TROPHIES.map((trophy) => ({ ...trophy, claimed: false }));
}

export function seedRewards(now = new Date()): RewardState {
  const month = monthKey(now);
  return {
    vault: { netProfit: 0, prizeVault: 0, reserve: 0, logs: [] },
    trophies: seedTrophies(),
    chests: { unopened: [], opened: [] },
    inventory: { repairKits: 0, bossBoostUntil: null, skins: [], equippedSkin: null },
    season: {
      id: `season-1-${month}`,
      name: "Season 1: First Cashflow",
      month,
      xp: 120,
      tier: 3,
      unlocked: [],
    },
    loot: [],
  };
}

export function seasonNeed(tier: number): number {
  return 40 + tier * 8;
}

export function seasonProgress(season: SeasonState): { tier: number; into: number; need: number } {
  let tier = 1;
  let remaining = Math.max(0, Math.floor(season.xp));
  while (tier < 30 && remaining >= seasonNeed(tier)) {
    remaining -= seasonNeed(tier);
    tier += 1;
  }
  return { tier, into: tier >= 30 ? seasonNeed(30) : remaining, need: seasonNeed(Math.min(30, tier)) };
}

export function fundedPct(prizeVault: number, budget: number): number {
  if (budget <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((prizeVault / budget) * 1000) / 10));
}

export function nextTrophy(rewards: RewardState): Trophy | null {
  return rewards.trophies.find((trophy) => !trophy.claimed) ?? rewards.trophies[rewards.trophies.length - 1] ?? null;
}

export function refreshVault(vault: Vault): Vault {
  const netProfit = money(Math.max(0, vault.netProfit));
  const prizeVault = money(netProfit * PRIZE_SHARE);
  return { ...vault, netProfit, prizeVault, reserve: money(netProfit - prizeVault) };
}

export function grantChests(rewards: RewardState): SupplyChest[] {
  const granted: SupplyChest[] = [];
  const owned = new Set([
    ...rewards.chests.unopened.map((chest) => chest.threshold),
    ...rewards.chests.opened.map((chest) => chest.threshold),
  ]);
  const milestones = Math.floor(rewards.vault.netProfit / CHEST_EVERY);
  for (let i = 1; i <= milestones; i++) {
    const threshold = i * CHEST_EVERY;
    if (owned.has(threshold)) continue;
    const chest: SupplyChest = {
      id: `chest-${threshold}`,
      kind: threshold % EPIC_EVERY === 0 ? "epic" : "standard",
      threshold,
    };
    rewards.chests.unopened.push(chest);
    granted.push(chest);
  }
  return granted;
}

export function rollPerk(kind: ChestKind): (typeof PERKS)[number] {
  if (kind === "epic") return PERKS[4];
  return PERKS[Math.floor(Math.random() * PERKS.length)] ?? PERKS[0];
}

export function rollCrit(): 1 | 2 | 3 {
  const roll = Math.random();
  if (roll < 0.12) return 3;
  if (roll < 0.38) return 2;
  return 1;
}

export function rollLoot(): LootDrop | null {
  if (Math.random() > 0.34) return null;
  const kinds: LootKind[] = ["skin", "repair", "boss_boost"];
  const kind = kinds[Math.floor(Math.random() * kinds.length)] ?? "repair";
  const label =
    kind === "skin" ? "Bot aura skin" : kind === "repair" ? "Campus Repair Kit" : "1-Hour 2× Boss Damage Boost";
  return { id: `loot-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`, kind, label };
}

export function addSeasonXp(season: SeasonState, amount: number): SeasonState {
  const next = { ...season, xp: season.xp + Math.max(0, amount), unlocked: [...season.unlocked] };
  const progress = seasonProgress(next);
  next.tier = progress.tier;
  for (const tier of [5, 10, 15, 20, 25, 30]) {
    if (next.tier >= tier && !next.unlocked.includes(tier)) next.unlocked.push(tier);
  }
  return next;
}

export function bossBoostActive(inventory: Inventory, now = Date.now()): boolean {
  if (!inventory.bossBoostUntil) return false;
  const until = Date.parse(inventory.bossBoostUntil);
  return Number.isFinite(until) && until > now;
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

export function sanitizeRewards(input: unknown): RewardState {
  const seed = seedRewards();
  if (!input || typeof input !== "object") return seed;
  const raw = input as Record<string, unknown>;
  const vaultRaw = raw.vault && typeof raw.vault === "object" ? (raw.vault as Record<string, unknown>) : {};
  const logs: ProfitLog[] = [];
  if (Array.isArray(vaultRaw.logs)) {
    for (const item of vaultRaw.logs.slice(0, 200)) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const source: ProfitSource = row.source === "trading" || row.source === "cashflow" ? row.source : "offer_quick";
      const amount = money(num(row.amount, 0, 0, 10_000_000));
      if (amount <= 0) continue;
      logs.push({
        id: clip(row.id, 40) || `profit-${logs.length}`,
        amount,
        source,
        note: clip(row.note, 140),
        at: typeof row.at === "string" ? row.at : new Date().toISOString(),
      });
    }
  }
  const logged = logs.reduce((sum, log) => sum + log.amount, 0);
  const vault = refreshVault({
    netProfit: money(num(vaultRaw.netProfit, logged, 0, 50_000_000)),
    prizeVault: 0,
    reserve: 0,
    logs,
  });

  const trophiesIn = Array.isArray(raw.trophies) ? raw.trophies : seed.trophies;
  const trophies: Trophy[] = [];
  for (const item of trophiesIn.slice(0, 40)) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const name = clip(row.name, 80);
    const id = clip(row.id, 40);
    if (!name || !id) continue;
    const silhouette: TrophySilhouette =
      row.silhouette === "rod" ||
      row.silhouette === "clubs" ||
      row.silhouette === "charter" ||
      row.silhouette === "golf" ||
      row.silhouette === "trip" ||
      row.silhouette === "house" ||
      row.silhouette === "boat" ||
      row.silhouette === "car"
        ? row.silhouette
        : "golf";
    trophies.push({
      id,
      name,
      tier: clip(row.tier, 60) || "Custom trophy",
      budget: money(num(row.budget, 1000, 1, 5_000_000)),
      netNeeded: money(num(row.netNeeded, 1000, 1, 20_000_000)),
      silhouette,
      claimed: row.claimed === true,
    });
  }

  const chestsRaw = raw.chests && typeof raw.chests === "object" ? (raw.chests as Record<string, unknown>) : {};
  const unopened: SupplyChest[] = [];
  const opened: OpenedChest[] = [];
  if (Array.isArray(chestsRaw.unopened)) {
    for (const item of chestsRaw.unopened.slice(0, 80)) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const threshold = num(row.threshold, 0, 0, 50_000_000);
      if (!threshold) continue;
      unopened.push({
        id: clip(row.id, 40) || `chest-${threshold}`,
        kind: row.kind === "epic" ? "epic" : "standard",
        threshold,
      });
    }
  }
  if (Array.isArray(chestsRaw.opened)) {
    for (const item of chestsRaw.opened.slice(0, 80)) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const threshold = num(row.threshold, 0, 0, 50_000_000);
      if (!threshold) continue;
      opened.push({
        id: clip(row.id, 40) || `chest-${threshold}`,
        kind: row.kind === "epic" ? "epic" : "standard",
        threshold,
        perkId: clip(row.perkId, 40) || "recovery",
        perkName: clip(row.perkName, 40) || "Recovery Day",
        perkDetail: clip(row.perkDetail, 80),
        openedAt: typeof row.openedAt === "string" ? row.openedAt : new Date().toISOString(),
      });
    }
  }

  const invRaw = raw.inventory && typeof raw.inventory === "object" ? (raw.inventory as Record<string, unknown>) : {};
  const seasonRaw = raw.season && typeof raw.season === "object" ? (raw.season as Record<string, unknown>) : {};
  const month = monthKey();
  let season: SeasonState = {
    id: clip(seasonRaw.id, 40) || seed.season.id,
    name: clip(seasonRaw.name, 60) || seed.season.name,
    month: typeof seasonRaw.month === "string" ? seasonRaw.month.slice(0, 7) : seed.season.month,
    xp: num(seasonRaw.xp, seed.season.xp, 0, 1_000_000),
    tier: num(seasonRaw.tier, seed.season.tier, 1, 30),
    unlocked: Array.isArray(seasonRaw.unlocked)
      ? seasonRaw.unlocked.filter((tier): tier is number => typeof tier === "number").slice(0, 6)
      : [],
  };
  if (season.month !== month) {
    season = { ...seed.season, month, id: `season-1-${month}` };
  } else {
    season = addSeasonXp({ ...season, xp: season.xp }, 0);
  }

  const loot: LootDrop[] = [];
  if (Array.isArray(raw.loot)) {
    for (const item of raw.loot.slice(0, 20)) {
      if (!item || typeof item !== "object") continue;
      const row = item as Record<string, unknown>;
      const kind: LootKind = row.kind === "skin" || row.kind === "boss_boost" ? row.kind : "repair";
      loot.push({ id: clip(row.id, 40) || `loot-${loot.length}`, kind, label: clip(row.label, 60) || kind });
    }
  }

  const rewards: RewardState = {
    vault,
    trophies: trophies.length > 0 ? trophies : seed.trophies,
    chests: { unopened, opened },
    inventory: {
      repairKits: num(invRaw.repairKits, 0, 0, 99),
      bossBoostUntil: typeof invRaw.bossBoostUntil === "string" ? invRaw.bossBoostUntil : null,
      skins: Array.isArray(invRaw.skins) ? invRaw.skins.filter((skin): skin is string => typeof skin === "string").slice(0, 12) : [],
      equippedSkin: typeof invRaw.equippedSkin === "string" ? clip(invRaw.equippedSkin, 40) : null,
    },
    season,
    loot,
  };
  grantChests(rewards);
  return rewards;
}

export type NearMissInput = {
  xpInto: number;
  xpNeed: number;
  level: number;
  bossName: string | null;
  bossHp: number | null;
  bossHit: number;
  netProfit: number;
  prizeVault: number;
  nextTrophy: Trophy | null;
};

export function nearMisses(input: NearMissInput): string[] {
  const lines: string[] = [];
  const xpLeft = Math.max(0, input.xpNeed - input.xpInto);
  if (xpLeft > 0 && xpLeft <= 50) lines.push(`${xpLeft} XP to Level ${input.level + 1}!`);
  if (input.bossName && input.bossHp !== null && input.bossHp > 0) {
    const hits = Math.ceil(input.bossHp / Math.max(1, input.bossHit));
    if (hits <= 2) lines.push(`${hits} hit${hits === 1 ? "" : "s"} left to crack ${input.bossName} shield!`);
  }
  const chestLeft = money(CHEST_EVERY - (input.netProfit % CHEST_EVERY || CHEST_EVERY));
  if (input.netProfit % CHEST_EVERY !== 0 && chestLeft <= 400) {
    lines.push(`$${chestLeft.toLocaleString()} net profit away from next Real-Life Supply Chest!`);
  } else if (input.netProfit === 0) {
    lines.push(`$${CHEST_EVERY.toLocaleString()} net profit away from next Real-Life Supply Chest!`);
  }
  if (input.nextTrophy) {
    const left = money(Math.max(0, input.nextTrophy.budget - input.prizeVault));
    if (left > 0 && left <= input.nextTrophy.budget * 0.25) {
      lines.push(`$${left.toLocaleString()} Prize Vault away from ${input.nextTrophy.name}!`);
    }
  }
  return lines.slice(0, 3);
}
