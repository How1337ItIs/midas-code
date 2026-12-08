import {
  presentThreadShell,
  type EnvironmentThreadShell,
} from "@t3tools/client-runtime/state/shell";
import {
  EnvironmentId,
  RunId,
  ThreadId,
  type OrchestrationV2ThreadShell,
} from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";
import { AtomRegistry } from "effect/reactivity";
import { describe, expect, it, vi } from "vite-plus/test";

import { makeThreadProjectionFixture } from "../test-fixtures";
import { startNativeArcadeRewards, type NativeArcadeReward } from "./nativeRewards";

const inputs = await vi.hoisted(async () => {
  const { Atom } = await import("effect/reactivity");
  const frame = Atom.make<{
    readonly threads: readonly EnvironmentThreadShell[];
    readonly live: ReadonlySet<EnvironmentId>;
  }>({ threads: [], live: new Set<EnvironmentId>() });
  return {
    frame,
    threads: Atom.make((get) => get(frame).threads),
    live: Atom.make((get) => get(frame).live),
  };
});

vi.mock("../state/threads", () => ({
  environmentThreadShells: { quietThreadShellsAtom: inputs.threads },
}));
vi.mock("../state/shell", () => ({ liveShellEnvironmentIdsAtom: inputs.live }));

const LOCAL = EnvironmentId.make("local");
const REMOTE = EnvironmentId.make("remote");
const COMPLETED_AT = "2026-12-08T12:00:00.000Z";

function shell(
  runId: string,
  status: OrchestrationV2ThreadShell["status"],
  changes: Partial<OrchestrationV2ThreadShell> = {},
  environmentId = LOCAL,
): EnvironmentThreadShell {
  return presentThreadShell(environmentId, {
    ...makeThreadProjectionFixture().thread,
    id: ThreadId.make(`thread-${runId}`),
    title: `Run ${runId}`,
    latestRunId: RunId.make(runId),
    latestRunCompletedAt: status === "completed" ? DateTime.makeUnsafe(COMPLETED_AT) : null,
    activeRunId: status === "running" ? RunId.make(runId) : null,
    status,
    pendingRuntimeRequest: null,
    latestVisibleMessage: null,
    latestUserMessageAt: null,
    hasActionableProposedPlan: false,
    itemCount: 0,
    visibleItemCount: 0,
    ...changes,
  });
}

function setup(
  initialThreads: readonly EnvironmentThreadShell[],
  initialLive: readonly EnvironmentId[] = [LOCAL],
) {
  const registry = AtomRegistry.make();
  const rewards: NativeArcadeReward[] = [];
  const frame = (
    threads: readonly EnvironmentThreadShell[],
    live: readonly EnvironmentId[] = [LOCAL],
  ) => {
    registry.set(inputs.frame, { threads, live: new Set(live) });
    return Promise.resolve();
  };
  registry.set(inputs.frame, { threads: initialThreads, live: new Set(initialLive) });
  const stop = startNativeArcadeRewards(registry, (reward) => rewards.push(reward));
  return {
    frame,
    rewards,
    [Symbol.dispose]() {
      stop();
      registry.dispose();
    },
  };
}

describe("native arcade rewards", () => {
  it("ignores cached activity and old completions while preserving a live run across reconnect", async () => {
    using harness = setup([shell("cached", "running")], []);
    await harness.frame([shell("cached", "completed")], []);
    await harness.frame([shell("cached", "completed")]);
    expect(harness.rewards).toEqual([]);

    await harness.frame([shell("current", "running")]);
    await harness.frame([shell("current", "completed"), shell("unseen", "completed")], []);
    expect(harness.rewards).toEqual([]);
    await harness.frame([shell("current", "completed"), shell("unseen", "completed")]);
    expect(harness.rewards).toMatchObject([
      {
        environmentId: LOCAL,
        threadId: "thread-current",
        runId: "current",
        title: "Run current",
        completedAt: COMPLETED_AT,
        spins: 3,
        xp: 75,
      },
    ]);

    await harness.frame([], []);
    await harness.frame([shell("current", "completed", { title: "Renamed" })]);
    await harness.frame([shell("current", "running")]);
    await harness.frame([shell("current", "completed")]);
    expect(harness.rewards).toHaveLength(1);
  });

  it("keeps the same run and thread identifiers separate in different environments", async () => {
    using harness = setup(
      [shell("same", "running"), shell("same", "running", {}, REMOTE)],
      [LOCAL, REMOTE],
    );
    await harness.frame(
      [shell("same", "completed"), shell("same", "completed", {}, REMOTE)],
      [LOCAL, REMOTE],
    );
    expect(harness.rewards.map((reward) => reward.environmentId)).toEqual([LOCAL, REMOTE]);
    expect(new Set(harness.rewards.map((reward) => reward.id)).size).toBe(2);
  });

  it("waits for native completion and excludes stopped, failed, and superseded runs", async () => {
    using harness = setup(
      ["awaited", "monitor", "stopped", "failed", "queued"].map((id) => shell(id, "running")),
    );
    const monitor = shell("monitor", "completed", {
      latestRunBackgroundWake: true,
      pendingBackgroundTasks: [{ taskId: "watch", kind: "monitor" }],
    });
    const rejected = [
      shell("stopped", "completed", { latestRunStopRequested: true }),
      shell("failed", "failed"),
      shell("queued", "completed", { activeRunId: RunId.make("other-working-run") }),
    ];
    await harness.frame([
      shell("awaited", "completed", {
        pendingBackgroundTasks: [{ taskId: "command", kind: "command", awaited: true }],
      }),
      monitor,
      ...rejected,
    ]);
    expect(harness.rewards).toEqual([]);

    await harness.frame([
      shell("awaited", "completed", { latestRunCompletedAt: null }),
      monitor,
      ...rejected,
    ]);
    expect(harness.rewards).toEqual([]);

    await harness.frame([shell("awaited", "completed"), monitor, ...rejected]);
    expect(harness.rewards.map((reward) => reward.runId)).toEqual(["awaited"]);
    await harness.frame([
      shell("awaited", "completed"),
      shell("monitor", "completed", { latestRunBackgroundWake: true }),
      ...rejected,
    ]);
    expect(harness.rewards.map((reward) => reward.runId)).toEqual(["awaited", "monitor"]);
  });
});
