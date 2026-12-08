import type { NativeArcadeReward } from "./nativeRewards";
import {
  COLLECTIBLES,
  openingBoard,
  resolveSpin,
  type CasinoBoard,
  type CollectibleId,
  type SpinOutcome,
} from "./casinoEngine";

const STORAGE_KEY = "midas-code.casino.v1";
const LOCK_KEY = "midas-code.casino-wallet";

type RewardReceipt = Pick<
  NativeArcadeReward,
  "id" | "title" | "completedAt" | "environmentId" | "threadId"
>;
export type CasinoProgress = {
  coins: number;
  spins: number;
  freeSpins: number;
  heat: number;
  feverSpins: number;
  totalSpins: number;
  totalWon: number;
  bestWin: number;
  completedRuns: number;
  xp: number;
  combo: number;
  loot: CollectibleId[];
  awardedRunIds: string[];
  recentRewards: RewardReceipt[];
};
export type CasinoPreferences = { sound: boolean; reducedMotion: boolean; maxEffects: boolean };
type SavedCasino = { progress: CasinoProgress; preferences: CasinoPreferences };
type CasinoRound = {
  id: number;
  coins: number;
  freeSpins: number;
  jackpot: boolean;
  showcase: boolean;
  collectible: CollectibleId | null;
  duplicate: boolean;
  expanded: boolean;
};
export type CasinoSnapshot = SavedCasino & {
  open: boolean;
  auto: boolean;
  phase: "idle" | "spinning" | "tumbling";
  board: CasinoBoard;
  winningCells: string[];
  tumble: number;
  round: CasinoRound | null;
  celebration: CasinoRound | null;
  awardToast: RewardReceipt | null;
  persistent: boolean;
};
export type CasinoEffect = {
  kind: "spin" | "reel" | "win" | "jackpot" | "reward" | "drop";
  strength: number;
};

export function initialCasinoProgress(): CasinoProgress {
  return {
    coins: 1280,
    spins: 12,
    freeSpins: 0,
    heat: 0,
    feverSpins: 0,
    totalSpins: 0,
    totalWon: 0,
    bestWin: 0,
    completedRuns: 0,
    xp: 0,
    combo: 0,
    loot: [],
    awardedRunIds: [],
    recentRewards: [],
  };
}

export function applyNativeRunReward(
  progress: CasinoProgress,
  reward: NativeArcadeReward,
): CasinoProgress {
  if (progress.awardedRunIds.includes(reward.id)) return progress;
  return {
    ...progress,
    spins: progress.spins + reward.spins,
    completedRuns: progress.completedRuns + 1,
    xp: progress.xp + reward.xp,
    awardedRunIds: [...progress.awardedRunIds, reward.id],
    recentRewards: [
      {
        id: reward.id,
        title: reward.title,
        completedAt: reward.completedAt,
        environmentId: reward.environmentId,
        threadId: reward.threadId,
      },
      ...progress.recentRewards,
    ].slice(0, 12),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function readSaved(fallback: SavedCasino): SavedCasino {
  if (typeof window === "undefined") return fallback;
  let parsed: unknown;
  try {
    parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return fallback;
  }
  if (!isRecord(parsed) || !isRecord(parsed.progress) || !isRecord(parsed.preferences))
    return fallback;
  const p = parsed.progress;
  const defaults = initialCasinoProgress();
  const progress = { ...defaults };
  for (const key of [
    "coins",
    "spins",
    "freeSpins",
    "heat",
    "feverSpins",
    "totalSpins",
    "totalWon",
    "bestWin",
    "completedRuns",
    "xp",
    "combo",
  ] as const)
    progress[key] = safeNumber(p[key], defaults[key]);
  progress.heat = Math.min(100, progress.heat);
  progress.feverSpins = Math.min(5, progress.feverSpins);
  progress.loot = Array.isArray(p.loot)
    ? p.loot.filter((id): id is CollectibleId => COLLECTIBLES.some((item) => item.id === id))
    : [];
  progress.awardedRunIds = Array.isArray(p.awardedRunIds)
    ? p.awardedRunIds.filter((id): id is string => typeof id === "string")
    : [];
  progress.recentRewards = Array.isArray(p.recentRewards)
    ? p.recentRewards
        .flatMap((item): RewardReceipt[] =>
          isRecord(item) &&
          typeof item.id === "string" &&
          typeof item.title === "string" &&
          typeof item.completedAt === "string" &&
          typeof item.environmentId === "string" &&
          typeof item.threadId === "string"
            ? [
                {
                  id: item.id,
                  title: item.title,
                  completedAt: item.completedAt,
                  environmentId: item.environmentId,
                  threadId: item.threadId,
                },
              ]
            : [],
        )
        .slice(0, 12)
    : [];
  const prefs = parsed.preferences;
  return {
    progress,
    preferences: {
      sound: prefs.sound === true,
      reducedMotion:
        typeof prefs.reducedMotion === "boolean"
          ? prefs.reducedMotion
          : fallback.preferences.reducedMotion,
      maxEffects: prefs.maxEffects !== false,
    },
  };
}

const defaults: SavedCasino = {
  progress: initialCasinoProgress(),
  preferences: {
    sound: false,
    reducedMotion:
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    maxEffects: true,
  },
};
let snapshot: CasinoSnapshot = {
  ...readSaved(defaults),
  open: false,
  auto: false,
  phase: "idle",
  board: openingBoard(),
  winningCells: [],
  tumble: 1,
  round: null,
  celebration: null,
  awardToast: null,
  persistent: true,
};
const listeners = new Set<() => void>();
const effectListeners = new Set<(effect: CasinoEffect) => void>();
let roundId = 0;
let animationTimer: ReturnType<typeof setTimeout> | undefined;
let autoTimer: ReturnType<typeof setTimeout> | undefined;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let observingStorage = false;

function update(partial: Partial<CasinoSnapshot>) {
  snapshot = { ...snapshot, ...partial };
  for (const listener of listeners) listener();
}

function emitEffect(kind: CasinoEffect["kind"], strength = 1) {
  for (const listener of effectListeners) listener({ kind, strength });
}

function save(next: SavedCasino) {
  let persistent = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    persistent = false;
  }
  update({ ...next, persistent });
}

function transact<T>(change: (saved: SavedCasino) => { saved: SavedCasino; value: T }): Promise<T> {
  const commit = () => {
    const current = snapshot.persistent
      ? readSaved(snapshot)
      : { progress: snapshot.progress, preferences: snapshot.preferences };
    const result = change(current);
    if (result.saved !== current) save(result.saved);
    else update(current);
    return result.value;
  };
  if (typeof navigator !== "undefined" && navigator.locks)
    return navigator.locks.request(LOCK_KEY, commit);
  return Promise.resolve(commit());
}

export function getCasinoSnapshot() {
  return snapshot;
}

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY) update(readSaved(snapshot));
}

function onVisibility() {
  if (document.hidden) setCasinoAuto(false);
}

export function subscribeCasino(listener: () => void) {
  listeners.add(listener);
  if (!observingStorage && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisibility);
    observingStorage = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && observingStorage) {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisibility);
      observingStorage = false;
    }
  };
}

export function subscribeCasinoEffects(listener: (effect: CasinoEffect) => void) {
  effectListeners.add(listener);
  return () => {
    effectListeners.delete(listener);
  };
}

export function awardNativeRun(reward: NativeArcadeReward) {
  void transact((saved) => {
    const progress = applyNativeRunReward(saved.progress, reward);
    return {
      saved: progress === saved.progress ? saved : { ...saved, progress },
      value: progress !== saved.progress,
    };
  })
    .then((awarded) => {
      if (!awarded) return;
      clearTimeout(toastTimer);
      update({
        awardToast: {
          id: reward.id,
          title: reward.title,
          completedAt: reward.completedAt,
          environmentId: reward.environmentId,
          threadId: reward.threadId,
        },
      });
      emitEffect("reward");
      toastTimer = setTimeout(() => update({ awardToast: null }), 6500);
    })
    .catch(() => undefined);
}

export function dismissCasinoReward() {
  clearTimeout(toastTimer);
  update({ awardToast: null });
}
export function openCasino() {
  update({ open: true });
}
export function closeCasino() {
  setCasinoAuto(false);
  update({ open: false, celebration: null });
}
export function dismissCasinoCelebration() {
  update({ celebration: null });
}

export function setCasinoPreference<K extends keyof CasinoPreferences>(
  key: K,
  value: CasinoPreferences[K],
) {
  void transact((saved) => ({
    saved: { ...saved, preferences: { ...saved.preferences, [key]: value } },
    value: undefined,
  })).catch(() => undefined);
}

export function setCasinoAuto(enabled: boolean) {
  clearTimeout(autoTimer);
  update({ auto: enabled && snapshot.open && !document.hidden });
  if (snapshot.auto && snapshot.phase === "idle" && !snapshot.celebration) void spinCasino();
}

function finishSpin(outcome: SpinOutcome, round: CasinoRound) {
  const finalFrame = outcome.frames.at(-1);
  update({
    phase: "idle",
    ...(finalFrame ? { board: finalFrame.board, winningCells: finalFrame.result.cells } : {}),
    round,
    celebration: round.jackpot ? round : null,
  });
  if (round.jackpot) {
    setCasinoAuto(false);
    emitEffect("jackpot", 3);
  } else if (round.coins > 0) emitEffect("win", round.coins >= 1000 ? 2 : 1);
  if (round.collectible) emitEffect("drop");
  if (
    snapshot.auto &&
    snapshot.open &&
    !document.hidden &&
    snapshot.progress.spins + snapshot.progress.freeSpins > 0
  )
    autoTimer = setTimeout(() => {
      void spinCasino();
    }, 1700);
  else if (snapshot.auto && snapshot.progress.spins + snapshot.progress.freeSpins === 0)
    setCasinoAuto(false);
}

function showSpinFrame(outcome: SpinOutcome, round: CasinoRound, index: number) {
  const frame = outcome.frames[index];
  if (!frame) {
    finishSpin(outcome, round);
    return;
  }
  update({
    phase: index === 0 ? "spinning" : "tumbling",
    board: frame.board,
    winningCells: frame.result.cells,
    tumble: frame.tumble,
  });
  emitEffect("reel");
  if (index + 1 < outcome.frames.length)
    animationTimer = setTimeout(
      () => showSpinFrame(outcome, round, index + 1),
      snapshot.preferences.reducedMotion ? 150 : 900,
    );
  else finishSpin(outcome, round);
}

export function settleCasinoProgress(
  progress: CasinoProgress,
  outcome: SpinOutcome,
): { progress: CasinoProgress; duplicate: boolean } {
  const fever = progress.feverSpins > 0;
  const totalSpins = progress.totalSpins + 1;
  const duplicate = outcome.collectible !== null && progress.loot.includes(outcome.collectible);
  const heat = fever
    ? progress.feverSpins === 1
      ? 0
      : 100
    : Math.min(100, progress.heat + 12 + (outcome.coins > 0 ? 8 : 0));
  return {
    duplicate,
    progress: {
      ...progress,
      spins: progress.spins - (progress.freeSpins > 0 ? 0 : 1),
      freeSpins: progress.freeSpins - (progress.freeSpins > 0 ? 1 : 0) + outcome.freeSpins,
      coins: progress.coins + outcome.coins + (duplicate ? 150 : 0),
      totalSpins,
      totalWon: progress.totalWon + outcome.coins,
      bestWin: Math.max(progress.bestWin, outcome.coins),
      combo: outcome.coins > 0 ? progress.combo + 1 : 0,
      xp:
        progress.xp +
        10 +
        (outcome.coins > 0 ? 15 : 0) +
        (outcome.collectible ? (duplicate ? 20 : 50) : 0),
      heat,
      feverSpins: fever ? progress.feverSpins - 1 : heat === 100 ? 5 : 0,
      loot:
        outcome.collectible && !duplicate ? [...progress.loot, outcome.collectible] : progress.loot,
    },
  };
}

export async function spinCasino(showcase = false) {
  if (snapshot.phase !== "idle" || snapshot.celebration) return;
  if (!showcase && snapshot.progress.spins + snapshot.progress.freeSpins === 0) return;
  clearTimeout(animationTimer);
  clearTimeout(autoTimer);
  update({ phase: "spinning", winningCells: [], round: null, tumble: 1 });
  const resolved = await transact<{ outcome: SpinOutcome; duplicate: boolean } | null>((saved) => {
    const progress = saved.progress;
    if (!showcase && progress.spins + progress.freeSpins === 0) return { saved, value: null };
    const outcome = resolveSpin({
      welcome: progress.totalSpins === 0,
      showcase,
      fever: !showcase && progress.feverSpins > 0,
      drop: (progress.totalSpins + 1) % 5 === 0,
    });
    const settled = showcase
      ? { progress, duplicate: false }
      : settleCasinoProgress(progress, outcome);
    return {
      saved: showcase ? saved : { ...saved, progress: settled.progress },
      value: { outcome, duplicate: settled.duplicate },
    };
  }).catch(() => null);
  if (!resolved) {
    update({ phase: "idle", auto: false });
    return;
  }
  const { outcome, duplicate } = resolved;
  const round: CasinoRound = {
    id: ++roundId,
    coins: outcome.coins,
    freeSpins: outcome.freeSpins,
    jackpot: outcome.jackpot,
    showcase,
    collectible: outcome.collectible,
    duplicate,
    expanded: outcome.expanded,
  };
  emitEffect("spin");
  animationTimer = setTimeout(
    () => showSpinFrame(outcome, round, 0),
    snapshot.preferences.reducedMotion ? 240 : 1650,
  );
}
