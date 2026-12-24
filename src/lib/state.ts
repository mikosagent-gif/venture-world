export const BUILDING_IDS = [
  "hq",
  "offer",
  "trading",
  "cashflow",
  "brand",
  "pink",
  "moon",
  "lot",
  "garage",
] as const;

export type BuildingId = (typeof BUILDING_IDS)[number];

export type Quest = {
  id: string;
  buildingId: BuildingId;
  title: string;
  notes: string;
  done: boolean;
};

export type IdeaStatus = "open" | "parked" | "killed" | "survived";

export type IdeaTests = {
  focus: boolean | null;
  failure: boolean | null;
  floor: boolean | null;
  cooloff: boolean | null;
};

export type Idea = {
  id: string;
  title: string;
  notes: string;
  status: IdeaStatus;
  tests: IdeaTests;
  createdAt: string;
};

export type AppState = {
  worldName: string;
  muted: boolean;
  tradingNotes: string;
  dailyFocus: string;
  quests: Quest[];
  ideas: Idea[];
};

export const XP_PER_QUEST = 25;
export const XP_PER_KILL = 15;
export const XP_PER_SURVIVE = 40;
export const XP_PER_LEVEL = 100;

const MAX_QUESTS = 200;
const MAX_IDEAS = 80;

export function isBuildingId(value: unknown): value is BuildingId {
  return typeof value === "string" && (BUILDING_IDS as readonly string[]).includes(value);
}

export function seedState(): AppState {
  return {
    worldName: "Venture World",
    muted: false,
    tradingNotes: "",
    dailyFocus: "Protect Offer Quick launch. Trade the plan.",
    quests: [
      q("seed-hq-1", "hq", "Rank this week's cash moves", "Offer Quick first, then the trading desk."),
      q("seed-hq-2", "hq", "Clear one open quest in every building", ""),
      q("seed-offer-1", "offer", "Approve Wave 1 Meta creatives", "4 locked angles. $5,000/mo. Jan 1 deadline."),
      q("seed-offer-2", "offer", "Ship the GoHighLevel landing page", "Written form only. No sales calls."),
      q("seed-offer-3", "offer", "Confirm Smartlead 4 sending addresses", ""),
      q("seed-offer-4", "offer", "Review Data Sniper's daily county list", "Pre-foreclosure and probate."),
      q("seed-trade-1", "trading", "Mark NOGP, SPY, and QQQ levels", ""),
      q("seed-trade-2", "trading", "Write today's Topstep focus", "Rules first. Size second."),
      q("seed-cash-1", "cashflow", "Pick 1–2 high-AOV winners to deep-test", "Hard floor: $75+ ecom AOV."),
      q("seed-brand-1", "brand", "Run the Only-We test on one offer", ""),
      q("seed-pink-1", "pink", "Hold Pink St launch until the offer date is set", "Fair Cash Offer, no-call."),
      q("seed-moon-1", "moon", "Revisit the outdoor 5–19 year thesis", ""),
      q("seed-lot-1", "lot", "Dump one shiny idea and run the 4 kill tests", ""),
    ],
    ideas: [],
  };
}

function q(id: string, buildingId: BuildingId, title: string, notes: string): Quest {
  return { id, buildingId, title, notes, done: false };
}

export function fundXp(state: AppState): number {
  const questXp = state.quests.filter((quest) => quest.done).length * XP_PER_QUEST;
  const ideaXp = state.ideas.reduce((sum, idea) => {
    if (idea.status === "killed") return sum + XP_PER_KILL;
    if (idea.status === "survived") return sum + XP_PER_SURVIVE;
    return sum;
  }, 0);
  return questXp + ideaXp;
}

export function fundLevel(xp: number): { level: number; into: number; need: number } {
  return {
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    into: xp % XP_PER_LEVEL,
    need: XP_PER_LEVEL,
  };
}

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function clipMultiline(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n/g, "\n").slice(0, max);
}

function asBool(value: unknown): boolean {
  return value === true;
}

function asTest(value: unknown): boolean | null {
  if (value === true) return true;
  if (value === false) return false;
  return null;
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sanitizeState(input: unknown): AppState {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const seed = seedState();
  const worldName = clip(raw.worldName, 32) || seed.worldName;
  const questsIn = Array.isArray(raw.quests) ? raw.quests.slice(0, MAX_QUESTS) : seed.quests;
  const ideasIn = Array.isArray(raw.ideas) ? raw.ideas.slice(0, MAX_IDEAS) : [];

  const quests: Quest[] = [];
  const seenQuest = new Set<string>();
  for (const item of questsIn) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    if (!isBuildingId(row.buildingId)) continue;
    const title = clip(row.title, 120);
    if (!title) continue;
    let id = clip(row.id, 64) || newId("quest");
    if (seenQuest.has(id)) id = newId("quest");
    seenQuest.add(id);
    quests.push({
      id,
      buildingId: row.buildingId,
      title,
      notes: clipMultiline(row.notes, 2000),
      done: asBool(row.done),
    });
  }

  const ideas: Idea[] = [];
  const seenIdea = new Set<string>();
  for (const item of ideasIn) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const title = clip(row.title, 120);
    if (!title) continue;
    let id = clip(row.id, 64) || newId("idea");
    if (seenIdea.has(id)) id = newId("idea");
    seenIdea.add(id);
    const status: IdeaStatus =
      row.status === "parked" || row.status === "killed" || row.status === "survived" ? row.status : "open";
    const testsRaw = row.tests && typeof row.tests === "object" ? (row.tests as Record<string, unknown>) : {};
    ideas.push({
      id,
      title,
      notes: clipMultiline(row.notes, 2000),
      status,
      tests: {
        focus: asTest(testsRaw.focus),
        failure: asTest(testsRaw.failure),
        floor: asTest(testsRaw.floor),
        cooloff: asTest(testsRaw.cooloff),
      },
      createdAt: typeof row.createdAt === "string" ? row.createdAt.slice(0, 40) : new Date().toISOString(),
    });
  }

  return {
    worldName,
    muted: asBool(raw.muted),
    tradingNotes: clipMultiline(raw.tradingNotes, 4000),
    dailyFocus: clip(raw.dailyFocus, 160),
    quests: quests.length > 0 ? quests : seed.quests,
    ideas,
  };
}

export function makeId(prefix: string): string {
  return newId(prefix);
}
