/* oxlint-disable shadcn/no-arbitrary-values -- The user requested a sculpted casino art treatment: jewel colors, metallic bevels and light glows intentionally use the original cabinet palette rather than generic application theme colors. */
/* oxlint-disable shadcn/no-unknown-classes -- These feature-local font and finite animation classes are defined in the imported casino.css, not the global Tailwind stylesheet. */
import { T, Var, useGT, useMessages } from "gt-react";
import {
  ArrowLeftIcon,
  CoinsIcon,
  CrownIcon,
  FlameIcon,
  GiftIcon,
  LayersIcon,
  StarIcon,
  TrophyIcon,
  Volume2Icon,
  VolumeXIcon,
  XIcon,
  ZapIcon,
} from "lucide-react";
import { useState, type CSSProperties } from "react";

import { Button } from "~/components/ui/button";

import { COLLECTIBLE_NAMES, RARITY_NAMES, SYMBOL_NAMES } from "./casinoCopy";
import { COLLECTIBLES, SYMBOLS, type SymbolId } from "./casinoEngine";
import { unlockCasinoAudio } from "./casinoEffects";
import {
  closeCasino,
  dismissCasinoCelebration,
  setCasinoAuto,
  setCasinoPreference,
  spinCasino,
  type CasinoSnapshot,
} from "./casinoStore";

function Symbol({ id, className = "" }: { id: SymbolId; className?: string }) {
  return <img src={`/midas/symbols/${id}.svg`} className={className} alt="" draggable={false} />;
}

function JackpotCrown() {
  return (
    <div className="relative flex items-center justify-center gap-2 px-3 pb-3 pt-2 text-[#ffdf7a] sm:gap-5">
      <div className="h-px flex-1 bg-linear-to-r from-transparent to-[#eab73d]" />
      <div className="midas-casino-face flex flex-col items-center text-center">
        <div className="mb-1 flex items-center gap-2 text-3xs font-sans font-bold tracking-[0.3em] text-[#f4d280]">
          <StarIcon className="size-3" />
          <T>THE GRAND JACKPOT</T>
          <StarIcon className="size-3" />
        </div>
        <div className="flex items-center gap-3">
          <CrownIcon className="size-6 -rotate-15 text-[#f8d25e] drop-shadow-[0_0_12px_#ffbc35] sm:size-8" />
          <div className="bg-linear-to-b from-[#fff8bc] via-[#ffc634] to-[#ac5107] bg-clip-text text-5xl leading-none tracking-tight text-transparent drop-shadow-[0_3px_0_#5b270b] sm:text-6xl">
            8,888
          </div>
          <CrownIcon className="size-6 rotate-15 text-[#f8d25e] drop-shadow-[0_0_12px_#ffbc35] sm:size-8" />
        </div>
      </div>
      <div className="h-px flex-1 bg-linear-to-l from-transparent to-[#eab73d]" />
    </div>
  );
}

/* oxlint-disable react/no-array-index-key -- This is a fixed physical reel matrix: columns and row slots never reorder, and slot identity belongs to its position, not the changing symbol. */
function Reels({ state }: { state: CasinoSnapshot }) {
  const gt = useGT();
  const m = useMessages();
  const spinning = state.phase === "spinning";
  return (
    <div className="relative rounded-[22px] bg-linear-to-br from-[#fff4a6] via-[#ad6b14] to-[#fff0a3] p-[3px] shadow-[0_0_40px_#ffad3526,0_12px_40px_#0009] sm:rounded-[28px] sm:p-1">
      <div
        className="absolute -left-1.5 top-1/2 z-10 flex size-5 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#ffed90] bg-[#ce175a] text-3xs text-white shadow-[0_0_16px_#ff317a]"
        aria-hidden="true"
      >
        ◆
      </div>
      <div
        className="absolute -right-1.5 top-1/2 z-10 flex size-5 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#ffed90] bg-[#ce175a] text-3xs text-white shadow-[0_0_16px_#ff317a]"
        aria-hidden="true"
      >
        ◆
      </div>
      <div className="relative overflow-hidden rounded-[19px] border-4 border-[#5f2c07] bg-[#1a0638] p-1 shadow-[inset_0_0_0_2px_#fff0a280] sm:rounded-[24px] sm:border-8 sm:p-2">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-8 bg-linear-to-b from-[#08001799] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-8 bg-linear-to-t from-[#08001799] to-transparent" />
        <div
          className="grid grid-cols-5 gap-1 sm:gap-1.5"
          role="img"
          aria-label={gt`Five reels with three symbols each`}
        >
          {state.board.map((reel, column) => (
            <div
              key={column}
              className="relative h-[210px] overflow-hidden rounded-lg border-x border-[#c894f633] bg-linear-to-b from-[#270b46] via-[#3d1261] to-[#1b0736] shadow-[inset_0_0_24px_#0009] sm:h-[270px]"
              style={{ "--midas-reel-delay": `${column * 55}ms` } as CSSProperties}
            >
              <div
                className={
                  spinning
                    ? "midas-reel-strip"
                    : state.phase === "tumbling"
                      ? "midas-reel-tumble"
                      : ""
                }
              >
                {(spinning ? [...reel, ...reel, ...reel] : reel).map((id, index) => {
                  const winning = !spinning && state.winningCells.includes(`${column}:${index}`);
                  return (
                    <div
                      key={`${index}:${id}`}
                      className="relative flex h-[70px] items-center justify-center border-b border-[#bb71ee17] last:border-b-0 data-[winning=true]:bg-[#fdc43723] data-[winning=true]:shadow-[inset_0_0_18px_#ffc74850] sm:h-[90px]"
                      data-winning={winning}
                      role="img"
                      aria-label={m(SYMBOL_NAMES[id])}
                    >
                      <Symbol
                        id={id}
                        className={`pointer-events-none size-[65px] max-w-full drop-shadow-[0_5px_6px_#000a] sm:size-[86px] ${winning ? "midas-winning-symbol" : ""}`}
                      />
                      {winning && (
                        <span className="pointer-events-none absolute inset-0.5 rounded-lg border border-[#ffd75ba6] shadow-[0_0_8px_#ffc94366]" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-1 top-1/2 h-px bg-[#ffb4e32b] shadow-[0_0_12px_#ff41b3]" />
      </div>
    </div>
  );
}

/* oxlint-enable react/no-array-index-key */

function ResultRibbon({ state }: { state: CasinoSnapshot }) {
  const m = useMessages();
  return (
    <div
      className="relative my-3 flex min-h-14 items-center justify-center rounded-xl border border-[#a94cdf66] bg-linear-to-r from-[#3b0d57] via-[#661777] to-[#3b0d57] px-3 py-2 text-center shadow-[inset_0_1px_0_#ffa1fa25,0_0_24px_#d631ce16]"
      role="status"
      aria-live="polite"
    >
      {state.phase === "spinning" ? (
        <span className="midas-condensed text-2xl uppercase tracking-[0.15em] text-[#ffcce9]">
          <T>LET IT ROLL</T>
        </span>
      ) : state.phase === "tumbling" ? (
        <span className="midas-condensed text-2xl uppercase tracking-[0.1em] text-[#ffdf6d]">
          <T>
            CASCADE <Var>{state.tumble}</Var>×
          </T>
        </span>
      ) : state.round ? (
        <div>
          <div className="midas-condensed flex items-center justify-center gap-2 text-3xl font-bold text-[#ffe793]">
            {state.round.coins > 0 ? (
              <>
                <CoinsIcon className="size-5" />+{state.round.coins.toLocaleString()}
                <span className="text-base">
                  <T>CREDITS</T>
                </span>
              </>
            ) : (
              <T>THE NEXT SPIN IS YOURS</T>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-3 text-3xs text-[#e9beff]">
            {state.round.showcase && <T>Showcase · wallet unchanged</T>}
            {state.round.freeSpins > 0 && (
              <T>
                +<Var>{state.round.freeSpins}</Var> free spins
              </T>
            )}
            {state.round.expanded && <T>Expanding wild</T>}
            {state.round.collectible && (
              <span>
                <GiftIcon className="mr-1 inline size-3" />
                {m(COLLECTIBLE_NAMES[state.round.collectible])}
                {state.round.duplicate && <T> · Duplicate +150 credits</T>}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="midas-condensed text-2xl tracking-[0.1em] text-[#ffe694]">
            <T>CODE. COMPLETE. COLLECT.</T>
          </div>
          <div className="mt-0.5 text-3xs tracking-wider text-[#d8afe7]">
            <T>YOUR NEXT RUN COULD BE GOLDEN</T>
          </div>
        </div>
      )}
    </div>
  );
}

function SpinControls({ state }: { state: CasinoSnapshot }) {
  const gt = useGT();
  const busy = state.phase !== "idle";
  const remaining = state.progress.spins + state.progress.freeSpins;
  function spin() {
    if (state.preferences.sound) unlockCasinoAudio();
    void spinCasino();
  }
  return (
    <div>
      <div className="grid grid-cols-[1fr_1.25fr_1fr] items-center gap-2 py-1">
        <div className="text-center">
          <div className="mb-1 text-3xs font-bold tracking-[0.16em] text-[#d1a4e3]">
            <T>SPINS READY</T>
          </div>
          <div className="midas-condensed text-4xl text-[#ffe493]">
            {remaining.toLocaleString()}
          </div>
          {state.progress.freeSpins > 0 && (
            <div className="text-3xs text-[#ffa4e1]">
              <T>
                <Var>{state.progress.freeSpins}</Var> free spins first
              </T>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={spin}
          disabled={busy || remaining === 0}
          className="midas-spin relative mx-auto flex h-[82px] w-full max-w-[215px] flex-col items-center justify-center rounded-[50%] border-[3px] border-[#ffde7c] bg-[radial-gradient(ellipse_at_50%_15%,#ff8bb2_0%,#fd285e_28%,#be0736_65%,#650f37_100%)] text-[#fff6ca] shadow-[0_7px_0_#5a1027,0_9px_0_#d29a3d,0_12px_25px_#e82e6855,inset_0_2px_3px_#fff9,inset_0_-8px_10px_#650825] transition-transform hover:brightness-110 active:translate-y-1 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#fff1a6]"
          aria-label={gt`Spin the reels`}
        >
          <span className="midas-casino-face text-3xl italic leading-none tracking-wider drop-shadow-[0_2px_0_#76072d] sm:text-4xl">
            {busy ? <T>ROLLING</T> : <T>SPIN</T>}
          </span>
          <span className="mt-1 text-4xs font-bold tracking-[0.2em] text-[#fff1ba]">
            <T>MAKE IT MIDAS</T>
          </span>
        </button>
        <div className="flex flex-col items-center gap-2">
          <Button
            variant={state.auto ? "default" : "outline"}
            size="sm"
            aria-pressed={state.auto}
            onClick={() => {
              if (state.preferences.sound) unlockCasinoAudio();
              setCasinoAuto(!state.auto);
            }}
            disabled={!state.auto && remaining === 0}
          >
            <LayersIcon />
            {state.auto ? <T>Stop auto</T> : <T>Auto spin</T>}
          </Button>
          <span className="text-3xs tracking-wider text-[#bd93d0]">
            <T>1 SPIN · NO WAGER</T>
          </span>
        </div>
      </div>
      {remaining === 0 && (
        <p className="mt-4 text-center text-xs text-[#efc4ff]">
          <T>Complete a coding run to earn 3 more spins.</T>
        </p>
      )}
    </div>
  );
}

function FeverMeter({ state }: { state: CasinoSnapshot }) {
  const active = state.progress.feverSpins > 0;
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#f66ac044] bg-[radial-gradient(ellipse_at_20%_50%,#bc23534d,transparent_70%),linear-gradient(120deg,#35103e,#1b082d)] p-3">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[#ff7a9a99] bg-[radial-gradient(circle_at_40%_20%,#ffbf63,#ce266c_45%,#4f155f_75%)] text-[#ffefac] shadow-[0_0_22px_#fb3a8a4d,inset_0_0_9px_#ffd77c77]">
          <FlameIcon className="size-6 drop-shadow-[0_0_5px_#ffe6ba]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="midas-condensed text-lg tracking-wider text-[#ffe4a5]">
              <T>MIDAS FEVER</T>
            </h3>
            <span className="text-3xs font-bold text-[#ff91ca]">
              {active ? "2×" : `${state.progress.heat}%`}
            </span>
          </div>
          <div className="my-1.5 h-2.5 overflow-hidden rounded-full border border-[#ffad4a33] bg-[#10051e] shadow-[inset_0_1px_3px_#000]">
            <div
              className="h-full rounded-full bg-linear-to-r from-[#a335ff] via-[#fe2c99] to-[#ffbf42] shadow-[0_0_10px_#ff53ac] transition-[width] duration-500"
              style={{ width: `${state.progress.heat}%` }}
            />
          </div>
          <p className="text-3xs text-[#d0a1d0]">
            {active ? (
              <T>
                <Var>{state.progress.feverSpins}</Var> spins with double payouts
              </T>
            ) : (
              <T>Fill the heat. Unlock five 2× spins.</T>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

function Collection({ state }: { state: CasinoSnapshot }) {
  const m = useMessages();
  return (
    <section className="rounded-2xl border border-[#e4bb5c38] bg-[#170726cc] p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="midas-condensed flex items-center gap-1.5 text-lg tracking-wider text-[#ffe4a5]">
          <GiftIcon className="size-4 text-[#f9b5eb]" />
          <T>THE VAULT</T>
        </h3>
        <span className="midas-mono text-3xs text-[#cbabdc]">{state.progress.loot.length}/8</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {COLLECTIBLES.map((item) => {
          const owned = state.progress.loot.includes(item.id);
          return (
            <div
              key={item.id}
              role="img"
              aria-label={`${m(COLLECTIBLE_NAMES[item.id])} · ${m(RARITY_NAMES[item.rarity])}`}
              className="relative flex aspect-square items-center justify-center rounded-lg border border-[#ad5cf142] bg-[radial-gradient(ellipse_at_center,#813ba54d,#140524)] data-[owned=true]:border-[#e4b447aa] data-[owned=true]:bg-[radial-gradient(ellipse_at_center,#996c3455,#2c0c37)]"
              data-owned={owned}
            >
              <Symbol
                id={item.symbol}
                className={`size-full p-1 ${owned ? "drop-shadow-[0_0_6px_#ffdc7066]" : "opacity-25 grayscale"}`}
              />
              {owned && (
                <span
                  className="absolute bottom-0 right-1 text-3xs text-[#ffe29d]"
                  aria-hidden="true"
                >
                  ✦
                </span>
              )}
              <span className="sr-only">
                {m(COLLECTIBLE_NAMES[item.id])}
                {owned ? <T> collected</T> : <T> locked</T>}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-3xs leading-relaxed text-[#b493c6]">
        <T>A mystery drop every 5 spins. Duplicate treasures become 150 credits.</T>
      </p>
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className="h-1 flex-1 rounded-full bg-[#6e32845c] data-[active=true]:bg-[#eab65a] data-[active=true]:shadow-[0_0_6px_#ffc75055]"
            data-active={step <= state.progress.totalSpins % 5}
          />
        ))}
      </div>
    </section>
  );
}

function NativeRewards({ state }: { state: CasinoSnapshot }) {
  return (
    <section className="min-h-0 rounded-2xl border border-[#ba71fa38] bg-[#1c0a2fdd] p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="midas-condensed flex items-center gap-1.5 text-lg tracking-wider text-[#ffe4a5]">
          <ZapIcon className="size-4 text-[#e096ff]" />
          <T>EARNED IN T3</T>
        </h3>
        <span className="rounded border border-[#a86ae64d] bg-[#8132b52b] px-1.5 py-0.5 text-3xs text-[#dda5ff]">
          <T>LIVE</T>
        </span>
      </div>
      <p className="mb-3 text-3xs leading-relaxed text-[#c1a2d0]">
        <T>Every completed provider run earns 3 spins and 75 XP.</T>
      </p>
      <div className="max-h-36 space-y-2 overflow-y-auto pr-1">
        {state.progress.recentRewards.length ? (
          state.progress.recentRewards.map((reward) => (
            <div key={reward.id} className="flex gap-2 border-t border-[#c48cf21c] pt-2">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border border-[#d2a14e55] bg-[#b5842826] text-[#ffd56d]">
                <CrownIcon className="size-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-2xs text-[#f2d9ff]">{reward.title}</div>
                <div className="mt-0.5 text-3xs text-[#c994eb]">
                  <T>+3 spins · +75 XP</T>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-[#b678e14d] p-3 text-center text-3xs leading-relaxed text-[#b99acb]">
            <T>Your real coding victories appear here. Complete a run, then claim the spotlight.</T>
          </div>
        )}
      </div>
    </section>
  );
}

function Paytable() {
  const m = useMessages();
  return (
    <div className="mt-3 rounded-xl border border-[#d5aa4c44] bg-[#12061e] p-3">
      <div className="mb-3 grid grid-cols-[1fr_repeat(3,42px)] gap-2 text-right text-3xs text-[#c69edc]">
        <span className="text-left">
          <T>SYMBOL</T>
        </span>
        <span>3</span>
        <span>4</span>
        <span>5</span>
      </div>
      {SYMBOLS.filter((symbol) => symbol.id !== "scatter").map((symbol) => (
        <div
          key={symbol.id}
          className="grid grid-cols-[1fr_repeat(3,42px)] items-center gap-2 border-t border-[#9d5cbd26] py-1 text-right font-mono text-2xs text-[#ffdc87]"
        >
          <span className="flex items-center gap-1 text-left font-sans text-[#d8b9e8]">
            <Symbol id={symbol.id} className="size-6" />
            {m(SYMBOL_NAMES[symbol.id])}
          </span>
          <span>{symbol.pay}</span>
          <span>{symbol.pay * 3}</span>
          <span>{symbol.pay * 10}</span>
        </div>
      ))}
      <p className="mt-3 text-3xs leading-relaxed text-[#c19cd2]">
        <T>
          Nine paylines pay left to right. Wilds substitute for every symbol except scatters. Five
          sevens or wilds add the 8,888-credit jackpot. Three, four, or five scatters award 3, 5, or
          8 free spins. Cascades multiply line wins up to 3×; fever doubles every payout.
        </T>
      </p>
      <p className="mt-2 text-3xs text-[#a884b9]">
        <T>
          The first spin is a welcome win. Showcase plays a fixed jackpot without changing your
          balance. All credits and collectibles are cosmetic.
        </T>
      </p>
    </div>
  );
}

export function CasinoCabinet({ state }: { state: CasinoSnapshot }) {
  const gt = useGT();
  const [showPaytable, setShowPaytable] = useState(false);
  const level = Math.floor(state.progress.xp / 500) + 1;
  return (
    <div className="relative isolate min-h-full overflow-hidden rounded-[22px] border border-[#f8cd6880] bg-[#170527] text-[#ffedb2] shadow-[inset_0_0_0_3px_#4e240a,0_0_90px_#9b28df55]">
      <img
        src="/midas/casino-stage-v2.png"
        alt=""
        className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-55"
      />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,#17021b33,#20052b75_25%,#170725eb_85%)]" />
      <header className="relative flex items-center justify-between gap-2 border-b border-[#f6cd633d] bg-[#22092c9c] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-[#ffdf79] bg-[radial-gradient(circle_at_30%_20%,#8b286a,#2b0b41)] shadow-[0_0_20px_#ffca4940,inset_0_0_10px_#ffd26340]">
            <CrownIcon className="size-6 text-[#ffdb6e]" />
          </div>
          <div>
            <div className="midas-casino-face text-xl italic tracking-wide text-[#ffe49b]">
              MIDAS <span className="text-[#faadea]">MEGAVAULT</span>
            </div>
            <p className="mt-0.5 text-4xs font-semibold tracking-[0.23em] text-[#d5afd5]">
              <T>THE HOUSE THAT CODE BUILT</T>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-[#e9bb5d55] bg-[#12051d99] px-3 py-1.5 text-3xs font-semibold text-[#f3d68c] sm:inline-flex">
            <T>
              LEVEL <Var>{level}</Var>
            </T>
          </span>
          <Button
            variant="media-close"
            size="icon"
            aria-label={gt`Close the casino`}
            onClick={closeCasino}
          >
            <XIcon />
          </Button>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-4 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <main className="min-w-0">
          <JackpotCrown />
          <div className="relative rounded-[26px] border border-[#b875d980] bg-linear-to-b from-[#8f419d40] to-[#270b4099] px-2 pb-4 pt-3 shadow-[inset_0_1px_0_#d5a4f955,0_15px_40px_#12021777] sm:px-4">
            <div className="mb-2 flex items-center justify-between px-2 text-4xs font-bold tracking-[0.15em] text-[#e7b9f5]">
              <span>
                <T>9 WINNING LINES</T>
              </span>
              <span className="text-[#ffc7e7]">
                <T>WILDS · CASCADES · FREE SPINS</T>
              </span>
            </div>
            <Reels state={state} />
            <ResultRibbon state={state} />
            <SpinControls state={state} />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={
                  state.preferences.sound ? gt`Mute casino sounds` : gt`Enable casino sounds`
                }
                aria-pressed={state.preferences.sound}
                onClick={() => {
                  if (!state.preferences.sound) unlockCasinoAudio();
                  setCasinoPreference("sound", !state.preferences.sound);
                }}
              >
                {state.preferences.sound ? <Volume2Icon /> : <VolumeXIcon />}
              </Button>
              <Button
                variant="ghost"
                size="xs"
                aria-pressed={state.preferences.reducedMotion}
                onClick={() =>
                  setCasinoPreference("reducedMotion", !state.preferences.reducedMotion)
                }
              >
                {state.preferences.reducedMotion ? <T>Motion reduced</T> : <T>Full motion</T>}
              </Button>
              <Button
                variant={state.preferences.maxEffects ? "secondary" : "ghost"}
                size="xs"
                aria-pressed={state.preferences.maxEffects}
                onClick={() => setCasinoPreference("maxEffects", !state.preferences.maxEffects)}
              >
                <StarIcon />
                {state.preferences.maxEffects ? <T>MAX FX</T> : <T>Light FX</T>}
              </Button>
            </div>
            <Button
              variant="ghost"
              size="xs"
              aria-expanded={showPaytable}
              onClick={() => setShowPaytable(!showPaytable)}
            >
              <T>Paytable & rules</T>
            </Button>
          </div>
          {showPaytable && <Paytable />}
        </main>
        <aside className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <section className="relative overflow-hidden rounded-2xl border border-[#e7ba6299] bg-[radial-gradient(ellipse_at_100%_0%,#d9843133,transparent_70%),linear-gradient(125deg,#401241,#170828)] p-4 shadow-[inset_0_1px_0_#fff0b329]">
            <CoinsIcon className="absolute -right-4 -top-3 size-24 -rotate-12 text-[#ffd15d10]" />
            <div className="relative text-3xs font-bold tracking-[0.2em] text-[#d8b68c]">
              <T>YOUR GOLD RESERVE</T>
            </div>
            <div className="midas-condensed relative mt-1 text-[46px] leading-none tracking-tight text-[#ffe799]">
              {state.progress.coins.toLocaleString()}
            </div>
            <div className="mt-1 text-3xs text-[#cdb4d5]">
              <T>COSMETIC CREDITS</T>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#e8bd4b2b] pt-2 text-3xs">
              <span className="flex items-center gap-1 text-[#e9bedf]">
                <TrophyIcon className="size-3 text-[#f2c268]" />
                <T>BEST WIN</T>
              </span>
              <span className="midas-mono text-[#ffe08c]">
                {state.progress.bestWin.toLocaleString()}
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded bg-[#7a426041]">
              <div
                className="h-full bg-linear-to-r from-[#9e48fc] to-[#ff92d7]"
                style={{ width: `${(state.progress.xp % 500) / 5}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-4xs text-[#b49aca]">
              <span>
                <T>
                  LEVEL <Var>{level}</Var>
                </T>
              </span>
              <span>{state.progress.xp.toLocaleString()} XP</span>
            </div>
          </section>
          <FeverMeter state={state} />
          <Collection state={state} />
          <NativeRewards state={state} />
        </aside>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e3bc551f] bg-[#16072099] px-4 py-3 sm:px-6">
        <Button variant="ghost" size="sm" onClick={closeCasino}>
          <ArrowLeftIcon />
          <T>Back to coding</T>
        </Button>
        <span className="text-3xs text-[#a084af]">
          <T>Virtual rewards. No cash value.</T>
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={state.phase !== "idle"}
          onClick={() => {
            if (state.preferences.sound) unlockCasinoAudio();
            void spinCasino(true);
          }}
        >
          <StarIcon />
          <T>Jackpot showcase</T>
        </Button>
      </footer>
      {!state.persistent && (
        <p className="px-5 py-2 text-center text-xs text-[#ffd3a3]">
          <T>Browser storage is unavailable. Rewards are saved for this session only.</T>
        </p>
      )}
      {state.celebration && (
        <div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[#150524ed] px-6 py-12 text-center"
          role="status"
        >
          <div className="midas-jackpot-rays pointer-events-none absolute -inset-1/2 bg-[repeating-conic-gradient(from_10deg,#fbb9441f_0deg_10deg,transparent_10deg_22deg)]" />
          <div className="relative flex flex-col items-center">
            <CrownIcon className="midas-winning-symbol mb-4 size-24 text-[#ffdf69] drop-shadow-[0_0_40px_#ffad47]" />
            <div className="text-xs font-bold tracking-[0.5em] text-[#f9a9e4]">
              <T>YOU HIT THE</T>
            </div>
            <div className="midas-casino-face my-4 bg-linear-to-b from-[#fffbc1] via-[#ffc235] to-[#b6570b] bg-clip-text text-5xl italic text-transparent drop-shadow-[0_5px_0_#71310a] sm:text-7xl">
              <T>MEGA JACKPOT</T>
            </div>
            <div className="midas-condensed text-7xl text-[#fff0b9] drop-shadow-[0_0_30px_#ffd85599] sm:text-8xl">
              +{state.celebration.coins.toLocaleString()}
            </div>
            <p className="mb-8 mt-4 text-xs tracking-wider text-[#e0b3e9]">
              {state.celebration.showcase ? (
                <T>SHOWCASE · YOUR WALLET IS UNCHANGED</T>
              ) : (
                <T>THE VAULT JUST GOT A LITTLE HEAVIER</T>
              )}
            </p>
            <Button size="xl" onClick={dismissCasinoCelebration}>
              <CrownIcon />
              {state.celebration.showcase ? (
                <T>Back to the vault</T>
              ) : (
                <T>Beautiful. Keep going.</T>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
