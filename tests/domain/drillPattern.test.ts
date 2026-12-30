/** Drill pattern generator tests for the remaining group and Romanized rules. */
import { describe, expect, it } from "vitest";
import { CLASSIC_KEYS, buildPrompt } from "../../src/domain/drillPattern";
import { classicRowsFor } from "../../src/domain/classicLayout";

describe("buildPrompt", () => {
  it("emits every group in order, repeat times, with single spaces", () => {
    expect(
      buildPrompt(
        [
          ["aaa", ";;;"],
          ["sss", "lll"],
        ],
        2,
      ),
    ).toBe("aaa ;;; aaa ;;; sss lll sss lll");
    expect(buildPrompt([["asd"], ["jkl"]], 3)).toBe("asd asd asd jkl jkl jkl");
  });

  it("emits once when repeat is one", () => {
    expect(buildPrompt([["aaa", ";;;"]], 1)).toBe("aaa ;;;");
    expect(buildPrompt([["asd"]], 1)).toBe("asd");
  });

  it("fails fast on invalid rule data", () => {
    expect(() => buildPrompt([], 1)).toThrow();
    expect(() => buildPrompt([[]], 1)).toThrow();
    expect(() => buildPrompt([["aa", ""]], 1)).toThrow();
    expect(() => buildPrompt([["aa"]], 0)).toThrow();
    expect(() => buildPrompt([["aa"]], -1)).toThrow();
    expect(() => buildPrompt([["aa"]], 1.5)).toThrow();
  });

  it("rejects tokens holding whitespace so counts cannot split silently", () => {
    expect(() => buildPrompt([["a b"]], 1)).toThrow();
    expect(() => buildPrompt([["a\tb"]], 1)).toThrow();
    expect(() => buildPrompt([["a\nb"]], 1)).toThrow();
  });
});

describe("screen key geometry", () => {
  it("holds five keys per hand on every row for AC-9", () => {
    for (const row of ["home", "top", "bottom"] as const) {
      expect(CLASSIC_KEYS[row].left).toHaveLength(5);
      expect(CLASSIC_KEYS[row].right).toHaveLength(5);
    }
  });

  it("matches the board geometry painted by classicLayout", () => {
    const board = classicRowsFor("qwerty");
    const firstTen = (rowIndex: number): string[] =>
      board[rowIndex]
        .filter((k) => k.kind === "char")
        .map((k) => k.base)
        .slice(0, 10);
    expect([...CLASSIC_KEYS.top.left, ...CLASSIC_KEYS.top.right]).toEqual(firstTen(1));
    expect([...CLASSIC_KEYS.home.left, ...CLASSIC_KEYS.home.right]).toEqual(firstTen(2));
    expect([...CLASSIC_KEYS.bottom.left, ...CLASSIC_KEYS.bottom.right]).toEqual(firstTen(3));
  });
});
