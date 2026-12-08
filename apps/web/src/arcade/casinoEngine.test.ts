import { describe, expect, it } from "vite-plus/test";

import { evaluateBoard, resolveSpin, type CasinoBoard } from "./casinoEngine";

const noMatchBoard = (): CasinoBoard => [
  ["terminal", "cherry", "bolt"],
  ["cherry", "bolt", "diamond"],
  ["bolt", "diamond", "seven"],
  ["diamond", "seven", "terminal"],
  ["seven", "terminal", "cherry"],
];

describe("Midas slot settlement", () => {
  it("substitutes wilds and awards the largest eligible left-to-right win", () => {
    const board = noMatchBoard();
    board[0]![1] = "wild";
    board[1]![1] = "wild";
    board[2]![1] = "wild";
    board[3]![1] = "cherry";
    board[4]![1] = "cherry";
    const result = evaluateBoard(board);
    expect(result.wins.find((win) => win.line === 0)).toEqual({
      line: 0,
      symbol: "cherry",
      count: 5,
      coins: 350,
    });
  });

  it("grants scatter spins once per initial board, even if a cascade keeps the scatters", () => {
    const board = noMatchBoard();
    board[0]![0] = "scatter";
    board[2]![0] = "scatter";
    board[4]![0] = "scatter";
    expect(evaluateBoard(board).freeSpins).toBe(3);
    expect(evaluateBoard(board, 2, false).freeSpins).toBe(0);
  });

  it("keeps the showcase deterministic and without collectible or cascade rewards", () => {
    const result = resolveSpin(
      { welcome: false, showcase: true, fever: false, drop: true },
      () => 0.99,
    );
    expect(result.jackpot).toBe(true);
    expect(result.frames).toHaveLength(1);
    expect(result.collectible).toBeNull();
    expect(result.freeSpins).toBe(0);
  });
});
