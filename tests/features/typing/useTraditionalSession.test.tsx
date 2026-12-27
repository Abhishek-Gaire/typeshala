/** Traditional session tests (spec 0007, AC-2, AC-3, AC-4, AC-5; spec 0018 S2). */
import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useTraditionalSession,
  usePreetiSequenceHint,
} from "../../../src/features/typing/useTraditionalSession";
import lessons from "../../../src/data/lessons/ne-traditional.json";
import { sequenceForPreeti, splitUnits } from "../../../src/domain/preeti";
import type { Lesson } from "../../../src/domain/datastore";

function setup(prompt: string, fingerGuidance = true) {
  return renderHook(() => useTraditionalSession(prompt, fingerGuidance));
}

function typeKeys(current: { typeChar: (c: string) => void }, keys: string[]) {
  for (const key of keys) {
    act(() => {
      current.typeChar(key);
    });
  }
}

describe("useTraditionalSession", () => {
  it("types a conjunct prompt with true sequences and finishes (covers AC-2)", () => {
    const { result } = setup("क्षमा");
    typeKeys(result.current, ["I"]);
    expect(result.current.done).toBe(false);
    expect(result.current.typed).toBe("क्ष");
    typeKeys(result.current, ["d", "f"]);
    expect(result.current.typed).toBe("क्षमा");
    expect(result.current.done).toBe(true);
    expect(result.current.accuracy).toBe(100);
  });

  it("steps the lit key through a pending sequence (covers AC-3)", () => {
    const { result } = setup("आ");
    expect(result.current.hint).toBe("C");
    act(() => {
      result.current.typeChar("c");
    });
    expect(result.current.hint).toBe("F");
    expect(result.current.sequenceHint).toBe("f");
    expect(result.current.typed).toBe("");
  });

  it("keeps raw sequence chars for Shift detection (म needs none, म् needs Shift)", () => {
    const { result: plain } = setup("म");
    expect(plain.current.sequenceHint).toBe("d");
    const { result: half } = setup("म्");
    expect(half.current.sequenceHint).toBe("D");
  });

  it("surfaces a pending pre-posed mark before its base (covers AC-3)", () => {
    const { result } = setup("कि");
    expect(result.current.pendingMark).toBe("");
    act(() => {
      result.current.typeChar("l");
    });
    expect(result.current.pendingMark).toBe("ि");
    expect(result.current.typed).toBe("");
    typeKeys(result.current, ["s"]);
    expect(result.current.pendingMark).toBe("");
    expect(result.current.typed).toBe("कि");
  });

  it("guides the pre-posed i-matra before its consonant (covers AC-3)", () => {
    const { result } = setup("सि");
    expect(result.current.hint).toBe("L");
    expect(result.current.sequenceHint).toBe("l;");
    act(() => {
      result.current.typeChar("l");
    });
    expect(result.current.hint).toBe(";");
    expect(result.current.sequenceHint).toBe(";");
    act(() => {
      result.current.typeChar(";");
    });
    expect(result.current.typed).toBe("सि");
  });

  it("settles an extendable short unit that matches the drill right away", () => {
    const { result } = setup("प");
    typeKeys(result.current, ["k"]);
    expect(result.current.typed).toBe("प");
    expect(result.current.done).toBe(true);
    expect(result.current.accuracy).toBe(100);
  });

  it("still holds k for फ until its modifier arrives", () => {
    const { result } = setup("फ");
    act(() => {
      result.current.typeChar("k");
    });
    expect(result.current.typed).toBe("");
    typeKeys(result.current, ["m"]);
    expect(result.current.typed).toBe("फ");
  });

  it("advances through मपव without a double press (covers AC-3)", () => {
    const { result } = setup("मपव");
    typeKeys(result.current, ["d", "k", "j"]);
    expect(result.current.typed).toBe("मपव");
    expect(result.current.done).toBe(true);
  });

  it("holds the cursor on a wrong key and advances on the right one", () => {
    const { result } = setup("क");
    typeKeys(result.current, ["g", "a"]);
    expect(result.current.typed).toBe("");
    expect(result.current.keystrokes).toBe(2);
    expect(result.current.errorHits).toBe(2);
    expect(result.current.wrongKey).toBe("a");
    typeKeys(result.current, ["s"]);
    expect(result.current.typed).toBe("क");
    expect(result.current.errorHits).toBe(2);
    expect(result.current.wrongKey).toBe(null);
  });

  it("never keeps a wrong key in the pending buffer (spec 0022 check)", () => {
    const { result } = setup("म");
    act(() => {
      result.current.typeChar("g");
    });
    expect(result.current.errorHits).toBe(1);
    // The miss dropped the pending keys, so the right key finishes the unit
    // without a second hit: no backspace needed to shake a wrong key loose.
    typeKeys(result.current, ["d"]);
    expect(result.current.typed).toBe("म");
    expect(result.current.errorHits).toBe(1);
  });

  it("clears the pending buffer first on backspace (covers AC-5)", () => {
    const { result } = setup("थ");
    act(() => {
      result.current.typeChar("y");
      result.current.backspace();
      result.current.typeChar("y");
    });
    expect(result.current.typed).toBe("थ");
    expect(result.current.errorHits).toBe(0);
  });

  it("builds a traditional attempt with unit indexes for save (covers AC-4)", () => {
    const { result } = setup("क्ष");
    typeKeys(result.current, ["I"]);
    const attempt = result.current.buildAttempt("nt-conjunct", "2026-09-15T00:00:00Z", 1000);
    expect(attempt.layout).toBe("traditional");
    expect(attempt.lessonId).toBe("nt-conjunct");
    expect(attempt.completed).toBe(true);
    expect(attempt.errors).toEqual([]);
  });

  it("keeps a pending prefix free of error hits (covers AC-5)", () => {
    const { result } = setup("आ");
    act(() => {
      result.current.typeChar("c");
    });
    expect(result.current.typed).toBe("");
    expect(result.current.keystrokes).toBe(1);
    expect(result.current.errorHits).toBe(0);
    expect(result.current.done).toBe(false);
  });

  it("exposes typed units for per unit coloring (covers AC-2)", () => {
    const { result } = setup("क्षमा");
    typeKeys(result.current, ["I", "d"]);
    expect(result.current.units).toEqual(["क्ष", "म"]);
  });

  it("counts units not chars in attempt WPM (covers AC-5)", () => {
    const { result } = setup("क्षमा");
    typeKeys(result.current, ["I", "d", "f"]);
    const attempt = result.current.buildAttempt("nt-conjunct", "2026-09-15T00:00:00Z", 60000);
    expect(attempt.wpm).toBe(0.6);
  });

  it("types nau end to end with the new au sequence (spec 0018 AC-2)", () => {
    const { result } = setup("नौ");
    expect(result.current.sequenceHint).toBe("g");
    typeKeys(result.current, ["g"]);
    expect(result.current.typed).toBe("न");
    expect(result.current.sequenceHint).toBe("f}");
    typeKeys(result.current, ["f", "}"]);
    expect(result.current.typed).toBe("नौ");
    expect(result.current.done).toBe(true);
  });

  it("holds f pending for the o mark then commits on the second press (spec 0018 AC-4)", () => {
    const { result } = setup("ो");
    act(() => {
      result.current.typeChar("f");
    });
    expect(result.current.typed).toBe("");
    expect(result.current.done).toBe(false);
    expect(result.current.keystrokes).toBe(1);
    expect(result.current.sequenceHint).toBe("]");
    typeKeys(result.current, ["]"]);
    expect(result.current.typed).toBe("ो");
    expect(result.current.done).toBe(true);
  });

  it("settles the aa mark on the f press when aa is the expected unit (spec 0018 AC-4)", () => {
    const { result } = setup("का");
    typeKeys(result.current, ["s", "f"]);
    expect(result.current.typed).toBe("का");
    expect(result.current.done).toBe(true);
    expect(result.current.keystrokes).toBe(2);
  });

  it("lights the corrected key and finger for each new unit (covers spec 0018 S2)", () => {
    const { result: marks } = setup("ो");
    expect(marks.current.hint).toBe("F");
    typeKeys(marks.current, ["f"]);
    expect(marks.current.hint).toBe("]");
    expect(marks.current.sequenceHint).toBe("]");
    expect(marks.current.finger).toBe("pinky");

    const { result: au } = setup("ौ");
    expect(au.current.hint).toBe("F");
    typeKeys(au.current, ["f"]);
    expect(au.current.hint).toBe("}");
    expect(au.current.sequenceHint).toBe("}");
    expect(au.current.finger).toBe("pinky");

    const { result: nga } = setup("ङ");
    expect(nga.current.hint).toBe(",");
    expect(nga.current.finger).toBe("middle");

    const { result: halfBha } = setup("भ्");
    expect(halfBha.current.hint).toBe("E");
    expect(halfBha.current.finger).toBe("middle");

    const { result: halfDha } = setup("ध्");
    expect(halfDha.current.hint).toBe("W");
    expect(halfDha.current.finger).toBe("ring");
  });

  it("types each new tail lesson end to end without errors (covers lesson AC-1, AC-2)", () => {
    const tail = (lessons as Lesson[]).filter((lesson) => lesson.order >= 25);
    expect(tail).toHaveLength(3);
    for (const lesson of tail) {
      const { result } = setup(lesson.prompt);
      for (const unit of splitUnits(lesson.prompt)) {
        if (unit === " ") {
          typeKeys(result.current, [" "]);
          continue;
        }
        const sequence = sequenceForPreeti(unit);
        expect(sequence).not.toBe("");
        typeKeys(result.current, Array.from(sequence));
      }
      expect(result.current.typed).toBe(lesson.prompt);
      expect(result.current.done).toBe(true);
      expect(result.current.errorHits).toBe(0);
    }
  });
});

describe("useTraditionalSession rare conjunct rows (spec 0021)", () => {
  it("settles the pending base letter at once when the drill expects it (covers AC-4)", () => {
    // Eight keys now hold for one key, so द, ह, and र must still commit on
    // the press rather than wait. That is the whole wait is invisible claim.
    for (const [prompt, key] of [
      ["द", "b"],
      ["ह", "x"],
      ["र", "/"],
      ["ङ", ","],
    ] as const) {
      const { result } = setup(prompt);
      typeKeys(result.current, [key]);
      expect(result.current.typed, prompt).toBe(prompt);
      expect(result.current.done, prompt).toBe(true);
      expect(result.current.accuracy, prompt).toBe(100);
    }
  });

  it("lights each key of a three key letter in turn (covers AC-5)", () => {
    const { result } = setup("ट्ट");
    expect(result.current.hint).toBe("6");
    expect(result.current.sequenceHint).toBe("6\\6");
    typeKeys(result.current, ["6"]);
    expect(result.current.typed).toBe("");
    expect(result.current.hint).toBe("\\");
    expect(result.current.sequenceHint).toBe("\\6");
    typeKeys(result.current, ["\\"]);
    expect(result.current.typed).toBe("");
    expect(result.current.hint).toBe("6");
    expect(result.current.sequenceHint).toBe("6");
    typeKeys(result.current, ["6"]);
    expect(result.current.typed).toBe("ट्ट");
    expect(result.current.done).toBe(true);
    expect(result.current.accuracy).toBe(100);
  });

  it("types each rare letter end to end through the session (covers AC-2)", () => {
    for (const [unit, keys] of [
      ["ट्ट", ["6", "\\", "6"]],
      ["द्व", ["b", "\\", "j"]],
      ["हृ", ["x", "["]],
      ["रू", ["/", '"']],
      ["ह्र", ["X", "/"]],
    ] as const) {
      const { result } = setup(unit);
      typeKeys(result.current, [...keys]);
      expect(result.current.typed, unit).toBe(unit);
      expect(result.current.done, unit).toBe(true);
      expect(result.current.errorHits, unit).toBe(0);
    }
  });

  it("guides the two key letters one step at a time (covers AC-5)", () => {
    // x[, /" and X/ are two key rows, so the hint must advance exactly once.
    for (const [unit, keys] of [
      ["हृ", ["x", "["]],
      ["रू", ["/", '"']],
      ["ह्र", ["X", "/"]],
    ] as const) {
      const { result } = setup(unit);
      expect(result.current.sequenceHint, unit).toBe(keys.join(""));
      typeKeys(result.current, [keys[0]]);
      expect(result.current.typed, `${unit} after one key`).toBe("");
      expect(result.current.sequenceHint, `${unit} remaining`).toBe(keys[1]);
      expect(result.current.hint, `${unit} next hint`).toBe(
        keys[1] === keys[1].toUpperCase() && keys[1] !== "/" ? keys[1] : keys[1].toUpperCase(),
      );
      typeKeys(result.current, [keys[1]]);
      expect(result.current.typed, unit).toBe(unit);
      expect(result.current.errorHits, unit).toBe(0);
    }
  });

  it("accepts a passthrough prompt unit when typed as itself (issue #13)", () => {
    const { result } = setup("क{");
    typeKeys(result.current, ["s"]);
    expect(result.current.typed).toBe("क");
    act(() => {
      result.current.typeChar("{");
    });
    expect(result.current.typed).toBe("क{");
    expect(result.current.done).toBe(true);
    expect(result.current.errorHits).toBe(0);
  });

  it("rejects a wrong key for a passthrough prompt unit (issue #13)", () => {
    const { result } = setup("क{");
    typeKeys(result.current, ["s"]);
    act(() => {
      result.current.typeChar("s");
    });
    expect(result.current.typed).toBe("क");
    expect(result.current.errorHits).toBe(1);
    expect(result.current.wrongKey).toBe("s");
  });

  it("counts a rare letter as one unit of score, not three (covers AC-2)", () => {
    // The whole point of the change: a perfect ट्ट must score the same per
    // letter as a perfect क, and WPM is units per minute by design. calcWpm
    // divides by 5 for the standard word convention, so one unit in sixty
    // seconds is 0.2 wpm; a three key letter is no longer credited as three.
    const { result: rare } = setup("ट्ट");
    typeKeys(rare.current, ["6", "\\", "6"]);
    const rareAttempt = rare.current.buildAttempt("t", "2026-09-30T00:00:00Z", 60000);
    expect(rareAttempt.wpm).toBe(0.2);

    const { result: plain } = setup("क");
    typeKeys(plain.current, ["s"]);
    const plainAttempt = plain.current.buildAttempt("t", "2026-09-30T00:00:00Z", 60000);
    expect(plainAttempt.wpm).toBe(rareAttempt.wpm);
    expect(rareAttempt.errors).toEqual([]);
  });

  it("scores a space after a stuck halant buffer as a miss and drops the keys (covers AC-9)", () => {
    // Accepted regression: 6\ has no exact row, so the keys cannot be
    // flushed. No valid Nepali word carries a dead ट, so the learner types
    // the right key next anyway.
    const { result } = setup("ट्ट ब");
    typeKeys(result.current, ["6", "\\"]);
    expect(result.current.typed).toBe("");
    typeKeys(result.current, [" "]);
    expect(result.current.typed).toBe("");
    expect(result.current.keystrokes).toBe(3);
    expect(result.current.errorHits).toBe(1);
    expect(result.current.wrongKey).toBe(" ");
    // The drill recovers: typing the full letter from a clean buffer works.
    typeKeys(result.current, ["6", "\\", "6", " "]);
    expect(result.current.typed).toBe("ट्ट ");
    expect(result.current.errorHits).toBe(1);
  });
});

describe("usePreetiSequenceHint", () => {
  it("returns the full sequence for the next unit", () => {
    expect(usePreetiSequenceHint("क्षमा", [])).toBe("I");
    expect(usePreetiSequenceHint("क्षमा", ["क्ष"])).toBe("d");
  });

  it("returns empty for spaces and finished prompts", () => {
    expect(usePreetiSequenceHint("अ आ", ["अ"])).toBe("");
    expect(usePreetiSequenceHint("अ", ["अ"])).toBe("");
  });
});
