/** Tap to type on the app board (spec 0016): board taps drive the session. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ClassicScreen } from "../../../src/features/classic/ClassicScreen";
import { ENGLISH_CLASSIC_DRILL_LINES } from "../../../src/domain/englishClassicDrillLines";
import { playCorrectKeySound, playWrongKeySound } from "../../../src/infrastructure/sound";
import type { StringKey } from "../../../src/i18n/keys";

vi.mock("../../../src/infrastructure/sound", () => ({
  playWrongKeySound: vi.fn(),
  playCorrectKeySound: vi.fn(),
}));

const text = (key: StringKey): string => key;

afterEach(() => {
  vi.clearAllMocks();
});

describe("ClassicScreen tap input", () => {
  it("types free text from board taps with no device keyboard path", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "KeyH" }));
    fireEvent.click(screen.getByRole("button", { name: "KeyI" }));
    expect(screen.getByText("hi")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Backspace" }));
    // Scope to the typed paragraph: the KeyH cap now prints lowercase "h" too (issue #21).
    expect(screen.getByText("h", { selector: "p" })).toBeDefined();
  });

  it("shows Devanagari in free typing on the Traditional layout (issue #9)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="traditional"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "d", code: "KeyD" });
    fireEvent.keyDown(box, { key: "k", code: "KeyK" });
    expect(screen.getByText("मप")).toBeDefined();
    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    expect(box.textContent).not.toContain("मप");
    expect(screen.getByText("म", { selector: "p" })).toBeDefined();
  });

  it("shows Devanagari in free typing on the Romanized layout (issue #9)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    for (const key of "mama") {
      fireEvent.keyDown(box, { key, code: `Key${key.toUpperCase()}` });
    }
    expect(screen.getByText("मम")).toBeDefined();
  });

  it("keeps a pending prefix visible when the next key breaks the sequence (issue #12)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    for (const key of "ne") {
      fireEvent.keyDown(box, { key, code: `Key${key.toUpperCase()}` });
    }
    expect(screen.getByText("ne")).toBeDefined();
  });

  it("drills free-typed Traditional text, never saves it, and returns to the text (issue #11)", () => {
    const done: unknown[] = [];
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="traditional"
        text={text}
        onDone={(attempt) => done.push(attempt)}
        onStats={() => {}}
      />,
    );
    let box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "d", code: "KeyD" });
    fireEvent.keyDown(box, { key: "k", code: "KeyK" });
    expect(screen.getByText("मप")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "free.drill" }));
    box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "d", code: "KeyD" });
    expect(screen.getByLabelText("typed").textContent).toContain("म");
    fireEvent.keyDown(box, { key: "k", code: "KeyK" });
    // Completion resets for a replay and saves nothing.
    expect(screen.getByLabelText("typed").textContent).toBe("_");
    expect(done).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "free.typing" }));
    expect(screen.getByText("मप")).toBeDefined();
  });

  it("drills free-typed Romanized text (issue #11)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    let box = screen.getByRole("textbox");
    box.focus();
    expect(screen.queryByRole("button", { name: "free.drill" })).toBeNull();
    for (const key of "mama") {
      fireEvent.keyDown(box, { key, code: `Key${key.toUpperCase()}` });
    }
    fireEvent.click(screen.getByRole("button", { name: "free.drill" }));
    box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "m", code: "KeyM" });
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    expect(screen.getByLabelText("typed").textContent).toContain("म");
    fireEvent.keyDown(box, { key: "m", code: "KeyM" });
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    expect(screen.getByLabelText("typed").textContent).toBe("_");
  });

  it("drills free-typed English text (issue #11)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    let box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "h", code: "KeyH" });
    fireEvent.keyDown(box, { key: "i", code: "KeyI" });
    fireEvent.click(screen.getByRole("button", { name: "free.drill" }));
    box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "h", code: "KeyH" });
    expect(screen.getByLabelText("typed").textContent).toContain("h");
    fireEvent.keyDown(box, { key: "i", code: "KeyI" });
    expect(screen.getByLabelText("typed").textContent).toBe("_");
  });

  it("drills free-typed text containing the unmapped `{` (issue #13)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="traditional"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    let box = screen.getByRole("textbox");
    box.focus();
    for (const k of "xflb{s") {
      fireEvent.keyDown(box, { key: k, code: k === "{" ? "BracketLeft" : `Key${k.toUpperCase()}` });
    }
    expect(screen.getByText("हादि{क")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "free.drill" }));
    box = screen.getByRole("textbox");
    for (const k of "xflb{s") {
      fireEvent.keyDown(box, { key: k, code: k === "{" ? "BracketLeft" : `Key${k.toUpperCase()}` });
    }
    // The drill completes with the `{` kept as a passthrough unit.
    expect(screen.getByLabelText("typed").textContent).toBe("_");
  });

  it("drills free-typed Romanized text containing a passthrough letter (issue #13)", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    let box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "m", code: "KeyM" });
    // Scope to the typed paragraph: the KeyM cap now prints lowercase "m" too (issue #21).
    expect(screen.getByText("m", { selector: "p" })).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "free.drill" }));
    box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "m", code: "KeyM" });
    expect(screen.getByLabelText("typed").textContent).toBe("_");
  });

  it("advances the drill on the expected tap and holds on a wrong tap", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    // Home L1 now opens on "aaa …", so KeyS is the wrong tap and KeyA advances.
    const typedBefore = screen.getByLabelText("typed").textContent;
    expect(typedBefore).toBe("_");
    fireEvent.click(screen.getByRole("button", { name: "KeyS" }));
    expect(screen.getByLabelText("typed").textContent).toBe(typedBefore);
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(screen.getByLabelText("typed").textContent).toBe("a_");
  });

  it("shows English source lines one at a time and returns to the previous line on backspace", () => {
    const done: unknown[] = [];
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        onDone={(attempt) => done.push(attempt)}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    const [first, second] = ENGLISH_CLASSIC_DRILL_LINES["cl-home-1-en"];
    const reference = screen.getByLabelText("reference");
    expect(reference.textContent).toBe(first);
    // English lines wrap inside the prompt container while keeping spaces.
    expect(reference.className).toContain("whitespace-pre-wrap");
    expect(reference.className).toContain("wrap-break-word");
    for (const key of first) fireEvent.keyDown(box, { key });
    expect(screen.getByLabelText("reference").textContent).toBe(second);
    // A run abandoned before line 43 is not saved.
    expect(done).toHaveLength(0);
    fireEvent.keyDown(box, { key: "d" });
    expect(screen.getByLabelText("reference").textContent).toBe(second);
    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    expect(screen.getByLabelText("reference").textContent).toBe(first);
    expect(screen.getByLabelText("typed").textContent.replace("_", "")).toBe(first.slice(0, -1));
  });

  it("supports shifted English characters from the on screen keyboard", () => {
    render(
      <ClassicScreen
        screen="all"
        level={3}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "ShiftLeft" }));
    fireEvent.click(screen.getByRole("button", { name: "KeyM" }));
    expect(screen.getByLabelText("typed").textContent).toContain("M");
    expect(screen.getByLabelText("reference").textContent).toBe(
      "Mount Everest (8,849 m) Mount Everest",
    );
  });

  it("restarts an incomplete English run without saving it", () => {
    const done: unknown[] = [];
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        onDone={(attempt) => done.push(attempt)}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    const first = ENGLISH_CLASSIC_DRILL_LINES["cl-home-1-en"][0];
    fireEvent.keyDown(box, { key: first[0] });
    expect(screen.getByLabelText("typed").textContent).not.toBe("_");
    fireEvent.click(screen.getByRole("button", { name: "typing.restart" }));
    expect(done).toHaveLength(0);
    expect(screen.getByLabelText("reference").textContent).toBe(first);
    expect(screen.getByLabelText("typed").textContent).toBe("_");
  });

  it("saves once after all 43 English lines with cumulative accuracy and speed", () => {
    let now = 0;
    vi.spyOn(Date, "now").mockImplementation(() => {
      now += 1000;
      return now;
    });
    const done: Array<{ accuracy: number; wpm: number; lessonId: string }> = [];
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        onDone={(attempt) =>
          done.push({
            accuracy: attempt.accuracy,
            wpm: attempt.wpm,
            lessonId: attempt.lessonId,
          })
        }
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    const lines = ENGLISH_CLASSIC_DRILL_LINES["cl-home-1-en"];
    fireEvent.keyDown(box, { key: "x" });
    for (const line of lines) {
      for (const key of line) fireEvent.keyDown(box, { key });
    }

    expect(done).toHaveLength(1);
    const attempt = done[0];
    expect(attempt.lessonId).toBe("cl-home-1-en");
    expect(attempt.accuracy).toBe(99.9);
    expect(attempt.wpm).toBeGreaterThan(0);
    expect(screen.getByLabelText("reference").textContent).toBe(lines[0]);
    expect(screen.getByLabelText("typed").textContent).toBe("_");
  }, 20_000); // Types 43 full lines, which can pass the 5 s default on slow machines.

  it("lights the pre-posed i-matra key, then its consonant, for सि", () => {
    render(
      <ClassicScreen
        screen="home"
        level={2}
        layout="traditional"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const current = (name: string) =>
      screen.getByRole("button", { name }).getAttribute("aria-current");
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(current("KeyL")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "KeyL" }));
    expect(current("Semicolon")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Semicolon" }));
    expect(screen.getByLabelText("typed").textContent).toContain("बसि");
  });

  it("shows the pre-posed i-matra at once while its base is awaited", () => {
    render(
      <ClassicScreen
        screen="home"
        level={3}
        layout="traditional"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "Semicolon" }));
    expect(screen.getByLabelText("typed").textContent).toBe("बस_");
    fireEvent.click(screen.getByRole("button", { name: "KeyL" }));
    const typed = screen.getByLabelText("typed");
    expect(typed.textContent).toBe("बसकि_");
    expect(typed.querySelector('[data-pending="true"]')?.textContent).toBe("कि");
    expect(screen.getByRole("button", { name: "KeyS" }).getAttribute("aria-current")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "KeyS" }));
    expect(screen.getByLabelText("typed").textContent).toContain("बसकि");
  });

  it("never summons the device keyboard from a touch on the practice box", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    // fireEvent returns false when the event was canceled.
    expect(fireEvent.pointerDown(box, { pointerType: "touch" })).toBe(false);
    expect(fireEvent.pointerDown(box, { pointerType: "mouse" })).toBe(true);
  });

  it("guides a romanized drill by roman key and types it by tap (spec 0022 AC-3)", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const current = (name: string) =>
      screen.getByRole("button", { name }).getAttribute("aria-current");
    // Home L1 romanized opens on a home key char, so the lit key is the
    // first roman letter of its sequence.
    expect(current("KeyA")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(screen.getByLabelText("typed").textContent).toContain("अअअ");
    expect(current("Space")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Space" }));
    expect(current("KeyH")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "KeyH" }));
    expect(current("KeyA")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(screen.getByLabelText("typed").textContent).toContain("ह");
  });

  it("clears the pending roman buffer before a char on backspace (spec 0022 AC-4)", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    expect(screen.getByLabelText("typed").textContent).toContain("अअअ");
  });

  it("prints the spaced roman finger hint for a multi key unit (spec 0022 AC-3)", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "Space" }));
    expect(screen.getByText("h a")).toBeDefined();
  });

  it("marks the wrong roman key, first as a pressed miss then as a held mark (spec 0022 AC-4)", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="romanized"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    fireEvent.keyDown(box, { key: "x", code: "KeyX" });
    expect(screen.getByRole("button", { name: "KeyX" }).className).toContain("f97316");
    // The next key moves the press flash, and a held pending key keeps the
    // wrong key marked until the sequence resolves.
    fireEvent.keyDown(box, { key: "k", code: "KeyK" });
    expect(screen.getByRole("button", { name: "KeyX" }).className).toContain("ffcccc");
  });

  it("saves a finished romanized drill with layout romanized (spec 0022 AC-4)", () => {
    const done: Array<{ layout: string; lessonId: string }> = [];
    render(
      <ClassicScreen
        screen="all"
        level={3}
        layout="romanized"
        text={text}
        onDone={(attempt) => {
          done.push({ layout: attempt.layout, lessonId: attempt.lessonId });
        }}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    // नमन मगन कमल नयन पवन सरल, key by key.
    const keys = [
      "n",
      "a",
      "m",
      "a",
      "n",
      "a",
      " ",
      "m",
      "a",
      "g",
      "a",
      "n",
      "a",
      " ",
      "k",
      "a",
      "m",
      "a",
      "l",
      "a",
      " ",
      "n",
      "a",
      "y",
      "a",
      "n",
      "a",
      " ",
      "p",
      "a",
      "v",
      "a",
      "n",
      "a",
      " ",
      "s",
      "a",
      "r",
      "a",
      "l",
      "a",
    ];
    for (const key of keys) {
      fireEvent.keyDown(box, { key });
    }
    expect(done).toHaveLength(1);
    expect(done[0]).toEqual({ layout: "romanized", lessonId: "cl-all-3-rn" });
  });
});

describe("ClassicScreen All review rows (spec 0019)", () => {
  it("shows the cross row All L1 prompt in English and lights its first key (covers AC-1, AC-5)", () => {
    render(
      <ClassicScreen
        screen="all"
        level={1}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    expect(screen.getByRole("textbox").getAttribute("aria-label")).toBe("All L1");
    expect(screen.getByLabelText("reference").textContent).toBe(
      ENGLISH_CLASSIC_DRILL_LINES["cl-all-1-en"][0],
    );
    expect(screen.getByRole("button", { name: "KeyP" }).getAttribute("aria-current")).toBe("true");
  });

  it("shows the cross row All L2 prompt in Traditional (covers AC-4, AC-5)", () => {
    render(
      <ClassicScreen
        screen="all"
        level={2}
        layout="traditional"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    expect(screen.getByRole("textbox").getAttribute("aria-label")).toBe("All L2");
    expect(screen.getByLabelText("reference").textContent).toContain("बसित्र");
  });

  it("lights both Shift keys with a capital prompt head (issue #22)", () => {
    const { container } = render(
      <ClassicScreen
        screen="all"
        level={3}
        layout="qwerty"
        text={text}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "KeyM" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("button", { name: "ShiftLeft" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "ShiftRight" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(container.querySelectorAll('[aria-current="true"]')).toHaveLength(3);
    // The lit target cap mirrors the prompt's uppercase M (issue #21 follow-up).
    expect(within(screen.getByRole("button", { name: "KeyM" })).getByText("M")).toBeDefined();
  });
});

describe("ClassicScreen wrong-key sound (issue #23)", () => {
  it("plays on a wrong physical key and stays silent on correct keys and Backspace", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        sound={true}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    // Home L1 opens on "aaa …", so KeyA is correct and KeyS is wrong.
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    expect(playWrongKeySound).not.toHaveBeenCalled();

    fireEvent.keyDown(box, { key: "s", code: "KeyS" });
    expect(playWrongKeySound).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    expect(playWrongKeySound).toHaveBeenCalledTimes(1);
  });

  it("plays on a wrong on-screen tap and stays silent on a correct tap", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        sound={true}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    // Home L1 opens on "aaa …", so KeyS is wrong and KeyA is correct.
    fireEvent.click(screen.getByRole("button", { name: "KeyS" }));
    expect(playWrongKeySound).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(playWrongKeySound).toHaveBeenCalledTimes(1);
  });

  it("does not play when sound is off (physical and tap)", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        sound={false}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    // Wrong physical key, wrong tap, then Backspace: all silent when sound is off.
    fireEvent.keyDown(box, { key: "s", code: "KeyS" });
    fireEvent.click(screen.getByRole("button", { name: "KeyS" }));
    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    expect(playWrongKeySound).not.toHaveBeenCalled();
  });
});

describe("ClassicScreen correct-key click sound (issue #37)", () => {
  it("plays on a correct physical key and a correct on-screen tap, once each", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        sound={true}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    // Home L1 opens on "aaa …", so KeyA is correct.
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    expect(playCorrectKeySound).toHaveBeenCalledTimes(1);
    expect(playWrongKeySound).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(playCorrectKeySound).toHaveBeenCalledTimes(2);
    expect(playWrongKeySound).not.toHaveBeenCalled();
  });

  it("does not play on a wrong key or Backspace, and wrong key keeps only the error beep", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        sound={true}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    // Wrong physical key, wrong tap, then Backspace: no click sound.
    fireEvent.keyDown(box, { key: "s", code: "KeyS" });
    fireEvent.click(screen.getByRole("button", { name: "KeyS" }));
    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    expect(playCorrectKeySound).not.toHaveBeenCalled();
    expect(playWrongKeySound).toHaveBeenCalledTimes(2);
  });

  it("does not play when sound is off (correct physical and tap)", () => {
    render(
      <ClassicScreen
        screen="home"
        level={1}
        layout="qwerty"
        text={text}
        sound={false}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    expect(playCorrectKeySound).not.toHaveBeenCalled();
    expect(playWrongKeySound).not.toHaveBeenCalled();
  });

  it("does not play in free typing mode", () => {
    render(
      <ClassicScreen
        screen="free"
        level={1}
        layout="qwerty"
        text={text}
        sound={true}
        onDone={() => {}}
        onStats={() => {}}
      />,
    );
    const box = screen.getByRole("textbox");
    box.focus();
    fireEvent.keyDown(box, { key: "a", code: "KeyA" });
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.keyDown(box, { key: "Backspace", code: "Backspace" });
    expect(playCorrectKeySound).not.toHaveBeenCalled();
  });
});
