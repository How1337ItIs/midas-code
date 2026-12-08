import { isListedThreadLineage } from "@t3tools/contracts";
import type { AtomRegistry } from "effect/reactivity";

import { resolveBackgroundThreadRunStatus } from "../components/backgroundThreadAnnouncement";
import { liveShellEnvironmentIdsAtom } from "../state/shell";
import { environmentThreadShells } from "../state/threads";

export interface NativeArcadeReward {
  readonly id: string;
  readonly environmentId: string;
  readonly threadId: string;
  readonly runId: string;
  readonly title: string;
  readonly completedAt: string;
  readonly spins: 3;
  readonly xp: 75;
}

export function startNativeArcadeRewards(
  registry: AtomRegistry.AtomRegistry,
  onReward: (reward: NativeArcadeReward) => void,
): () => void {
  // Keep live observations through reconnects: cached activity cannot arm a reward,
  // and a first sighting of a completed run only establishes a baseline.
  const runs = new Map<string, "observed" | "settled">();
  let stopped = false;
  let pending = false;

  const update = () => {
    const threads = registry.get(environmentThreadShells.quietThreadShellsAtom);
    const liveEnvironmentIds = registry.get(liveShellEnvironmentIdsAtom);
    for (const thread of threads) {
      if (!liveEnvironmentIds.has(thread.environmentId)) continue;
      if (thread.archivedAt !== null || !isListedThreadLineage(thread.lineage)) continue;
      const run = thread.latestRun;
      if (run === null) continue;
      const id = `native-run:${JSON.stringify([thread.environmentId, thread.id, run.runId])}`;
      const before = runs.get(id);
      if (before === "settled") continue;
      if (thread.source.latestRunStopRequested === true) {
        runs.set(id, "settled");
        continue;
      }

      switch (run.status) {
        case "preparing":
        case "queued":
        case "starting":
        case "running":
        case "waiting":
          runs.set(id, "observed");
          break;
        case "completed": {
          if (before !== "observed") {
            runs.set(id, "settled");
            break;
          }
          if (resolveBackgroundThreadRunStatus(thread) !== "completed") break;
          const activeRunId = thread.runtime?.activeRunId ?? null;
          if (activeRunId !== null && activeRunId !== run.runId) {
            runs.set(id, "settled");
            break;
          }
          if (run.completedAt === null) break;
          runs.set(id, "settled");
          onReward({
            id,
            environmentId: thread.environmentId,
            threadId: thread.id,
            runId: run.runId,
            title: thread.title,
            completedAt: run.completedAt,
            spins: 3,
            xp: 75,
          });
          break;
        }
        default:
          runs.set(id, "settled");
      }
    }
  };

  // Both atoms derive from shell state. Wait for sibling invalidations so a new
  // cached projection cannot be paired with the preceding live status.
  const scheduleUpdate = () => {
    if (pending || stopped) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      if (!stopped) update();
    });
  };
  const unsubscribes = [
    registry.subscribe(environmentThreadShells.quietThreadShellsAtom, scheduleUpdate),
    registry.subscribe(liveShellEnvironmentIdsAtom, scheduleUpdate),
  ];
  update();
  return () => {
    stopped = true;
    for (const unsubscribe of unsubscribes) unsubscribe();
  };
}
