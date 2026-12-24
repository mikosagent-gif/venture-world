"use client";

import { useState } from "react";
import type { AppState, BuildingId, Quest } from "@/lib/state";
import { makeId } from "@/lib/state";
import { dailyQuests, levelFromXp, type CombatWorld, type Enemy } from "@/lib/combat";
import { BUILDINGS } from "@/game/world";

const PORTFOLIO = [
  { rank: 1, name: "Offer Quick", speed: "Days", note: "Ads, email, county data. Jan 1 launch." },
  { rank: 2, name: "Trading Floor", speed: "Daily", note: "NOGP, SPY/QQQ, Topstep, Robinhood." },
  { rank: 3, name: "Pink St. House", speed: "Weeks", note: "Fair Cash Offer. Parked until launch date." },
  { rank: 4, name: "Cashflow Lab", speed: "This quarter", note: "12 Treg winners. Pick 1–2 to deep-test." },
  { rank: 5, name: "Brand Studio", speed: "Enabler", note: "Only-We test and distinctive assets." },
  { rank: 6, name: "Moonshots", speed: "Years", note: "Outdoor 5–19 thesis and long bets." },
];

const WINNERS = [
  { name: "Filtered Showerhead", price: "$139 + $34/qtr refills", hot: true },
  { name: "Red Light LED Mask", price: "$219", hot: true },
  { name: "Ultrasonic Retainer Cleaner", price: "$109 + $18/mo tablets", hot: true },
  { name: "Hydrogen Water Bottle", price: "$149", hot: true },
  { name: "Microcurrent Kit", price: "$139 + $29 gel", hot: true },
  { name: "AI Search Visibility SaaS", price: "SaaS", hot: false },
  { name: "Ad-Swipe SaaS", price: "SaaS", hot: false },
  { name: "B2B Email Warmup SaaS", price: "SaaS", hot: false },
  { name: "High-ticket affiliate comparison", price: "Affiliate", hot: false },
  { name: "Nano-hydroxyapatite toothpaste tablets", price: "Validated", hot: false },
  { name: "AI UGC video ad generator", price: "Validated", hot: false },
  { name: "Portable power station site", price: "Plan", hot: false },
];

type Props = {
  buildingId: BuildingId;
  state: AppState;
  combat: CombatWorld;
  onClose: () => void;
  onChange: (next: AppState) => void;
  onQuestDone: () => void;
  onIdeaKilled: () => void;
  onTeleport: (id: BuildingId) => void;
  onStandup: () => Promise<void>;
  onOpenEnemy: (enemy: Enemy) => void;
  onSpawnIdea: (title: string) => Promise<void>;
  onSpawnLoop: (title: string, finishLine: string) => Promise<void>;
  onLogProfit: () => void;
  onOpenGarage: () => void;
};

export function Interior({
  buildingId,
  state,
  combat,
  onClose,
  onChange,
  onQuestDone,
  onTeleport,
  onStandup,
  onOpenEnemy,
  onSpawnIdea,
  onSpawnLoop,
  onLogProfit,
  onOpenGarage,
}: Props) {
  const building = BUILDINGS.find((b) => b.id === buildingId);
  const quests = state.quests.filter((q) => q.buildingId === buildingId);
  const level = levelFromXp(combat.founder.xp);
  const openQuests = dailyQuests(combat);

  return (
    <div className="interior-backdrop" onClick={onClose}>
      <section
        className="interior"
        style={{ ["--accent" as string]: building?.roof ?? "#f0c14a" }}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="interior-head">
          <div>
            <p className="eyebrow">{building?.sign}</p>
            <h2>{building?.name}</h2>
          </div>
          <button className="ghost" onClick={onClose} type="button">
            Close
          </button>
        </header>

        {buildingId === "hq" && (
          <div className="stack">
            <div className="stat-row">
              <div className="stat">
                <span>Fund Level</span>
                <strong>{level.level}</strong>
              </div>
              <div className="stat grow">
                <span>
                  XP {level.into}/{level.need}
                </span>
                <div className="bar">
                  <i style={{ width: `${(level.into / level.need) * 100}%` }} />
                </div>
              </div>
              <div className="stat">
                <span>Open quests</span>
                <strong>{openQuests.length}</strong>
              </div>
            </div>
            <h3>Profit Vault</h3>
            <p>
              Net profit ${combat.rewards.vault.netProfit.toLocaleString()} · Prize Vault 30% $
              {combat.rewards.vault.prizeVault.toLocaleString()} · Fund reserve 70% $
              {combat.rewards.vault.reserve.toLocaleString()}
            </p>
            <div className="chip-row">
              <button type="button" onClick={onLogProfit}>
                Log Net Profit
              </button>
              <button type="button" className="chip" onClick={onOpenGarage}>
                Open Trophy Garage
              </button>
            </div>
            <h3>3-Minute Morning Standup</h3>
            <p>Mikos posts 3 Daily Quests from the real queue. Clear all 3 for a ×1.5 XP Combo.</p>
            <button type="button" onClick={() => void onStandup()}>
              Start standup
            </button>
            <ul className="mini-quests">
              {openQuests.map((enemy) => (
                <li key={enemy.id}>
                  <span>{BUILDINGS.find((b) => b.id === enemy.buildingId)?.short}</span>
                  <button type="button" className="chip" onClick={() => onOpenEnemy(enemy)}>
                    {enemy.name}
                  </button>
                </li>
              ))}
            </ul>
            <h3>Speed to cash</h3>
            <ol className="rank-list">
              {PORTFOLIO.map((row) => (
                <li key={row.name}>
                  <b>{row.rank}</b>
                  <div>
                    <strong>{row.name}</strong>
                    <span>{row.note}</span>
                  </div>
                  <em>{row.speed}</em>
                </li>
              ))}
            </ol>
            <h3>Jump anywhere</h3>
            <div className="chip-row">
              {BUILDINGS.map((b) => (
                <button key={b.id} type="button" className="chip" onClick={() => onTeleport(b.id)}>
                  {b.short}
                </button>
              ))}
            </div>
          </div>
        )}

        {buildingId === "offer" && (
          <div className="cards-3">
            <article className="station">
              <p className="eyebrow">Meta Ads · Mettie</p>
              <h3>Now: Wave 1 creatives built</h3>
              <p>Next: GoHighLevel landing page. $5,000/mo. Jan 1 deadline. 4 locked angles.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Email · Mary</p>
              <h3>Now: Smartlead 4 addresses ready</h3>
              <p>Next: warm GoHighLevel lane first. Cold lane stays optional.</p>
            </article>
            <article className="station">
              <p className="eyebrow">OfferQuick Data · Data Sniper</p>
              <h3>Now: daily county sniper list</h3>
              <p>Next: pre-foreclosure and probate only. No spray lists.</p>
            </article>
          </div>
        )}

        {buildingId === "trading" && (
          <div className="stack">
            <div className="cards-3">
              <article className="station">
                <p className="eyebrow">Noggie</p>
                <h3>NOGP desk</h3>
                <p>Equities book. Size small until the level holds.</p>
              </article>
              <article className="station">
                <p className="eyebrow">Mike</p>
                <h3>SPY / QQQ levels</h3>
                <p>Macro bias before any new ticket.</p>
              </article>
              <article className="station">
                <p className="eyebrow">Finnie</p>
                <h3>Topstep + Robinhood</h3>
                <p>Futures rules on Topstep. Swing book on Robinhood.</p>
              </article>
            </div>
            <label className="field">
              Daily focus
              <input
                value={state.dailyFocus}
                maxLength={160}
                onChange={(e) => onChange({ ...state, dailyFocus: e.target.value })}
              />
            </label>
            <label className="field">
              Trading notes
              <textarea
                rows={5}
                value={state.tradingNotes}
                onChange={(e) => onChange({ ...state, tradingNotes: e.target.value })}
                placeholder="Levels, bias, what you will not do today."
              />
            </label>
          </div>
        )}

        {buildingId === "cashflow" && (
          <div className="stack">
            <div className="rule-banner">Hard rule: ecom AOV must be $75+</div>
            <div className="winner-grid">
              {WINNERS.map((w) => (
                <article key={w.name} className={w.hot ? "winner hot" : "winner"}>
                  <strong>{w.name}</strong>
                  <span>{w.price}</span>
                </article>
              ))}
            </div>
          </div>
        )}

        {buildingId === "brand" && (
          <div className="cards-3">
            <article className="station">
              <p className="eyebrow">Positioning</p>
              <h3>Only-We test</h3>
              <p>If a rival can say the same line, rewrite it.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Naming</p>
              <h3>Metaphor first</h3>
              <p>Name the picture, then the product.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Assets</p>
              <h3>Fame × Uniqueness</h3>
              <p>Keep a machine-readable brand kit per company.</p>
            </article>
          </div>
        )}

        {buildingId === "pink" && (
          <div className="cards-3">
            <article className="station">
              <p className="eyebrow">Now</p>
              <h3>Parked until launch date</h3>
              <p>Free 3-screen tool: address, 5 taps, 4-option report.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Offer</p>
              <h3>Fair Cash Offer</h3>
              <p>No-call cash-offer request. Written only.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Next</p>
              <h3>Close MVP gaps</h3>
              <p>Stay, Fix and List, List As-Is, Fair Cash Offer.</p>
            </article>
          </div>
        )}

        {buildingId === "moon" && (
          <MoonshotLoops combat={combat} onOpenEnemy={onOpenEnemy} onSpawnLoop={onSpawnLoop} />
        )}

        {buildingId === "moon" && (
          <div className="cards-3">
            <article className="station">
              <p className="eyebrow">Thesis</p>
              <h3>Outdoor activities, ages 5–19</h3>
              <p>Long asymmetric bet. Not this quarter’s cash.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Rule</p>
              <h3>One moonshot at a time</h3>
              <p>Park the rest on the Idea Lot.</p>
            </article>
            <article className="station">
              <p className="eyebrow">Next</p>
              <h3>Write the 5-year picture</h3>
              <p>Who pays, why now, what would kill it.</p>
            </article>
          </div>
        )}

        {buildingId === "lot" && <IdeaArena combat={combat} onOpenEnemy={onOpenEnemy} onSpawnIdea={onSpawnIdea} />}

        {buildingId === "garage" && (
          <div className="stack">
            <p>The Prize Ladder lives in the Glass Trophy Garage.</p>
            <button type="button" onClick={onOpenGarage}>
              Open Prize Ladder
            </button>
          </div>
        )}

        <QuestBoard
          buildingId={buildingId}
          quests={quests}
          state={state}
          onChange={onChange}
          onQuestDone={onQuestDone}
        />
      </section>
    </div>
  );
}

function QuestBoard({
  buildingId,
  quests,
  state,
  onChange,
  onQuestDone,
}: {
  buildingId: BuildingId;
  quests: Quest[];
  state: AppState;
  onChange: (next: AppState) => void;
  onQuestDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  function addQuest() {
    const clean = title.trim();
    if (!clean) return;
    onChange({
      ...state,
      quests: [...state.quests, { id: makeId("quest"), buildingId, title: clean, notes: "", done: false }],
    });
    setTitle("");
  }

  function patch(id: string, partial: Partial<Quest>) {
    onChange({
      ...state,
      quests: state.quests.map((q) => (q.id === id ? { ...q, ...partial } : q)),
    });
  }

  return (
    <div className="quests">
      <h3>Quests</h3>
      <div className="add-row">
        <input
          value={title}
          maxLength={120}
          placeholder="Add a quest"
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") addQuest();
          }}
        />
        <button type="button" onClick={addQuest}>
          Add
        </button>
      </div>
      <ul>
        {quests.map((quest) => (
          <li key={quest.id} className={quest.done ? "done" : ""}>
            <label>
              <input
                type="checkbox"
                checked={quest.done}
                onChange={() => {
                  patch(quest.id, { done: !quest.done });
                  if (!quest.done) onQuestDone();
                }}
              />
              <span>{quest.title}</span>
            </label>
            <button type="button" className="ghost" onClick={() => setEditing(editing === quest.id ? null : quest.id)}>
              Notes
            </button>
            {editing === quest.id && (
              <textarea
                rows={3}
                value={quest.notes}
                onChange={(e) => patch(quest.id, { notes: e.target.value })}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MoonshotLoops({
  combat,
  onOpenEnemy,
  onSpawnLoop,
}: {
  combat: CombatWorld;
  onOpenEnemy: (enemy: Enemy) => void;
  onSpawnLoop: (title: string, finishLine: string) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [finishLine, setFinishLine] = useState("Learn the industry → Trash it or Promote to a Project");
  const loops = combat.enemies.filter((enemy) => enemy.kind === "open_loop" && enemy.status !== "slain");

  async function addLoop() {
    const clean = title.trim();
    if (!clean) return;
    await onSpawnLoop(clean, finishLine.trim());
    setTitle("");
  }

  return (
    <div className="stack">
      <div className="rule-banner">Open loops stay on the map until you Trash / Close Loop or Promote to Project.</div>
      <div className="add-row">
        <input value={title} maxLength={80} placeholder="New research loop" onChange={(e) => setTitle(e.target.value)} />
        <input value={finishLine} maxLength={180} placeholder="Established Finish Line" onChange={(e) => setFinishLine(e.target.value)} />
        <button type="button" onClick={() => void addLoop()}>
          Open loop
        </button>
      </div>
      <div className="idea-list">
        {loops.map((enemy) => (
          <article key={enemy.id} className="idea open">
            <header>
              <strong>{enemy.name}</strong>
              <em>open loop</em>
            </header>
            <p>Finish Line: {enemy.finishLine}</p>
            <button type="button" onClick={() => onOpenEnemy(enemy)}>
              Close or promote
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

function IdeaArena({
  combat,
  onOpenEnemy,
  onSpawnIdea,
}: {
  combat: CombatWorld;
  onOpenEnemy: (enemy: Enemy) => void;
  onSpawnIdea: (title: string) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const mirages = combat.enemies.filter((enemy) => enemy.kind === "mirage" && enemy.status !== "slain");

  async function addIdea() {
    const clean = title.trim();
    if (!clean) return;
    await onSpawnIdea(clean);
    setTitle("");
  }

  return (
    <div className="stack">
      <div className="rule-banner">Idea Invalidation Arena. Mirages must survive 4 Hormozi tests, or they get slain.</div>
      <div className="add-row">
        <input
          value={title}
          maxLength={120}
          placeholder="New shiny-object idea"
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void addIdea();
          }}
        />
        <button type="button" onClick={() => void addIdea()}>
          Spawn mirage
        </button>
      </div>
      <div className="idea-list">
        {mirages.map((enemy) => (
          <article key={enemy.id} className="idea open">
            <header>
              <strong>{enemy.name}</strong>
              <em>mirage</em>
            </header>
            <button type="button" onClick={() => onOpenEnemy(enemy)}>
              Run 4 Hormozi tests
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
