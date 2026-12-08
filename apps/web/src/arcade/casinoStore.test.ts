import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import type { NativeArcadeReward } from "./nativeRewards";
import type { SpinOutcome } from "./casinoEngine";

const reward: NativeArcadeReward = {
  id: "native-run:environment:thread:run-1",
  environmentId: "environment",
  threadId: "thread",
  runId: "run-1",
  title: "Finish the real provider turn",
  completedAt: "2026-12-08T12:00:00.000Z",
  spins: 3,
  xp: 75,
};

const outcome: SpinOutcome = {
  frames: [],
  coins: 250,
  freeSpins: 3,
  jackpot: false,
  expanded: false,
  collectible: "duck",
};

let storage: Map<string, string>;
let lockQueue: Promise<unknown>;

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  storage = new Map();
  lockQueue = Promise.resolve();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    matchMedia: () => ({ matches: false }),
  });
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("navigator", {
    locks: {
      request: (_name: string, commit: () => unknown) => {
        const pending = lockQueue.then(commit);
        lockQueue = pending.then(() => undefined);
        return pending;
      },
    },
  });
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Midas wallet", () => {
  it("keeps replayed native completions idempotent without mutating the prior wallet", async () => {
    const { initialCasinoProgress, applyNativeRunReward } = await import("./casinoStore");
    const initial = initialCasinoProgress();
    const awarded = applyNativeRunReward(initial, reward);
    expect(initial.spins).toBe(12);
    expect(awarded.spins).toBe(15);
    expect(awarded.xp).toBe(75);
    expect(awarded.completedRuns).toBe(1);
    expect(awarded.recentRewards[0]?.title).toBe(reward.title);
    expect(applyNativeRunReward(awarded, reward)).toBe(awarded);
  });

  it("persists native-run receipts across reloads and concurrent duplicate notifications", async () => {
    const first = await import("./casinoStore");
    first.awardNativeRun(reward);
    first.awardNativeRun(reward);
    await lockQueue;
    expect(first.getCasinoSnapshot().progress.spins).toBe(15);
    expect(first.getCasinoSnapshot().progress.completedRuns).toBe(1);

    vi.resetModules();
    const reloaded = await import("./casinoStore");
    reloaded.awardNativeRun(reward);
    await lockQueue;
    expect(reloaded.getCasinoSnapshot().progress.spins).toBe(15);
    expect(reloaded.getCasinoSnapshot().progress.completedRuns).toBe(1);
    expect(reloaded.getCasinoSnapshot().progress.awardedRunIds).toEqual([reward.id]);
  });

  it("spends a free spin before a regular spin and settles duplicate collectibles once", async () => {
    const { initialCasinoProgress, settleCasinoProgress } = await import("./casinoStore");
    const initial = { ...initialCasinoProgress(), freeSpins: 2, loot: ["duck" as const] };
    const settled = settleCasinoProgress(initial, outcome);
    expect(settled.duplicate).toBe(true);
    expect(settled.progress.spins).toBe(12);
    expect(settled.progress.freeSpins).toBe(4);
    expect(settled.progress.coins).toBe(1280 + 250 + 150);
    expect(settled.progress.totalSpins).toBe(1);
    expect(settled.progress.loot).toEqual(["duck"]);
    expect(initial.freeSpins).toBe(2);
  });

  it("settles only one rapid double-click and leaves the wallet untouched by showcase", async () => {
    const store = await import("./casinoStore");
    await Promise.all([store.spinCasino(), store.spinCasino()]);
    expect(store.getCasinoSnapshot().progress.totalSpins).toBe(1);
    expect(store.getCasinoSnapshot().progress.spins).toBe(11);
    await vi.runAllTimersAsync();
    store.dismissCasinoCelebration();
    const before = JSON.stringify(store.getCasinoSnapshot().progress);
    const persistedBefore = storage.get("midas-code.casino.v1");
    await store.spinCasino(true);
    await vi.runAllTimersAsync();
    expect(store.getCasinoSnapshot().round?.showcase).toBe(true);
    expect(store.getCasinoSnapshot().round?.jackpot).toBe(true);
    expect(JSON.stringify(store.getCasinoSnapshot().progress)).toBe(before);
    expect(storage.get("midas-code.casino.v1")).toBe(persistedBefore);
  });
});
