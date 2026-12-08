export type SymbolId = "terminal" | "cherry" | "bolt" | "diamond" | "seven" | "wild" | "scatter";
export type CasinoBoard = SymbolId[][];
type RandomSource = () => number;

export const SYMBOLS = [
  { id: "terminal", weight: 24, pay: 20 },
  { id: "cherry", weight: 20, pay: 35 },
  { id: "bolt", weight: 18, pay: 50 },
  { id: "diamond", weight: 16, pay: 80 },
  { id: "seven", weight: 12, pay: 100 },
  { id: "wild", weight: 6, pay: 125 },
  { id: "scatter", weight: 4, pay: 0 },
] as const;

const PAYLINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
] as const;

export const COLLECTIBLES = [
  { id: "duck", symbol: "terminal", rarity: "rare" },
  { id: "cherry", symbol: "cherry", rarity: "rare" },
  { id: "overclock", symbol: "bolt", rarity: "epic" },
  { id: "diamond", symbol: "diamond", rarity: "epic" },
  { id: "seven", symbol: "seven", rarity: "legendary" },
  { id: "wild", symbol: "wild", rarity: "legendary" },
  { id: "gold", symbol: "scatter", rarity: "mythic" },
  { id: "midas", symbol: "seven", rarity: "mythic" },
] as const;

export type CollectibleId = (typeof COLLECTIBLES)[number]["id"];
type PaylineWin = { line: number; count: number; symbol: SymbolId; coins: number };
type BoardResult = {
  coins: number;
  wins: PaylineWin[];
  cells: string[];
  freeSpins: number;
  jackpot: boolean;
  multiplier: number;
};
type SpinFrame = { board: CasinoBoard; result: BoardResult; tumble: number };
export type SpinOutcome = {
  frames: SpinFrame[];
  coins: number;
  freeSpins: number;
  jackpot: boolean;
  expanded: boolean;
  collectible: CollectibleId | null;
};

function casinoRandom() {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return (value[0] ?? 0) / 4294967296;
}

function randomSymbol(random: RandomSource = casinoRandom): SymbolId {
  let value = random() * 100;
  for (const symbol of SYMBOLS) {
    value -= symbol.weight;
    if (value < 0) return symbol.id;
  }
  return "terminal";
}

function randomBoard(random: RandomSource = casinoRandom): CasinoBoard {
  return Array.from({ length: 5 }, () => Array.from({ length: 3 }, () => randomSymbol(random)));
}

export function openingBoard(): CasinoBoard {
  return [
    ["cherry", "seven", "diamond"],
    ["terminal", "diamond", "bolt"],
    ["bolt", "wild", "cherry"],
    ["diamond", "seven", "terminal"],
    ["seven", "cherry", "scatter"],
  ];
}

function showcaseBoard(): CasinoBoard {
  return [
    ["diamond", "seven", "bolt"],
    ["cherry", "seven", "terminal"],
    ["bolt", "wild", "diamond"],
    ["terminal", "seven", "cherry"],
    ["diamond", "seven", "bolt"],
  ];
}

function welcomeBoard(): CasinoBoard {
  return [
    ["bolt", "diamond", "terminal"],
    ["cherry", "diamond", "bolt"],
    ["terminal", "wild", "cherry"],
    ["seven", "diamond", "terminal"],
    ["cherry", "seven", "bolt"],
  ];
}

export function evaluateBoard(
  board: CasinoBoard,
  multiplier = 1,
  includeScatter = true,
): BoardResult {
  const wins: PaylineWin[] = [];
  const cells = new Set<string>();
  let coins = 0;
  for (const [lineIndex, line] of PAYLINES.entries()) {
    const ids = line.map((row, column) => board[column]?.[row]);
    const candidates: Array<{ symbol: SymbolId; count: number; coins: number }> = [];
    const add = (symbol: SymbolId, count: number) => {
      if (count < 3) return;
      const pay = SYMBOLS.find((item) => item.id === symbol)?.pay ?? 0;
      candidates.push({ symbol, count, coins: pay * (count === 5 ? 10 : count === 4 ? 3 : 1) });
    };
    let wilds = 0;
    for (const id of ids) {
      if (id !== "wild") break;
      wilds++;
    }
    add("wild", wilds);
    const target = ids.find((id) => id !== "wild");
    if (target && target !== "scatter") {
      let count = 0;
      for (const id of ids) {
        if (id !== target && id !== "wild") break;
        count++;
      }
      add(target, count);
    }
    const winner = candidates.sort((a, b) => b.coins - a.coins)[0];
    if (!winner) continue;
    const amount = winner.coins * multiplier;
    coins += amount;
    wins.push({ line: lineIndex, count: winner.count, symbol: winner.symbol, coins: amount });
    for (let column = 0; column < winner.count; column++) cells.add(`${column}:${line[column]}`);
  }
  const scatters = board.flat().filter((id) => id === "scatter").length;
  const freeSpins = includeScatter
    ? scatters >= 5
      ? 8
      : scatters >= 4
        ? 5
        : scatters >= 3
          ? 3
          : 0
    : 0;
  if (freeSpins > 0) coins += scatters * 100 * multiplier;
  const jackpot = wins.some(
    (win) => win.count === 5 && (win.symbol === "seven" || win.symbol === "wild"),
  );
  if (jackpot) coins += 8888 * multiplier;
  return { coins, wins, cells: [...cells], freeSpins, jackpot, multiplier };
}

function tumbleBoard(
  board: CasinoBoard,
  cells: readonly string[],
  random: RandomSource,
): CasinoBoard {
  const removed = new Set(cells);
  return board.map((reel, column) => {
    const kept = reel.filter((_, row) => !removed.has(`${column}:${row}`));
    return [...Array.from({ length: 3 - kept.length }, () => randomSymbol(random)), ...kept];
  });
}

export function resolveSpin(
  options: { welcome: boolean; showcase: boolean; fever: boolean; drop: boolean },
  random: RandomSource = casinoRandom,
): SpinOutcome {
  let board = options.showcase
    ? showcaseBoard()
    : options.welcome
      ? welcomeBoard()
      : randomBoard(random);
  let expanded = false;
  if (!options.showcase && !options.welcome) {
    const wildColumn = board.findIndex((reel) => reel[1] === "wild");
    if (wildColumn >= 0 && random() < 0.45) {
      board[wildColumn] = ["wild", "wild", "wild"];
      expanded = true;
    }
  }
  const multiplier = options.fever ? 2 : 1;
  let result = evaluateBoard(board, multiplier);
  const frames: SpinFrame[] = [{ board, result, tumble: 1 }];
  let coins = result.coins;
  let freeSpins = result.freeSpins;
  let jackpot = result.jackpot;
  for (
    let tumble = 2;
    !options.showcase && !jackpot && tumble <= 3 && result.wins.length > 0 && random() < 0.48;
    tumble++
  ) {
    board = tumbleBoard(board, result.cells, random);
    result = evaluateBoard(board, multiplier * tumble, false);
    frames.push({ board, result, tumble });
    coins += result.coins;
    freeSpins += result.freeSpins;
    jackpot ||= result.jackpot;
  }
  let collectible: CollectibleId | null = null;
  if (options.drop && !options.showcase) {
    const roll = random();
    const rarity =
      roll < 0.55 ? "rare" : roll < 0.84 ? "epic" : roll < 0.97 ? "legendary" : "mythic";
    const pool = COLLECTIBLES.filter((item) => item.rarity === rarity);
    collectible = pool[Math.floor(random() * pool.length)]?.id ?? "duck";
  }
  return { frames, coins, freeSpins, jackpot, expanded, collectible };
}
