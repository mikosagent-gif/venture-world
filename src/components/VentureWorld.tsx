"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GameEngine, type HudHint } from "@/game/engine";
import { playChime, unlockAudio } from "@/game/audio";
import { BUILDINGS } from "@/game/world";
import type { BuildingId } from "@/lib/state";
import { sanitizeState, seedState, type AppState } from "@/lib/state";
import {
  attackers,
  gearTier,
  levelFromXp,
  todayKey,
  type Bot,
  type CombatWorld,
  openLoops,
  FOCUS_DRAIN_AT,
  type DecisionVerb,
  type Enemy,
} from "@/lib/combat";
import {
  bossBoostActive,
  fundedPct,
  nearMisses,
  nextTrophy,
  PERKS,
  seasonProgress,
  SEASON_UNLOCKS,
  type ProfitSource,
  type TrophySilhouette,
} from "@/lib/rewards";
import { Interior } from "./Interior";

const LOCAL_KEY = "venture-world-state-v1";

type SyncInfo = { webhook: boolean; statusToken: boolean; webhookDelivery?: string };

type ActionResponse = {
  world: CombatWorld;
  message: string;
  xpGained: number;
  slainEnemyId: string | null;
  botId: string | null;
  levelUp: boolean;
  crit: number;
  lootLabel: string | null;
  chestsGranted: number;
  openedPerk: string | null;
  sync: SyncInfo;
  error?: string;
};

export function VentureWorld() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [state, setState] = useState<AppState>(seedState);
  const [combat, setCombat] = useState<CombatWorld | null>(null);
  const [sync, setSync] = useState<SyncInfo>({ webhook: false, statusToken: false });
  const [ready, setReady] = useState(false);
  const [saveLabel, setSaveLabel] = useState("Loading");
  const [hint, setHint] = useState<HudHint>({
    prompt: "WASD or arrows to walk · Shift to run · Click enemies or bots · E to strike, dispatch, or enter",
    nearBuilding: null,
    nearNpc: null,
    nearEnemy: null,
    dialogue: null,
  });
  const [inside, setInside] = useState<BuildingId | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [terminal, setTerminal] = useState<Enemy | null>(null);
  const [dispatchBot, setDispatchBot] = useState<Bot | null>(null);
  const [dispatchTask, setDispatchTask] = useState("");
  const [scoreboard, setScoreboard] = useState(false);
  const [arena, setArena] = useState<Enemy | null>(null);
  const [profitOpen, setProfitOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [profitAmount, setProfitAmount] = useState("1000");
  const [profitSource, setProfitSource] = useState<ProfitSource>("offer_quick");
  const [profitNote, setProfitNote] = useState("");
  const [reveal, setReveal] = useState<string | null>(null);
  const [revealSpin, setRevealSpin] = useState(false);
  const [critFlash, setCritFlash] = useState(false);
  const [trophyDraft, setTrophyDraft] = useState({ name: "", budget: "3000" });
  const [editingTrophy, setEditingTrophy] = useState<string | null>(null);
  const [tests, setTests] = useState<Record<string, boolean | null>>({
    focus: null,
    failure: null,
    floor: null,
    cooloff: null,
  });
  const saveTimer = useRef<number | null>(null);
  const stateRef = useRef(state);
  const combatRef = useRef(combat);
  stateRef.current = state;
  combatRef.current = combat;

  const persist = useCallback((next: AppState) => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    setSaveLabel("Saving");
    saveTimer.current = window.setTimeout(() => {
      void fetch("/api/state", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      })
        .then((res) => {
          if (!res.ok) throw new Error("save failed");
          setSaveLabel("Saved");
        })
        .catch(() => setSaveLabel("Saved on this device"));
    }, 350);
  }, []);

  const updateState = useCallback(
    (next: AppState) => {
      const clean = sanitizeState(next);
      setState(clean);
      persist(clean);
    },
    [persist],
  );

  const applyCombat = useCallback((world: CombatWorld) => {
    setCombat(world);
    engineRef.current?.setCombat(world);
  }, []);

  const refreshStatus = useCallback(async () => {
    const res = await fetch("/api/status");
    if (!res.ok) return;
    const data = (await res.json()) as { world: CombatWorld; sync: SyncInfo };
    applyCombat(data.world);
    setSync(data.sync);
  }, [applyCombat]);

  useEffect(() => {
    const cached = localStorage.getItem(LOCAL_KEY);
    if (cached) {
      try {
        setState(sanitizeState(JSON.parse(cached)));
      } catch {
        /* ignore bad cache */
      }
    }
    void fetch("/api/state")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("load failed"))))
      .then((data: { state: AppState }) => {
        const clean = sanitizeState(data.state);
        setState(clean);
        localStorage.setItem(LOCAL_KEY, JSON.stringify(clean));
        setSaveLabel("Saved");
        setReady(true);
      })
      .catch(() => {
        setSaveLabel("Saved on this device");
        setReady(true);
      });
    void refreshStatus();
    const poll = window.setInterval(() => {
      void refreshStatus();
    }, 7000);
    return () => window.clearInterval(poll);
  }, [refreshStatus]);

  const openEnemy = useCallback((enemy: Enemy) => {
    if (enemy.kind === "open_loop") {
      setTerminal(enemy);
      setArena(null);
      return;
    }
    if (enemy.kind === "mirage") {
      setArena(enemy);
      setTests({ focus: null, failure: null, floor: null, cooloff: null });
      setTerminal(null);
      return;
    }
    if (enemy.status === "needs_you" || enemy.status === "review" || enemy.decision) {
      setTerminal(enemy);
      setArena(null);
      return;
    }
    setToast(`${enemy.name} is still in the fight`);
  }, []);

  const openBot = useCallback((botId: string) => {
    const bot = combatRef.current?.bots.find((item) => item.id === botId) ?? null;
    const loop = bot?.enemyId
      ? combatRef.current?.enemies.find((enemy) => enemy.id === bot.enemyId && enemy.kind === "open_loop" && enemy.status !== "slain")
      : null;
    if (loop) {
      setTerminal(loop);
      setDispatchBot(null);
      if (bot) engineRef.current?.snapToBot(bot.id);
      return;
    }
    setDispatchBot(bot);
    setDispatchTask("");
    if (bot) engineRef.current?.snapToBot(bot.id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, {
      onHint: setHint,
      onEnter: (building) => {
        playChime("enter", stateRef.current.muted);
        if (building.id === "garage") setGarageOpen(true);
        else setInside(building.id);
      },
      onTalk: () => undefined,
      onEnemy: openEnemy,
      onBot: openBot,
    });
    engine.mini = miniRef.current;
    engineRef.current = engine;
    if (combatRef.current) engine.setCombat(combatRef.current);

    const fit = () => {
      engine.resize(window.innerWidth, window.innerHeight);
    };
    fit();
    engine.start();

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      unlockAudio();
      if (e.key === "Escape") {
        setInside(null);
        setTerminal(null);
        setDispatchBot(null);
        setScoreboard(false);
        setArena(null);
        setProfitOpen(false);
        setGarageOpen(false);
        setSeasonOpen(false);
        setReveal(null);
        setRevealSpin(false);
        return;
      }
      if (e.key === "e" || e.key === "E" || e.key === "Enter") {
        e.preventDefault();
        engine.interact();
        return;
      }
      engine.keyDown(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => engine.keyUp(e.key);
    const onClick = (e: MouseEvent) => {
      unlockAudio();
      engine.clickWorld(e.clientX, e.clientY);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      engine.zoomBy(e.deltaY > 0 ? 1.4 : -1.4);
    };

    window.addEventListener("resize", fit);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      engine.stop();
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [openBot, openEnemy]);

  useEffect(() => {
    engineRef.current?.setPaused(
      inside !== null ||
        editingName ||
        terminal !== null ||
        dispatchBot !== null ||
        scoreboard ||
        arena !== null ||
        profitOpen ||
        garageOpen ||
        seasonOpen ||
        reveal !== null,
    );
  }, [inside, editingName, terminal, dispatchBot, scoreboard, arena, profitOpen, garageOpen, seasonOpen, reveal]);

  useEffect(() => {
    if (!revealSpin) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      const perk = PERKS[tick % PERKS.length];
      if (perk) setReveal(perk.name);
    }, 90);
    return () => window.clearInterval(id);
  }, [revealSpin]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 2800);
    return () => window.clearTimeout(id);
  }, [banner]);

  const founder = combat ? levelFromXp(combat.founder.xp) : { level: 1, into: 0, need: 50 };
  const liveAttackers = combat ? attackers(combat) : [];
  const loops = combat ? openLoops(combat) : [];
  const activeBots = combat?.bots.filter((bot) => bot.status !== "IDLE") ?? [];
  const season = combat ? seasonProgress(combat.rewards.season) : { tier: 3, into: 12, need: 64 };
  const trophy = combat ? nextTrophy(combat.rewards) : null;
  const trophyPct = combat && trophy ? fundedPct(combat.rewards.vault.prizeVault, trophy.budget) : 0;
  const activeBoss =
    combat?.enemies
      .filter((enemy) => enemy.kind === "boss" && enemy.status !== "slain")
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? null;
  const bossHit = combat && bossBoostActive(combat.rewards.inventory) ? 56 : 28;
  const callouts = combat
    ? nearMisses({
        xpInto: founder.into,
        xpNeed: founder.need,
        level: founder.level,
        bossName: activeBoss?.name ?? null,
        bossHp: activeBoss?.hp ?? null,
        bossHit,
        netProfit: combat.rewards.vault.netProfit,
        prizeVault: combat.rewards.vault.prizeVault,
        nextTrophy: trophy,
      })
    : [];

  function enterBuilding(id: BuildingId) {
    const building = BUILDINGS.find((b) => b.id === id);
    if (!building) return;
    unlockAudio();
    playChime("enter", state.muted);
    engineRef.current?.teleport(building);
  }

  async function postAction(body: Record<string, unknown>) {
    const res = await fetch("/api/actions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as ActionResponse;
    if (!res.ok) throw new Error(data.error || "Action failed");
    applyCombat(data.world);
    setSync(data.sync);
    return data;
  }

  async function decide(enemy: Enemy, verb: DecisionVerb, choice: string) {
    try {
      const beforeBot = combat?.bots.find((bot) => bot.id === enemy.botId)?.level ?? 1;
      const data = await postAction({ type: "decision", enemyId: enemy.id, verb, choice });
      setTerminal(null);
      if (data.slainEnemyId) {
        const slain = combat?.enemies.find((item) => item.id === data.slainEnemyId) ?? enemy;
        engineRef.current?.finishingBlow(slain, data.botId);
        playChime(enemy.kind === "boss" ? "boss" : "hit", state.muted);
        playChime("xp", state.muted);
        setToast(`${data.message} · +${data.xpGained} XP${data.lootLabel ? ` · Loot: ${data.lootLabel}` : ""}`);
        if (data.crit > 1) {
          playChime("crit", state.muted);
          setCritFlash(true);
          setBanner(`CRITICAL HIT ×${data.crit}`);
          window.setTimeout(() => setCritFlash(false), 700);
        }
        if (enemy.kind === "boss") setBanner("Boss defeated");
      } else {
        playChime("quest", state.muted);
        setToast(data.message);
      }
      const afterBot = data.world.bots.find((bot) => bot.id === enemy.botId)?.level ?? beforeBot;
      if (data.levelUp) {
        playChime("level", state.muted);
        setBanner(`Commander Level ${levelFromXp(data.world.founder.xp).level}`);
      } else if (afterBot > beforeBot) {
        playChime("level", state.muted);
        setBanner(`${enemy.botId ? data.world.bots.find((b) => b.id === enemy.botId)?.name : "Bot"} Level ${afterBot}`);
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Decision failed");
    }
  }

  async function dispatch() {
    if (!dispatchBot || !dispatchTask.trim()) return;
    try {
      const data = await postAction({ type: "quick_dispatch", botId: dispatchBot.id, task: dispatchTask.trim() });
      setDispatchBot(null);
      setToast(data.message);
      playChime("quest", state.muted);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Dispatch failed");
    }
  }

  async function resolveIdea(kind: "idea_slay" | "idea_graduate") {
    if (!arena) return;
    try {
      const data = await postAction({ type: kind, enemyId: arena.id, tests });
      const slain = combat?.enemies.find((item) => item.id === arena.id) ?? arena;
      engineRef.current?.finishingBlow(slain, data.botId);
      playChime("kill", state.muted);
      playChime("xp", state.muted);
      setArena(null);
      setToast(`${data.message} · +${data.xpGained} XP${data.lootLabel ? ` · Loot: ${data.lootLabel}` : ""}`);
      if (data.crit > 1) {
        playChime("crit", state.muted);
        setCritFlash(true);
        setBanner(`CRITICAL HIT ×${data.crit}`);
        window.setTimeout(() => setCritFlash(false), 700);
      }
      if (data.levelUp) setBanner(`Commander Level ${levelFromXp(data.world.founder.xp).level}`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Arena failed");
    }
  }

  const testsAnswered = ["focus", "failure", "floor", "cooloff"].every((key) => tests[key] === true || tests[key] === false);
  const survivor = testsAnswered && ["focus", "failure", "floor", "cooloff"].every((key) => tests[key] === true);

  return (
    <div className={critFlash ? "world-shell crit-flash" : "world-shell"}>
      <canvas ref={canvasRef} className="world-canvas" />

      <header className="hud-left">
        <div className="brand-block">
          <span className="commander-badge">CMDR</span>
          {editingName ? (
            <input
              className="world-name-input"
              autoFocus
              maxLength={32}
              value={state.worldName}
              onChange={(e) => setState({ ...state, worldName: e.target.value.slice(0, 32) })}
              onBlur={() => {
                const worldName = stateRef.current.worldName.trim() || "Venture World";
                updateState({ ...stateRef.current, worldName });
                setEditingName(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
            />
          ) : (
            <button type="button" className="world-name" onClick={() => setEditingName(true)}>
              {state.worldName}
            </button>
          )}
        </div>
        <span className="save-pill">{ready ? saveLabel : "Opening world"}</span>
        {combat?.rewards.season.unlocked.includes(30) ? (
          <span className="save-pill">Season Champion</span>
        ) : combat?.rewards.season.unlocked.includes(20) ? (
          <span className="save-pill">First Cashflow</span>
        ) : null}
        <div className="meter" data-testid="fund-hp">
          <span>Fund Shield</span>
          <div className="bar hp">
            <i style={{ width: `${combat ? (combat.founder.fundHp / combat.founder.fundHpMax) * 100 : 86}%` }} />
          </div>
          <em>
            {combat?.founder.fundHp ?? 86}/{combat?.founder.fundHpMax ?? 100}
          </em>
        </div>
        <div className="meter" data-testid="loop-bars">
          <span>Level {founder.level}</span>
          <div className="bar">
            <i style={{ width: `${(founder.into / founder.need) * 100}%` }} />
          </div>
          <em>
            {founder.into}/{founder.need} XP
          </em>
        </div>
        <div className="vault-readout">
          <span>Profit Vault (30%)</span>
          <strong>${(combat?.rewards.vault.prizeVault ?? 0).toLocaleString()}</strong>
          <small>Net ${(combat?.rewards.vault.netProfit ?? 0).toLocaleString()}</small>
        </div>
        <button type="button" className="ghost hud-btn" data-testid="log-profit-open" onClick={() => setProfitOpen(true)}>
          Log Net Profit
        </button>
      </header>

      <div className="hud-center">
        <div className="objective-banner">
          <span>{activeBoss ? "RAID BOSS" : "OBJECTIVE"}</span>
          <strong>{activeBoss ? activeBoss.name : "Neutralize glitch entities"}</strong>
          <div className="bar boss">
            <i style={{ width: `${activeBoss ? (activeBoss.hp / activeBoss.maxHp) * 100 : 0}%` }} />
          </div>
          <em>{activeBoss ? `${Math.round(activeBoss.hp)} HP` : "Campus clear"}</em>
        </div>
        <div className="loop-pills">
          <button type="button" className="level-block season-btn" onClick={() => setSeasonOpen(true)}>
            <span>Season T{season.tier}</span>
            <div className="bar season">
              <i style={{ width: `${(season.into / season.need) * 100}%` }} />
            </div>
          </button>
          <button type="button" className="trophy-pill" data-testid="trophy-pill" onClick={() => setGarageOpen(true)}>
            {trophy ? `${trophy.name.split(" ")[0]} ${trophyPct}%` : "Trophy ladder"}
          </button>
          <span className={loops.length >= FOCUS_DRAIN_AT ? "open-loops-badge drain" : "open-loops-badge"} data-testid="open-loops-badge">
            Open Loops {loops.length}
            {loops.length >= FOCUS_DRAIN_AT ? " · Focus Drain" : ""}
          </span>
        </div>
      </div>

      <aside className="active-now squad-ticker" data-testid="active-now">
        <strong>Live Squad Ticker</strong>
        {activeBots.length === 0 && <span>All bots idle</span>}
        <div className="active-now-list">
          {activeBots.map((bot) => {
            const foe = bot.enemyId ? combat?.enemies.find((enemy) => enemy.id === bot.enemyId && enemy.status !== "slain") : null;
            const pct = foe ? Math.max(0, (foe.hp / foe.maxHp) * 100) : bot.status === "WORKING" ? 100 : bot.status === "REVIEW" ? 70 : 40;
            return (
              <button
                key={bot.id}
                type="button"
                title={`${bot.task} · ${ago(bot.updatedAt)}`}
                onClick={() => {
                  engineRef.current?.snapToBot(bot.id);
                  openBot(bot.id);
                }}
              >
                <b>
                  {bot.name} · {bot.className}
                </b>
                <span>
                  {bot.status}
                  {foe ? ` · ${Math.round(foe.hp)}/${foe.maxHp}` : ""}
                </span>
                <i className="squad-hp">
                  <em style={{ width: `${pct}%` }} />
                </i>
              </button>
            );
          })}
        </div>
        <small>
          {sync.webhook ? "Live bot sync on" : "Saved locally · connect webhook for live bot sync"}
          {liveAttackers.length > 0 ? " · Streak shield paused" : ""}
        </small>
      </aside>

      <aside className="minimap-wrap">
        <canvas ref={miniRef} width={168} height={108} />
        <span>Map</span>
        <details className="fast-travel">
          <summary>Travel</summary>
          <div className="travel-menu">
            {BUILDINGS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={(event) => {
                  enterBuilding(b.id);
                  event.currentTarget.closest("details")?.removeAttribute("open");
                }}
              >
                {b.short}
              </button>
            ))}
          </div>
        </details>
      </aside>

      {callouts.length > 0 && (
        <div className="near-miss" data-testid="near-miss">
          {callouts.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      )}

      <div className="prompt-bar">{hint.dialogue ? `${hint.dialogue.name}: ${hint.dialogue.quote}` : hint.prompt}</div>

      <nav className="action-bar">
        <button
          type="button"
          onClick={() => {
            void postAction({ type: "standup" })
              .then((data) => setToast(data.message))
              .catch((error: unknown) => setToast(error instanceof Error ? error.message : "Standup failed"));
          }}
        >
          <i>Q</i>
          Morning Standup
        </button>
        <button type="button" onClick={() => setGarageOpen(true)}>
          <i>E</i>
          Trophy Garage
        </button>
        <button type="button" onClick={() => setScoreboard(true)}>
          <i>C</i>
          Scoreboard
        </button>
        <button type="button" onClick={() => enterBuilding("lot")}>
          <i>A</i>
          Idea Arena
        </button>
        <button
          type="button"
          onClick={() => {
            const bot = activeBots[0] ?? combat?.bots[0];
            if (bot) openBot(bot.id);
          }}
        >
          <i>D</i>
          Quick-Dispatch
        </button>
        <button type="button" className="hud-btn" onClick={() => updateState({ ...state, muted: !state.muted })}>
          <i>S</i>
          {state.muted ? "Unmute" : "Mute"}
        </button>
      </nav>

      {inside && combat && (
        <Interior
          buildingId={inside}
          state={state}
          combat={combat}
          onClose={() => setInside(null)}
          onChange={updateState}
          onQuestDone={() => setToast("Quest noted")}
          onIdeaKilled={() => undefined}
          onTeleport={(id) => {
            setInside(null);
            enterBuilding(id);
          }}
          onStandup={async () => {
            const data = await postAction({ type: "standup" });
            setToast(data.message);
          }}
          onOpenEnemy={(enemy) => {
            setInside(null);
            openEnemy(enemy);
          }}
          onSpawnIdea={async (title) => {
            await postAction({ type: "idea_spawn", title });
          }}
          onSpawnLoop={async (title, finishLine) => {
            await postAction({ type: "open_loop_spawn", title, finishLine });
          }}
          onLogProfit={() => setProfitOpen(true)}
          onOpenGarage={() => {
            setInside(null);
            setGarageOpen(true);
          }}
        />
      )}

      {profitOpen && combat && (
        <div className="modal-backdrop" onClick={() => setProfitOpen(false)}>
          <section className="terminal" data-testid="log-profit" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Profit Vault</p>
            <h2>Log Net Profit</h2>
            <p>
              Net profit ${combat.rewards.vault.netProfit.toLocaleString()} · Prize Vault 30% $
              {combat.rewards.vault.prizeVault.toLocaleString()} · Fund reserve 70% $
              {combat.rewards.vault.reserve.toLocaleString()}
            </p>
            <label className="field">
              Real net profit
              <input value={profitAmount} inputMode="decimal" onChange={(e) => setProfitAmount(e.target.value)} />
            </label>
            <label className="field">
              Source
              <select value={profitSource} onChange={(e) => setProfitSource(e.target.value as ProfitSource)}>
                <option value="offer_quick">Offer Quick deal</option>
                <option value="trading">Topstep / trading payout</option>
                <option value="cashflow">Cashflow profit</option>
              </select>
            </label>
            <label className="field">
              Note
              <input value={profitNote} maxLength={140} onChange={(e) => setProfitNote(e.target.value)} />
            </label>
            <div className="chip-row">
              <button
                type="button"
                onClick={() => {
                  void postAction({
                    type: "log_profit",
                    amount: Number(profitAmount),
                    source: profitSource,
                    note: profitNote,
                  })
                    .then((data) => {
                      playChime("profit", state.muted);
                      setProfitOpen(false);
                      setToast(
                        data.chestsGranted > 0
                          ? `${data.message} · ${data.chestsGranted} Supply Chest ready`
                          : data.message,
                      );
                      if (data.chestsGranted > 0) setGarageOpen(true);
                    })
                    .catch((error: unknown) => setToast(error instanceof Error ? error.message : "Profit log failed"));
                }}
              >
                Log profit
              </button>
            </div>
          </section>
        </div>
      )}

      {garageOpen && combat && (
        <div className="modal-backdrop" onClick={() => setGarageOpen(false)}>
          <section className="terminal prize-ladder" data-testid="prize-ladder" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Glass Trophy Garage</p>
            <h2>Prize Ladder</h2>
            <p>
              Prize Vault ${combat.rewards.vault.prizeVault.toLocaleString()} · 30% of $
              {combat.rewards.vault.netProfit.toLocaleString()} net profit · Reserve $
              {combat.rewards.vault.reserve.toLocaleString()}
            </p>
            {combat.rewards.chests.unopened.length > 0 && (
              <div className="chest-ready" data-testid="supply-chest">
                <strong>
                  {combat.rewards.chests.unopened[0]?.kind === "epic" ? "Epic Boss Chest" : "Real-Life Supply Chest"} ready
                </strong>
                <button
                  type="button"
                  onClick={() => {
                    const chest = combat.rewards.chests.unopened[0];
                    if (!chest) return;
                    setRevealSpin(true);
                    setReveal("Rolling");
                    void postAction({ type: "open_chest", chestId: chest.id })
                      .then((data) => {
                        playChime("chest", state.muted);
                        window.setTimeout(() => {
                          setRevealSpin(false);
                          setReveal(data.openedPerk ?? "Recovery Day");
                        }, 1100);
                      })
                      .catch((error: unknown) => {
                        setRevealSpin(false);
                        setReveal(null);
                        setToast(error instanceof Error ? error.message : "Chest failed");
                      });
                  }}
                >
                  Crack chest
                </button>
              </div>
            )}
            {combat.rewards.loot.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const loot = combat.rewards.loot[0];
                  if (!loot) return;
                  void postAction({ type: "open_loot", lootId: loot.id }).then((data) => setToast(data.message));
                }}
              >
                Open loot: {combat.rewards.loot[0]?.label}
              </button>
            )}
            {combat.rewards.inventory.repairKits > 0 && (
              <button type="button" onClick={() => void postAction({ type: "use_repair_kit" }).then((data) => setToast(data.message))}>
                Use Campus Repair Kit ({combat.rewards.inventory.repairKits})
              </button>
            )}
            <div className="prize-list">
              {combat.rewards.trophies.map((item, index) => {
                const pct = fundedPct(combat.rewards.vault.prizeVault, item.budget);
                const lit = pct >= 100;
                return (
                  <article key={item.id} className={lit ? "prize lit" : "prize"}>
                    <TrophyMark kind={item.silhouette} lit={lit} />
                    <div>
                      <small>{item.tier}</small>
                      <strong>
                        {index + 1}. {item.name}
                      </strong>
                      <span>
                        Budget ${item.budget.toLocaleString()} · Net profit needed ${item.netNeeded.toLocaleString()}
                      </span>
                      <div className="bar">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                      <em>
                        {pct}% funded{item.claimed ? " · Claimed" : lit ? " · Unlocked" : ""}
                      </em>
                    </div>
                    <div className="chip-row">
                      <button type="button" className="chip" onClick={() => void postAction({ type: "trophy_reorder", trophyId: item.id, direction: "up" })}>
                        Up
                      </button>
                      <button type="button" className="chip" onClick={() => void postAction({ type: "trophy_reorder", trophyId: item.id, direction: "down" })}>
                        Down
                      </button>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => {
                          setEditingTrophy(item.id);
                          setTrophyDraft({ name: item.name, budget: String(item.budget) });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="chip good"
                        disabled={!lit || item.claimed}
                        onClick={() => void postAction({ type: "trophy_claim", trophyId: item.id }).then((data) => setToast(data.message))}
                      >
                        Claim
                      </button>
                    </div>
                    {editingTrophy === item.id && (
                      <div className="add-row">
                        <input value={trophyDraft.name} onChange={(e) => setTrophyDraft({ ...trophyDraft, name: e.target.value })} />
                        <input value={trophyDraft.budget} onChange={(e) => setTrophyDraft({ ...trophyDraft, budget: e.target.value })} />
                        <button
                          type="button"
                          onClick={() => {
                            void postAction({
                              type: "trophy_edit",
                              trophyId: item.id,
                              name: trophyDraft.name,
                              budget: Number(trophyDraft.budget),
                            }).then(() => setEditingTrophy(null));
                          }}
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            <div className="add-row">
              <input
                value={trophyDraft.name}
                placeholder="Add a trophy"
                onChange={(e) => setTrophyDraft({ ...trophyDraft, name: e.target.value })}
              />
              <input
                value={trophyDraft.budget}
                placeholder="Prize budget"
                onChange={(e) => setTrophyDraft({ ...trophyDraft, budget: e.target.value })}
              />
              <button
                type="button"
                onClick={() => {
                  void postAction({ type: "trophy_add", name: trophyDraft.name, budget: Number(trophyDraft.budget) }).then(() =>
                    setTrophyDraft({ name: "", budget: "3000" }),
                  );
                }}
              >
                Add trophy
              </button>
            </div>
          </section>
        </div>
      )}

      {seasonOpen && combat && (
        <div className="modal-backdrop" onClick={() => setSeasonOpen(false)}>
          <section className="terminal" data-testid="season-pass" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">{combat.rewards.season.name}</p>
            <h2>30-Day Venture Season Pass</h2>
            <p>
              Tier {season.tier} · {season.into}/{season.need} season XP · endowed start at Tier 3
            </p>
            <div className="season-track">
              {Array.from({ length: 30 }, (_, i) => i + 1).map((tier) => (
                <div key={tier} className={tier <= season.tier ? "season-tier on" : "season-tier"}>
                  <b>{tier}</b>
                  {SEASON_UNLOCKS[tier] ? <span>{SEASON_UNLOCKS[tier]}</span> : null}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {reveal && (
        <div className="modal-backdrop" onClick={() => setReveal(null)}>
          <section className="terminal chest-reveal" data-testid="chest-reveal" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Supply Chest</p>
            <div className={revealSpin ? "chest-slot spinning" : "chest-slot"}>{revealSpin ? "◆" : "★"}</div>
            <h2>{revealSpin ? "Cracking chest…" : reveal}</h2>
            <p>{revealSpin ? "The Profit Vault is rolling a real-life perk." : "Real-life perk unlocked from the Profit Vault."}</p>
            <button type="button" disabled={revealSpin} onClick={() => setReveal(null)}>
              Collect
            </button>
          </section>
        </div>
      )}

      {terminal && terminal.kind === "open_loop" && (
        <div className="modal-backdrop" onClick={() => setTerminal(null)}>
          <section className="terminal open-loop-terminal" data-testid="open-loop-terminal" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Open-Loop Wraith</p>
            <h2>{terminal.name}</h2>
            <p className="finish-line">Finish Line: {terminal.finishLine ?? "Trash it or Promote to a Project"}</p>
            <p>Exploratory research stays on the map until you close the loop.</p>
            <div className="chip-row">
              <button
                type="button"
                className="chip"
                onClick={() => {
                  void postAction({ type: "decision", enemyId: terminal.id, decision: "trash" })
                    .then((data) => {
                      setTerminal(null);
                      playChime(data.crit > 1 ? "crit" : "kill", state.muted);
                      playChime("xp", state.muted);
                      setToast(`${data.message} · +${data.xpGained} Discipline XP`);
                      if (data.crit > 1) {
                        setCritFlash(true);
                        setBanner(`CRITICAL HIT ×${data.crit}`);
                        window.setTimeout(() => setCritFlash(false), 700);
                      }
                    })
                    .catch((error: unknown) => setToast(error instanceof Error ? error.message : "Close loop failed"));
                }}
              >
                Trash / Close Loop
              </button>
              <button
                type="button"
                onClick={() => {
                  void postAction({ type: "decision", enemyId: terminal.id, decision: "promote" })
                    .then((data) => {
                      setTerminal(null);
                      playChime(data.crit > 1 ? "crit" : "quest", state.muted);
                      playChime("xp", state.muted);
                      setToast(`${data.message} · +${data.xpGained} Shipping + Discipline XP`);
                      if (data.crit > 1) {
                        setCritFlash(true);
                        setBanner(`CRITICAL HIT ×${data.crit}`);
                        window.setTimeout(() => setCritFlash(false), 700);
                      }
                    })
                    .catch((error: unknown) => setToast(error instanceof Error ? error.message : "Promote failed"));
                }}
              >
                Promote to Project
              </button>
            </div>
          </section>
        </div>
      )}

      {terminal && terminal.kind !== "open_loop" && (
        <div className="modal-backdrop" onClick={() => setTerminal(null)}>
          <section className="terminal" data-testid="decision-terminal" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Decision & Combat Terminal</p>
            <h2>{terminal.name}</h2>
            <p className="terminal-prompt">{terminal.decision?.prompt ?? "Commander strike ready."}</p>
            <div className="terminal-grid">
              <article>
                <h3>Data</h3>
                <ul>{(terminal.decision?.data ?? [terminal.name]).map((line) => <li key={line}>{line}</li>)}</ul>
              </article>
              <article>
                <h3>Benchmarks</h3>
                <ul>{(terminal.decision?.benchmarks ?? ["Real verified action"]).map((line) => <li key={line}>{line}</li>)}</ul>
              </article>
              <article>
                <h3>Tradeoffs</h3>
                <ul>{(terminal.decision?.tradeoffs ?? ["Approve, reject, or revise"]).map((line) => <li key={line}>{line}</li>)}</ul>
              </article>
            </div>
            <div className="chip-row">
              {(terminal.decision?.choices ?? [
                { id: "approve", label: "Approve", verb: "approve" as const },
                { id: "revise", label: "Revise", verb: "revise" as const },
                { id: "reject", label: "Reject", verb: "reject" as const },
              ]).map((choice) => (
                <button key={choice.id} type="button" onClick={() => void decide(terminal, choice.verb, choice.id)}>
                  {choice.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {dispatchBot && (
        <div className="modal-backdrop" onClick={() => setDispatchBot(null)}>
          <section className="terminal" data-testid="dispatch-panel" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Quick-Dispatch</p>
            <h2>
              {dispatchBot.name} · {dispatchBot.className}
            </h2>
            <p>
              Lv {dispatchBot.level} · {dispatchBot.kills} kills · Gear T{gearTier(dispatchBot.level)} · {dispatchBot.status}
            </p>
            <div className="bar">
              <i style={{ width: `${(levelFromXp(dispatchBot.xp).into / levelFromXp(dispatchBot.xp).need) * 100}%` }} />
            </div>
            <p className="speech-bubble">{dispatchBot.task || "Ready for orders."}</p>
            <label className="field">
              Type a task into the speech bubble
              <input
                value={dispatchTask}
                maxLength={140}
                placeholder="Dispatch a real task"
                onChange={(e) => setDispatchTask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void dispatch();
                }}
              />
            </label>
            <div className="chip-row">
              <button type="button" onClick={() => void dispatch()}>
                Dispatch
              </button>
              <button type="button" className="chip" onClick={() => setDispatchBot(null)}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {arena && (
        <div className="modal-backdrop" onClick={() => setArena(null)}>
          <section className="terminal idea-arena" data-testid="idea-arena" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Idea Invalidation Arena</p>
            <h2>{arena.name}</h2>
            <p>Run the 4 Hormozi tests. Slay the mirage, or graduate a survivor to Mikos.</p>
            <div className="tests">
              {[
                ["focus", "1. Focus Guard"],
                ["failure", "2. 90-Day Failure Mode"],
                ["floor", "3. $10k+/mo & $75+ Ecom AOV Floor"],
                ["cooloff", "4. 30-Day Cooling-Off"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={tests[key] === true ? "pass" : tests[key] === false ? "fail" : ""}
                  onClick={() =>
                    setTests((cur) => ({
                      ...cur,
                      [key]: cur[key] === null ? true : cur[key] === true ? false : null,
                    }))
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="chip-row">
              <button type="button" className="chip danger" disabled={!testsAnswered} onClick={() => void resolveIdea("idea_slay")}>
                Slay
              </button>
              <button type="button" className="chip good" disabled={!survivor} onClick={() => void resolveIdea("idea_graduate")}>
                Graduate to Mikos
              </button>
            </div>
          </section>
        </div>
      )}

      {scoreboard && combat && (
        <div className="modal-backdrop" onClick={() => setScoreboard(false)}>
          <section className="terminal scoreboard" data-testid="scoreboard" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">Scoreboard / Ledger</p>
            <h2>Founder Character Sheet</h2>
            <div className="stat-row">
              <div className="stat">
                <span>Revenue / Capital</span>
                <strong>{combat.founder.stats.revenue}</strong>
              </div>
              <div className="stat">
                <span>Shipping / Execution</span>
                <strong>{combat.founder.stats.shipping}</strong>
              </div>
              <div className="stat">
                <span>Deal Flow</span>
                <strong>{combat.founder.stats.dealflow}</strong>
              </div>
              <div className="stat">
                <span>Discipline</span>
                <strong>{combat.founder.stats.discipline}</strong>
              </div>
            </div>
            <p>
              Streak {combat.founder.streak} days · Last decision {combat.founder.lastDecisionDay ?? "none"} · Today {todayKey()}
            </p>
            <div className="ledger-grid">
              <Ledger title="This week" bucket={combat.week} streak={combat.founder.streak} hp={combat.founder.fundHp} />
              <Ledger title="All time" bucket={combat.ledger} streak={combat.founder.streak} hp={combat.founder.fundHp} />
            </div>
            <h3>Army Roster</h3>
            <table className="roster">
              <thead>
                <tr>
                  <th>Bot</th>
                  <th>Class</th>
                  <th>Lv</th>
                  <th>XP</th>
                  <th>Status</th>
                  <th>Kills</th>
                </tr>
              </thead>
              <tbody>
                {combat.bots.map((bot) => (
                  <tr key={bot.id}>
                    <td>{bot.name}</td>
                    <td>{bot.className}</td>
                    <td>{bot.level}</td>
                    <td>
                      {levelFromXp(bot.xp).into}/{levelFromXp(bot.xp).need}
                    </td>
                    <td>{bot.status}</td>
                    <td>{bot.kills}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {banner && <div className="banner">{banner}</div>}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function TrophyMark({ kind, lit }: { kind: TrophySilhouette; lit: boolean }) {
  return (
    <svg className={lit ? "silhouette lit" : "silhouette"} viewBox="0 0 46 46" aria-hidden="true">
      {kind === "car" ? (
        <>
          <rect x="6" y="18" width="34" height="10" rx="3" />
          <circle cx="14" cy="30" r="4" />
          <circle cx="32" cy="30" r="4" />
        </>
      ) : kind === "boat" || kind === "charter" ? (
        <>
          <path d="M6 24h34l-6 10H12z" />
          {kind === "charter" ? <path d="M23 24V10l10 10" /> : null}
        </>
      ) : kind === "rod" ? (
        <>
          <path d="M10 36 L34 10" />
          <circle cx="36" cy="10" r="3" />
        </>
      ) : kind === "clubs" || kind === "golf" ? (
        <>
          <path d="M18 36 L22 10 L32 14" />
          <ellipse cx="24" cy="36" rx="10" ry="3" />
        </>
      ) : kind === "house" ? (
        <>
          <path d="M8 22 L23 8 L38 22" />
          <rect x="12" y="22" width="22" height="16" />
        </>
      ) : (
        <path d="M6 34 L16 14 L24 26 L32 12 L40 34 Z" />
      )}
    </svg>
  );
}

function Ledger({
  title,
  bucket,
  streak,
  hp,
}: {
  title: string;
  bucket: CombatWorld["ledger"];
  streak: number;
  hp: number;
}) {
  return (
    <article className="station">
      <h3>{title}</h3>
      <p>Decisions Made · {bucket.decisions}</p>
      <p>Enemies Slain · {bucket.enemiesSlain}</p>
      <p>Ideas Slain · {bucket.ideasSlain}</p>
      <p>Bot Quests Shipped · {bucket.botQuestsShipped}</p>
      <p>Bosses Defeated · {bucket.bossesDefeated}</p>
      <p>Streak Days · {streak}</p>
      <p>Fund HP · {hp}</p>
    </article>
  );
}

function ago(iso: string): string {
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 60_000) return "updated just now";
  return `updated ${Math.max(1, Math.round(ms / 60_000))}m ago`;
}
