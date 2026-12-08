/* oxlint-disable shadcn/no-arbitrary-values -- The user requested a sculpted casino art treatment: jewel colors, metallic bevels and light glows intentionally use the original cabinet palette rather than generic application theme colors. */
/* oxlint-disable shadcn/no-unknown-classes -- These feature-local font and finite animation classes are defined in the imported casino.css, not the global Tailwind stylesheet. */
import { T, Var, useGT } from "gt-react";
import { CoinsIcon, CrownIcon, StarIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { Button } from "~/components/ui/button";

import { CasinoCabinet } from "./CasinoCabinet";
import { createCasinoEffects } from "./casinoEffects";
import {
  closeCasino,
  dismissCasinoReward,
  getCasinoSnapshot,
  openCasino,
  subscribeCasino,
  subscribeCasinoEffects,
} from "./casinoStore";

import "./casino.css";

/** One native, optional cabinet over the existing T3 workspace; the composer stays in T3. */
export function CasinoDock() {
  const gt = useGT();
  const state = useSyncExternalStore(subscribeCasino, getCasinoSnapshot, getCasinoSnapshot);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const workspaceCanvasRef = useRef<HTMLCanvasElement>(null);
  const cabinetCanvasRef = useRef<HTMLCanvasElement>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Synchronize the native dialog's top-layer API with the external casino store.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (state.open && !dialog.open) dialog.showModal();
    else if (!state.open && dialog.open) dialog.close();
  }, [state.open]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Canvas particles are an imperative external renderer, subscribed to finite casino events and destroyed on cleanup.
  useEffect(() => {
    const workspaceCanvas = workspaceCanvasRef.current;
    const cabinetCanvas = cabinetCanvasRef.current;
    if (!workspaceCanvas || !cabinetCanvas) return;
    const workspace = createCasinoEffects(workspaceCanvas, state.preferences.reducedMotion);
    const cabinet = createCasinoEffects(cabinetCanvas, state.preferences.reducedMotion);
    const unsubscribe = subscribeCasinoEffects((effect) => {
      const current = getCasinoSnapshot();
      (current.open ? cabinet : workspace).burst(effect, current.preferences);
    });
    return () => {
      unsubscribe();
      workspace.destroy();
      cabinet.destroy();
    };
  }, [state.preferences.reducedMotion]);

  return (
    <div className="contents" data-midas-reduced={state.preferences.reducedMotion}>
      <canvas
        ref={workspaceCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[99] h-dvh w-screen"
      />
      <div className="fixed right-5 top-[calc(var(--native-titlebar-height,0px)+64px)] z-40 flex flex-col-reverse items-end gap-3 max-sm:right-3">
        {state.awardToast && !state.open && (
          <div
            className="midas-reward-arrival relative w-[310px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-[#ffd16e] bg-[radial-gradient(ellipse_at_0%_0%,#9d3b853d,transparent_70%),linear-gradient(125deg,#3d124d,#1a092b)] p-4 text-[#ffe9ae] shadow-[0_0_40px_#a94dce44,0_6px_30px_#0008,inset_0_1px_0_#fff7]"
            role="status"
          >
            <div className="absolute right-2 top-2">
              <Button
                variant="media-close"
                size="icon-xs"
                aria-label={gt`Dismiss coding reward`}
                onClick={dismissCasinoReward}
              >
                <XIcon />
              </Button>
            </div>
            <div className="mb-2 flex items-center gap-2 text-3xs font-bold tracking-[0.18em] text-[#ffc4f1]">
              <CrownIcon className="size-4 text-[#ffe197]" />
              <T>RUN COMPLETE. GOLD EARNED.</T>
            </div>
            <div className="midas-condensed text-3xl tracking-wide text-[#ffe798]">
              <T>
                +3 SPINS <span className="text-[#b489d0]">/</span> +75 XP
              </T>
            </div>
            <p className="mt-1 truncate text-2xs text-[#d7b7e6]">{state.awardToast.title}</p>
          </div>
        )}
        {!state.open && (
          <button
            type="button"
            onClick={openCasino}
            className="group relative flex h-[56px] cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border border-[#ffd976] bg-[linear-gradient(120deg,#511542,#2b0d3e_50%,#491d38)] px-4 text-[#ffdc8b] shadow-[0_0_24px_#f0b42e24,0_4px_20px_#0008,inset_0_1px_0_#fff2] transition-transform hover:-translate-y-0.5 hover:shadow-[0_0_30px_#ffb85e55,0_4px_20px_#0008] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ffda81]"
            aria-label={gt`Open Midas Megavault`}
            aria-haspopup="dialog"
          >
            <CrownIcon className="size-7 text-[#ffd668] drop-shadow-[0_0_8px_#ffb84488]" />
            <div className="text-left">
              <div className="midas-casino-face text-[15px] italic leading-none tracking-wider">
                MIDAS
              </div>
              <div className="mt-1 flex items-center gap-1 text-3xs text-[#dfb9df]">
                <CoinsIcon className="size-2.5" />
                {state.progress.coins.toLocaleString()}
              </div>
            </div>
            <div className="h-7 w-px bg-[#dda9514d]" />
            <div className="flex items-center gap-1.5">
              <StarIcon className="size-3.5 text-[#f5a8ea]" />
              <span className="midas-condensed text-2xl leading-none">
                {state.progress.spins + state.progress.freeSpins}
              </span>
              <span className="text-4xs font-bold tracking-wider text-[#e4badb]">
                <T>SPINS</T>
              </span>
            </div>
          </button>
        )}
      </div>
      <dialog
        ref={dialogRef}
        className="midas-casino-dialog m-auto max-h-[calc(100dvh-24px)] w-[min(1100px,calc(100vw-24px))] max-w-none overflow-y-auto rounded-[23px] border-0 bg-transparent p-0 text-[#ffedb2] outline-none"
        aria-label={gt`Midas Megavault casino`}
        onCancel={closeCasino}
        onClose={closeCasino}
      >
        <CasinoCabinet state={state} />
        <canvas
          ref={cabinetCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 h-dvh w-screen"
        />
        <p className="sr-only">
          <T>
            Your casino has <Var>{state.progress.spins + state.progress.freeSpins}</Var> available
            spins. Press Escape to return to your coding workspace.
          </T>
        </p>
      </dialog>
    </div>
  );
}
