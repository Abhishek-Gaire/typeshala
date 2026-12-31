/** Classic layout domain tests (spec 0012 AC-4, AC-5, AC-6). */
import { describe, expect, it } from "vitest";
import {
  classicRowsFor,
  codeForNextUnit,
  drillPassesDifficulty,
  glyphForKey,
  hasConsecutiveRepeat,
  lessonsForClassic,
  mapLevelToCategory,
  shiftCodesForChar,
  shiftNeededForChar,
  type ClassicKey,
} from "../../src/domain/classicLayout";
import type { LayoutId } from "../../src/domain/datastore";
import { ALL_CLASSIC_DRILLS, lintClassicDrills } from "../../src/domain/classicDrills";
import { splitUnits } from "../../src/domain/preeti";

/** Find one physical key in the shared five row geometry. */
function keyFor(layout: LayoutId, code: string): ClassicKey {
  const key = classicRowsFor(layout)
    .flat()
    .find((k) => k.code === code);
  if (key === undefined) throw new Error(`missing key ${code} for ${layout}`);
  return key;
}

const LETTER_KEY_CODES = [
  "KeyQ",
  "KeyW",
  "KeyE",
  "KeyR",
  "KeyT",
  "KeyY",
  "KeyU",
  "KeyI",
  "KeyO",
  "KeyP",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyF",
  "KeyG",
  "KeyH",
  "KeyJ",
  "KeyK",
  "KeyL",
  "KeyZ",
  "KeyX",
  "KeyC",
  "KeyV",
  "KeyB",
  "KeyN",
  "KeyM",
];

describe("difficulty validator", () => {
  it("allows the मम पप pair drill at L1 and forbids repeats at L2", () => {
    const units = splitUnits("मम पप मम पप मम पप मम").filter((u) => u !== " ");
    expect(hasConsecutiveRepeat(units)).toBe(true);
    expect(drillPassesDifficulty(units, 1)).toBe(true);
    expect(drillPassesDifficulty(units, 2)).toBe(false);
    expect(drillPassesDifficulty(["म", "प", "म"], 2)).toBe(true);
  });
  it("all bundled drill rows pass lint", () => {
    expect(lintClassicDrills()).toEqual([]);
  });
  it("holds zero back to back repeats on every Level 2 and Level 3 row", () => {
    for (const row of ALL_CLASSIC_DRILLS) {
      if (row.layout === "qwerty") continue;
      if ((row.difficulty ?? 1) <= 1) continue;
      const units = splitUnits(row.prompt).filter((u) => u !== " ");
      expect(hasConsecutiveRepeat(units), row.id).toBe(false);
    }
  });
});

describe("traditional drill rows (spec 0015)", () => {
  it("serves one new row per screen and level in the traditional layout", () => {
    // Reachability guard (spec 0021 AC-7): ClassicScreen.tsx opens hits[0],
    // so a second row in a filled slot is content no learner can ever open.
    // It would pass every other test, so this is where it has to fail.
    const traditional = ALL_CLASSIC_DRILLS.filter((l) => l.layout === "traditional");
    for (const screen of ["home", "top", "bottom", "all"] as const) {
      for (const level of [1, 2, 3]) {
        const hits = lessonsForClassic(traditional, screen, level);
        expect(hits).toHaveLength(1);
        expect(hits.map((l) => l.id)).toEqual([`cl-${screen}-${String(level)}-tr`]);
      }
    }
  });

  it("keeps matra keys in real Preeti combos, never standalone", () => {
    const home = ALL_CLASSIC_DRILLS.find((l) => l.id === "cl-home-1-tr");
    expect(home?.prompt).toContain("कि");
    expect(home?.prompt).toContain("वा");
    expect(splitUnits(home?.prompt ?? "")).not.toContain("ि");
  });

  it("lights the first key of a rare conjunct through the keyboard fallback (spec 0021 AC-5)", () => {
    // ClassicScreen.expectedKeyCode reads the session hint, so this path is
    // only the ClassicKeyboard fallback. It must still light the first key of
    // the sequence rather than nothing, or the board goes dead mid letter.
    for (const [letter, code] of [
      ["ट्ट", "Digit6"],
      ["द्व", "KeyB"],
      ["हृ", "KeyX"],
      ["रू", "Slash"],
      ["ह्र", "KeyX"],
    ] as const) {
      expect(codeForNextUnit(letter, "traditional"), letter).toBe(code);
    }
  });
});

describe("english drill rows (spec 0019 AC-5)", () => {
  it("serves one row per screen and level in the English layout", () => {
    const english = ALL_CLASSIC_DRILLS.filter((l) => l.layout === "qwerty");
    for (const screen of ["home", "top", "bottom", "all"] as const) {
      for (const level of [1, 2, 3]) {
        const hits = lessonsForClassic(english, screen, level);
        expect(hits.map((l) => l.id)).toEqual([`cl-${screen}-${String(level)}-en`]);
      }
    }
  });
});

describe("shift hint", () => {
  it("asks for Shift only on shifted labels", () => {
    expect(shiftNeededForChar("d")).toBe(false);
    expect(shiftNeededForChar("D")).toBe(true);
    expect(shiftNeededForChar(";")).toBe(false);
    expect(shiftNeededForChar(":")).toBe(true);
    expect(shiftNeededForChar("T")).toBe(true);
    expect(shiftNeededForChar(" ")).toBe(false);
    expect(shiftNeededForChar("")).toBe(false);
  });

  it("lights both Shift keys for a shifted char and none for an unshifted one (issue #22)", () => {
    expect(shiftCodesForChar("M")).toEqual(["ShiftLeft", "ShiftRight"]);
    expect(shiftCodesForChar(")")).toEqual(["ShiftLeft", "ShiftRight"]);
    // A raw Preeti sequence key for a half form (Shift+D produces म्).
    expect(shiftCodesForChar("D")).toEqual(["ShiftLeft", "ShiftRight"]);
    expect(shiftCodesForChar("m")).toEqual([]);
    expect(shiftCodesForChar(";")).toEqual([]);
    expect(shiftCodesForChar(" ")).toEqual([]);
    expect(shiftCodesForChar("")).toEqual([]);
  });
});

describe("category mapping", () => {
  it("maps old levels and defaults unknown to all", () => {
    expect(mapLevelToCategory("home-row")).toBe("home");
    expect(mapLevelToCategory("top-row")).toBe("top");
    expect(mapLevelToCategory("bottom-row")).toBe("bottom");
    expect(mapLevelToCategory("nope")).toBe("all");
    expect(
      lessonsForClassic(
        [
          { id: "a", layout: "traditional", title: "t", prompt: "x", order: 1, level: "home-row" },
          { id: "b", layout: "traditional", title: "t", prompt: "x", order: 2 },
        ],
        "home",
        1,
      ).map((l) => l.id),
    ).toEqual(["a"]);
  });
});

describe("keyboard geometry", () => {
  it("has five rows, space key, and one red target for म and space", () => {
    const rows = classicRowsFor("traditional");
    expect(rows.length).toBe(5);
    expect(rows.flat().some((k) => k.code === "Space" && k.kind === "space")).toBe(true);
    expect(codeForNextUnit("म", "traditional")).toBe("KeyD");
    expect(codeForNextUnit(" ", "traditional")).toBe("Space");
    expect(codeForNextUnit("a", "qwerty")).toBe("KeyA");
  });

  it("lights the first key of a multi-key traditional unit", () => {
    expect(codeForNextUnit("सि", "traditional")).toBe("KeyL");
    expect(codeForNextUnit("आ", "traditional")).toBe("KeyC");
    expect(codeForNextUnit("फ", "traditional")).toBe("KeyK");
  });

  it("lights the first roman key of a romanized unit (spec 0022)", () => {
    expect(codeForNextUnit("क", "romanized")).toBe("KeyK");
    expect(codeForNextUnit("आ", "romanized")).toBe("KeyA");
    expect(codeForNextUnit("ट", "romanized")).toBe("KeyT");
    expect(codeForNextUnit(" ", "romanized")).toBe("Space");
    expect(codeForNextUnit("क्ष", "romanized")).toBe("");
  });

  it("resolves shifted punctuation and brackets to their physical key", () => {
    // Regression: shifted symbols returned "" so the target key and Shift never lit.
    expect(codeForNextUnit(")", "qwerty")).toBe("Digit0");
    expect(codeForNextUnit("(", "qwerty")).toBe("Digit9");
    expect(codeForNextUnit(":", "qwerty")).toBe("Semicolon");
    expect(codeForNextUnit("?", "qwerty")).toBe("Slash");
    expect(codeForNextUnit('"', "qwerty")).toBe("Quote");
    expect(codeForNextUnit("{", "qwerty")).toBe("BracketLeft");
    expect(codeForNextUnit("}", "qwerty")).toBe("BracketRight");
    expect(codeForNextUnit("|", "qwerty")).toBe("Backslash");
    expect(codeForNextUnit("_", "qwerty")).toBe("Minus");
    // Capitals still resolve through the lowercase base.
    expect(codeForNextUnit("E", "qwerty")).toBe("KeyE");
  });
});

describe("keycap glyph casing (issue #21)", () => {
  it("returns lowercase letter mains for qwerty and romanized", () => {
    for (const layout of ["qwerty", "romanized"] as const) {
      // Explicit acceptance example.
      expect(glyphForKey(keyFor(layout, "KeyA"), layout).main).toBe("a");
      for (const code of LETTER_KEY_CODES) {
        const glyph = glyphForKey(keyFor(layout, code), layout);
        expect(glyph.main, `${layout} ${code}`).toMatch(/^[a-z]$/);
        // The uppercase twin is not repeated as a sub-label.
        expect(glyph.alt, `${layout} ${code}`).toBeUndefined();
      }
    }
  });

  it("keeps shifted symbols as alt sub-labels on digits and punctuation", () => {
    const cases: Array<{ code: string; main: string; alt: string }> = [
      { code: "Backquote", main: "`", alt: "~" },
      { code: "Digit1", main: "1", alt: "!" },
      { code: "Digit9", main: "9", alt: "(" },
      { code: "Digit0", main: "0", alt: ")" },
      { code: "Minus", main: "-", alt: "_" },
      { code: "Equal", main: "=", alt: "+" },
      { code: "BracketLeft", main: "[", alt: "{" },
      { code: "BracketRight", main: "]", alt: "}" },
      { code: "Backslash", main: "\\", alt: "|" },
      { code: "Semicolon", main: ";", alt: ":" },
      { code: "Quote", main: "'", alt: '"' },
      { code: "Comma", main: ",", alt: "<" },
      { code: "Period", main: ".", alt: ">" },
      { code: "Slash", main: "/", alt: "?" },
    ];
    for (const layout of ["qwerty", "romanized"] as const) {
      for (const c of cases) {
        const glyph = glyphForKey(keyFor(layout, c.code), layout);
        expect(glyph.main, `${layout} ${c.code} main`).toBe(c.main);
        expect(glyph.alt, `${layout} ${c.code} alt`).toBe(c.alt);
      }
    }
  });

  it("leaves traditional Preeti glyphs and their alt unchanged", () => {
    // KeyD base "d" maps to म and shifted "D" to the half form म्.
    const d = glyphForKey(keyFor("traditional", "KeyD"), "traditional");
    expect(d.main).toBe("म");
    expect(d.alt).toBe("म्");
    // A key whose shifted glyph duplicates the main still drops the alt.
    const rows = classicRowsFor("traditional");
    for (const key of rows.flat()) {
      if (key.kind !== "char") continue;
      const glyph = glyphForKey(key, "traditional");
      expect(glyph.main, key.code).not.toMatch(/[A-Z]/);
      if (glyph.alt !== undefined) expect(glyph.alt, key.code).not.toBe(glyph.main);
    }
  });
});

describe("capital target keycap (issue #21 follow-up)", () => {
  it("flips only the key that produces the due uppercase letter", () => {
    const e = keyFor("qwerty", "KeyE");
    expect(glyphForKey(e, "qwerty", "E")).toEqual({ main: "E" });
    // Every other key keeps its lowercase label even while E is due.
    expect(glyphForKey(keyFor("qwerty", "KeyA"), "qwerty", "E").main).toBe("a");
    expect(glyphForKey(keyFor("qwerty", "KeyD"), "qwerty", "E").main).toBe("d");
    // A lowercase due char never capitalizes the key.
    expect(glyphForKey(e, "qwerty", "e")).toEqual({ main: "e" });
  });

  it("promotes a due shifted symbol to the main glyph but keeps resting sub-labels", () => {
    const semi = keyFor("qwerty", "Semicolon");
    // Resting label keeps ";" main with ":" as the small shifted sub-label.
    expect(glyphForKey(semi, "qwerty")).toEqual({ main: ";", alt: ":" });
    // While ":" is the target, the lit cap shows the exact due character.
    expect(glyphForKey(semi, "qwerty", ":")).toEqual({ main: ":" });

    const zero = keyFor("qwerty", "Digit0");
    expect(glyphForKey(zero, "qwerty")).toEqual({ main: "0", alt: ")" });
    expect(glyphForKey(zero, "qwerty", ")")).toEqual({ main: ")" });

    // An unshifted due char keeps the ordinary base main + shifted alt.
    expect(glyphForKey(semi, "qwerty", ";")).toEqual({ main: ";", alt: ":" });
  });

  it("never replaces a Traditional Devanagari glyph with a raw uppercase key", () => {
    // A Traditional half form like म् is typed with raw Shift+D, but the
    // prompt unit passed in is the Devanagari unit, not the raw "D".
    const d = keyFor("traditional", "KeyD");
    expect(glyphForKey(d, "traditional", "म्")).toEqual({ main: "म", alt: "म्" });
    // Even a stray uppercase due char must not alter the Traditional branch.
    expect(glyphForKey(d, "traditional", "D")).toEqual({ main: "म", alt: "म्" });
  });

  it("leaves Romanized Devanagari units lowercase on the physical cap", () => {
    const k = keyFor("romanized", "KeyK");
    expect(glyphForKey(k, "romanized", "क").main).toBe("k");
  });
});
