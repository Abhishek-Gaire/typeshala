/** Classic drill plus free screens inside the shared shell (spec 0012 AC-1, AC-3, AC-6). */
import { useEffect, useMemo, useRef, useState } from "react";
import type { ClassicCategory, ClassicScreenId, ClassicKey } from "../../domain/classicLayout";
import type { LayoutId, Lesson, NewAttempt } from "../../domain/datastore";
import type { StringKey } from "../../i18n/keys";
import { ALL_CLASSIC_DRILLS } from "../../domain/classicDrills";
import {
  ENGLISH_CLASSIC_DRILL_LINES,
  isEnglishClassicDrillId,
} from "../../domain/englishClassicDrillLines";
import {
  codeForChar,
  codeForNextUnit,
  lessonsForClassic,
  shiftCodesForChar,
} from "../../domain/classicLayout";
import {
  PROMPT_PAGE_SIZE,
  chunkGroupsForPages,
  pageIndexForCursor,
  pageStartCursors,
  tokensForPrompt,
} from "../../domain/promptPaging";
import { convertFreeText } from "../../domain/freeText";
import { splitUnits } from "../../domain/preeti";
import { calcWpm } from "../../domain/scoring";
import { ClassicPrompt } from "../../components/ClassicPrompt";
import { ClassicKeyboard, type KeyPress } from "../../components/ClassicKeyboard";
import { Button } from "../../components/Button";
import { useTypingSession } from "../typing/useTypingSession";
import { useTraditionalSession } from "../typing/useTraditionalSession";
import { useRomanizedSession } from "../typing/useRomanizedSession";
import { isAndroid } from "../../infrastructure/platform";
import { playCorrectKeySound, playWrongKeySound } from "../../infrastructure/sound";

/** Touch taps must not move focus into the practice box: on Android a touch
 * driven focus summons the device keyboard, which the app board replaces
 * (spec 0016). Mouse keeps click to focus for desktop. */
function guardTouchFocus(e: React.PointerEvent) {
  if (e.pointerType === "touch") e.preventDefault();
}

/** Unbounded free typing state. No prompt, no save, live speed only. */
function FreeView({
  layout,
  text,
  onStats,
  raw,
  onRawChange,
  onDrill,
}: {
  layout: LayoutId;
  text: (key: StringKey) => string;
  onStats: (wpm: number) => void;
  /** Raw physical keys, lifted so drilling can return to the same text. */
  raw: string;
  onRawChange: (next: string) => void;
  /** Switch to drilling the converted text as a prompt (issue #11). */
  onDrill: (convertedText: string) => void;
}) {
  // Display text is the layout conversion of the raw keys (issue #9),
  // so Nepali layouts show Devanagari instead of the Latin key letters.
  const typed = useMemo(() => convertFreeText(raw, layout), [raw, layout]);
  const [press, setPress] = useState<KeyPress | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const typedScrollRef = useRef<HTMLDivElement>(null);
  const hasStarted = startRef.current !== null;
  const android = isAndroid();

  useEffect(() => {
    boxRef.current?.focus();
  }, []);

  useEffect(() => {
    if (hasStarted) {
      timerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - (startRef.current ?? Date.now()));
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [hasStarted]);

  const wpm = calcWpm(typed.length, elapsedMs);
  useEffect(() => {
    onStats(wpm);
  }, [wpm, onStats]);
  useEffect(() => {
    if (!android) return;
    const el = typedScrollRef.current;
    if (el !== null) el.scrollTop = typed === "" ? 0 : el.scrollHeight;
  }, [android, typed]);
  const last = typed.length > 0 ? typed.slice(-1) : "";

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Backspace") {
      e.preventDefault();
      setPress((p) => ({ code: "Backspace", correct: false, n: (p?.n ?? 0) + 1 }));
      onRawChange(raw.slice(0, -1));
    } else if (e.key.length === 1) {
      e.preventDefault();
      if (startRef.current === null) startRef.current = Date.now();
      setPress((p) => ({
        code: e.code !== "" ? e.code : "",
        correct: true,
        n: (p?.n ?? 0) + 1,
      }));
      onRawChange(raw + e.key);
    }
  }

  /** Touch path (spec 0016): taps on the app board type directly, so the
   * device keyboard never needs to open. Drill prompts use base chars only,
   * matching what an unshifted physical press produces. */
  function onTapKey(key: ClassicKey) {
    if (key.code === "Backspace") {
      setPress((p) => ({ code: "Backspace", correct: false, n: (p?.n ?? 0) + 1 }));
      onRawChange(raw.slice(0, -1));
    } else if (key.kind === "char" || key.kind === "space") {
      if (startRef.current === null) startRef.current = Date.now();
      setPress((p) => ({ code: key.code, correct: true, n: (p?.n ?? 0) + 1 }));
      const char = key.kind === "space" ? " " : key.base;
      onRawChange(raw + char);
    }
    boxRef.current?.focus();
  }

  // Same shell geometry as the drill screens below (flex-1 column, button
  // row on top, prompt area growing above the board, desktop status bar),
  // so ClassicKeyboard lands in the same place on Home/Top/Bottom/All/Free.
  // Text here is literal black, not theme ink: this box is always white, so
  // dark-theme ink (near-white) would vanish on it, as in the drill prompt.
  return (
    <div
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKey}
      onPointerDown={guardTouchFocus}
      role="textbox"
      aria-label={text("classic.free")}
      className={`flex flex-1 flex-col bg-white focus:outline-none ${android ? "min-h-0" : ""}`}
      style={{ outline: "none" }}
    >
      <div
        className={
          android
            ? "mx-auto flex min-h-0 w-full min-w-0 flex-1 flex-col px-2 pt-1"
            : "mx-auto flex w-full min-w-0 flex-1 flex-col px-4 pt-6"
        }
      >
        <div className={android ? "relative flex justify-end gap-2" : "flex justify-end gap-2"}>
          {android && (
            <p
              role="status"
              className="absolute top-1/2 left-0 -ml-1 -translate-y-1/2 bg-white px-1 text-sm text-black"
            >
              {text("typing.wpm")}: {wpm}
            </p>
          )}
          {typed.trim() !== "" && (
            <Button
              compact={android}
              onClick={() => {
                onDrill(typed);
              }}
            >
              {text("free.drill")}
            </Button>
          )}
          <Button
            compact={android}
            variant="quiet"
            onClick={() => {
              onRawChange("");
              setElapsedMs(0);
              startRef.current = null;
              if (timerRef.current) clearInterval(timerRef.current);
              timerRef.current = null;
              boxRef.current?.focus();
            }}
          >
            {text("typing.restart")}
          </Button>
        </div>
        <div
          ref={typedScrollRef}
          className={
            android
              ? "min-h-0 w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto [touch-action:pan-y]"
              : "flex w-full min-w-0 flex-1 items-end justify-safe-center overflow-hidden pb-5"
          }
        >
          <div className={android ? "flex min-h-full flex-col justify-end" : "contents"}>
            <div className="mx-auto w-fit max-w-full min-w-0">
              {android && typed === "" && (
                <p className="mb-2 text-sm text-black/60">{text("free.hint")}</p>
              )}
              <p
                className={`text-left leading-tight font-medium tracking-wide wrap-break-word text-black ${android ? "min-h-0 text-[clamp(1rem,5.4vh,22px)]" : "min-h-16 text-[clamp(1rem,4vw,2.5rem)]"}`}
              >
                {typed === "" ? " " : typed}
              </p>
            </div>
          </div>
        </div>
        <ClassicKeyboard layout={layout} next={last} press={press} onTapKey={onTapKey} />
        {!android && (
          <div aria-label="status" className="-mx-4 flex gap-1 bg-[#d4d0c8] p-1 text-sm text-black">
            <span className="flex-1 border-2 border-t-[#808080] border-r-white border-b-white border-l-[#808080] px-3 py-0.5">
              {text("free.hint")}
            </span>
            <span
              role="status"
              className="min-w-36 border-2 border-t-[#808080] border-r-white border-b-white border-l-[#808080] px-3 py-0.5"
            >
              {text("typing.wpm")}: {wpm}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// Touch typing finger for each physical key.
const FINGERS: [string, string][] = [
  ["Left little", "Backquote Digit1 KeyQ KeyA KeyZ"],
  ["Left ring", "Digit2 KeyW KeyS KeyX"],
  ["Left middle", "Digit3 KeyE KeyD KeyC"],
  ["Left index", "Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB"],
  ["Right index", "Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM"],
  ["Right middle", "Digit8 KeyI KeyK Comma"],
  ["Right ring", "Digit9 KeyO KeyL Period"],
  [
    "Right little",
    "Digit0 Minus Equal KeyP BracketLeft BracketRight Backslash Semicolon Quote Slash",
  ],
  ["Thumb", "Space"],
];

export function ClassicScreen({
  screen,
  level,
  layout,
  profileId,
  text,
  sound = true,
  onDone,
  onStats,
  onActiveChange,
}: {
  screen: ClassicCategory | "free";
  level: number;
  layout: LayoutId;
  profileId?: string;
  text: (key: StringKey) => string;
  /** Play key sounds in drills: click on correct, beep on wrong (issues #23, #37). */
  sound?: boolean;
  onDone: (attempt: NewAttempt, lesson: Lesson) => void;
  onStats: (wpm: number) => void;
  onActiveChange?: (active: boolean) => void;
}) {
  // Free typing raw keys (lifted from FreeView so drilling can return to
  // the same text) and the snapshot being drilled, if any (issue #11).
  const [freeRaw, setFreeRaw] = useState("");
  const [drillPrompt, setDrillPrompt] = useState<string | null>(null);

  const lesson: Lesson = useMemo(() => {
    if (screen === "free") {
      return drillPrompt !== null && drillPrompt !== ""
        ? { id: "free-drill", layout, title: "free-drill", prompt: drillPrompt, order: 0 }
        : { id: "free", layout, title: "free", prompt: " ", order: 0 };
    }
    const pool = ALL_CLASSIC_DRILLS.filter((l) => l.layout === layout);
    const hits = lessonsForClassic(pool, screen, level);
    const hit = hits.length > 0 ? hits[0] : undefined;
    return hit ?? { id: "empty", layout, title: "empty", prompt: "", order: 0 };
  }, [screen, level, layout, drillPrompt]);

  const englishLines =
    lesson.layout === "qwerty" && isEnglishClassicDrillId(lesson.id)
      ? ENGLISH_CLASSIC_DRILL_LINES[lesson.id]
      : undefined;
  const prompt = useMemo(
    () => englishLines?.join("") ?? lesson.prompt,
    [englishLines, lesson.prompt],
  );
  const english = useTypingSession(lesson.layout === "qwerty" ? prompt : "", true);
  const traditional = useTraditionalSession(
    lesson.layout === "traditional" ? lesson.prompt : "",
    true,
  );
  const romanized = useRomanizedSession(lesson.layout === "romanized" ? lesson.prompt : "", true);
  /** Short Android screens compact the practice area so nothing scrolls. */
  const android = isAndroid();
  const session =
    lesson.layout === "traditional"
      ? traditional
      : lesson.layout === "romanized"
        ? romanized
        : english;
  const units = useMemo(() => splitUnits(prompt), [prompt]);
  const doneUnits: string[] = session.units ?? session.typed.split("");
  const next: string = doneUnits.length < units.length ? units[doneUnits.length] : "";

  /** Single line paging (spec 0014). Page follows the cursor, so forward
   * typing advances, backspace returns, and restart resets to page 1. */
  const tokens = useMemo(() => tokensForPrompt(prompt), [prompt]);
  const pages = useMemo(() => chunkGroupsForPages(tokens, PROMPT_PAGE_SIZE), [tokens]);
  const starts = useMemo(
    () => pageStartCursors(pages, (token) => splitUnits(token).length),
    [pages],
  );
  const pageTotal = Math.max(pages.length, 1);
  const activePage = pages.length === 0 ? 0 : pageIndexForCursor(starts, doneUnits.length);
  const pageStart = starts[activePage] ?? 0;
  const pageEnd = activePage + 1 < starts.length ? starts[activePage + 1] : units.length;
  const lineEnds = useMemo(() => {
    let cursor = 0;
    return englishLines?.map((line) => (cursor += line.length)) ?? [];
  }, [englishLines]);
  const selectedLine = englishLines?.findIndex((_, i) => doneUnits.length < (lineEnds[i] ?? 0));
  const activeLine =
    selectedLine === undefined || selectedLine < 0
      ? Math.max((englishLines?.length ?? 1) - 1, 0)
      : selectedLine;
  const lineStart = activeLine === 0 ? 0 : (lineEnds[activeLine - 1] ?? 0);
  const lineEnd = lineEnds[activeLine] ?? units.length;
  const pageUnits =
    englishLines === undefined
      ? units.slice(pageStart, pageEnd)
      : (englishLines[activeLine] ?? "").split("");
  const pageTyped =
    englishLines === undefined
      ? doneUnits.slice(pageStart, pageEnd)
      : doneUnits.slice(lineStart, lineEnd);
  const promptPageIndex = englishLines === undefined ? activePage : activeLine;
  const promptPageTotal = englishLines === undefined ? pageTotal : englishLines.length;

  const saved = useRef(false);
  const startMs = useRef(Date.now());
  useEffect(() => {
    saved.current = false;
    startMs.current = Date.now();
    setTouchShift(false);
    onActiveChange?.(false);
  }, [lesson.id, onActiveChange]);
  useEffect(() => {
    onStats(session.wpm);
  }, [session.wpm, onStats]);
  useEffect(() => {
    if (session.done && !saved.current && lesson.prompt !== "") {
      saved.current = true;
      // Free runs (typing or drilling your own text) are never saved.
      if (screen !== "free") {
        const pending = {
          ...session.buildAttempt(
            lesson.id,
            new Date(startMs.current).toISOString(),
            Date.now() - startMs.current,
          ),
          profileId: profileId ?? "",
        };
        onDone(pending, lesson);
      }
      onActiveChange?.(false);
      session.reset();
      startMs.current = Date.now();
      saved.current = false;
      boxRef.current?.focus();
    }
  }, [session.done, lesson, session, onDone, screen, profileId, onActiveChange]);

  const boxRef = useRef<HTMLDivElement>(null);
  const [press, setPress] = useState<KeyPress | null>(null);
  const [touchShift, setTouchShift] = useState(false);
  useEffect(() => {
    boxRef.current?.focus();
  }, [lesson.id]);

  /** The session that guides key by key through a sequence: Traditional
   * Preeti sequences or romanized roman sequences (spec 0022). */
  const unitSession =
    lesson.layout === "traditional"
      ? traditional
      : lesson.layout === "romanized"
        ? romanized
        : null;

  /** Physical key due now. Multi key units (pre-posed i-matra, vowel
   * composition, roman sequence steps) derive from the session buffer,
   * not from the whole unit. */
  function expectedKeyCode(): string {
    if (lesson.layout === "traditional") {
      if (traditional.hint === "Space") return "Space";
      return codeForChar(traditional.hint, layout);
    }
    if (lesson.layout === "romanized") {
      if (romanized.hint === "Space") return "Space";
      return codeForChar(romanized.hint, layout);
    }
    return codeForNextUnit(next, layout);
  }

  /** Next physical char to press: prompt char in English, raw sequence remainder
   * in Traditional and Romanized. The session `hint` is a display key name
   * (uppercased), so Shift detection must read `sequenceHint`, which holds
   * the literal chars still to press. */
  function nextPressChar(): string {
    if (lesson.layout === "traditional") return traditional.sequenceHint.charAt(0);
    if (lesson.layout === "romanized") return romanized.sequenceHint.charAt(0);
    return next;
  }

  const litCode = expectedKeyCode();
  const pressChar = nextPressChar();
  // Both Shift keys glow for any shifted raw key (issue #22).
  const shiftCodes = shiftCodesForChar(pressChar);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Backspace") {
      e.preventDefault();
      setPress((p) => ({ code: "Backspace", correct: false, n: (p?.n ?? 0) + 1 }));
      session.backspace();
    } else if (e.key.length === 1) {
      onActiveChange?.(true);
      e.preventDefault();
      setTouchShift(false);
      onActiveChange?.(true);
      const expectedCode = expectedKeyCode();
      const hitCode = e.code !== "" ? e.code : expectedCode;
      const correct = expectedCode !== "" && hitCode === expectedCode;
      if (sound && correct) playCorrectKeySound();
      if (sound && !correct) playWrongKeySound();
      setPress((p) => ({
        code: hitCode,
        correct,
        n: (p?.n ?? 0) + 1,
      }));
      session.typeChar(e.key);
    }
  }

  /** Touch path (spec 0016): taps on the app board type directly, so the
   * device keyboard never needs to open. A tap carries its physical code, so
   * correctness marking matches the physical path exactly. */
  function onTapKey(key: ClassicKey) {
    if (layout === "qwerty" && (key.code === "ShiftLeft" || key.code === "ShiftRight")) {
      setTouchShift(true);
    } else if (key.code === "Backspace") {
      setPress((p) => ({ code: "Backspace", correct: false, n: (p?.n ?? 0) + 1 }));
      session.backspace();
    } else if (key.kind === "char" || key.kind === "space") {
      onActiveChange?.(true);
      const expectedCode = expectedKeyCode();
      const correct = expectedCode !== "" && key.code === expectedCode;
      if (sound && correct) playCorrectKeySound();
      if (sound && !correct) playWrongKeySound();
      setPress((p) => ({
        code: key.code,
        correct,
        n: (p?.n ?? 0) + 1,
      }));
      const char =
        key.kind === "space"
          ? " "
          : layout === "qwerty" && touchShift
            ? (key.shifted ?? key.base)
            : key.base;
      setTouchShift(false);
      session.typeChar(char);
    }
    boxRef.current?.focus();
  }

  function handleRestart() {
    english.reset();
    traditional.reset();
    romanized.reset();
    setTouchShift(false);
    saved.current = false;
    startMs.current = Date.now();
    onActiveChange?.(false);
    boxRef.current?.focus();
  }

  /** Drill a snapshot of the free-typed text through the drill sessions. */
  function startDrilling(convertedText: string) {
    setDrillPrompt(convertedText.trim());
    handleRestart();
  }

  /** Back to free typing, keeping the typed text for editing. */
  function stopDrilling() {
    setDrillPrompt(null);
    handleRestart();
  }

  if (screen === "free" && drillPrompt === null) {
    return (
      <FreeView
        layout={layout}
        text={text}
        onStats={onStats}
        raw={freeRaw}
        onRawChange={setFreeRaw}
        onDrill={startDrilling}
      />
    );
  }

  if (lesson.prompt === "") return <p role="alert">{text("state.empty")}</p>;

  const nextCode = (unitSession === null ? "" : litCode) || expectedKeyCode();
  const finger = FINGERS.find(([, codes]) => codes.split(" ").includes(nextCode))?.[0];
  return (
    <div
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKey}
      onPointerDown={guardTouchFocus}
      role="textbox"
      aria-label={lesson.title}
      className={`flex flex-1 flex-col bg-white focus:outline-none ${android ? "min-h-0" : ""}`}
      style={{ outline: "none" }}
    >
      <div
        className={
          android
            ? "relative mx-auto flex min-h-0 w-full min-w-0 flex-1 flex-col px-2 pt-1"
            : "mx-auto flex w-full min-w-0 flex-1 flex-col px-4 pt-6"
        }
      >
        <div
          className={
            android
              ? "absolute top-1 right-2 z-10 flex justify-end gap-2"
              : "flex justify-end gap-2"
          }
        >
          {screen === "free" && (
            <Button compact={android} variant="quiet" onClick={stopDrilling}>
              {text("free.typing")}
            </Button>
          )}
          <Button compact={android} onClick={handleRestart} aria-label={text("typing.restart")}>
            {text("typing.restart")}
          </Button>
        </div>
        <div
          className={
            android
              ? "flex min-h-0 w-full min-w-0 flex-1 items-end justify-safe-center overflow-hidden pb-0"
              : "flex w-full min-w-0 flex-1 items-end justify-safe-center overflow-hidden pb-5"
          }
        >
          <ClassicPrompt
            units={pageUnits}
            typed={pageTyped}
            pending={
              lesson.layout === "traditional"
                ? traditional.pendingMark
                : lesson.layout === "romanized"
                  ? romanized.pending
                  : undefined
            }
            pageIndex={promptPageIndex}
            pageTotal={promptPageTotal}
            wrap={englishLines !== undefined}
          />
        </div>
        <ClassicKeyboard
          layout={layout}
          next={next}
          litCode={unitSession === null ? undefined : litCode}
          shiftCodes={shiftCodes.length > 0 ? shiftCodes : undefined}
          wrongKey={session.wrongKey}
          sequenceCodes={unitSession?.sequenceHint.split("").map((ch) => codeForChar(ch, layout))}
          sequenceText={unitSession?.sequenceHint.split("").join(" ")}
          press={press}
          onTapKey={onTapKey}
        />
        {!android && (
          <div aria-label="status" className="-mx-4 flex gap-1 bg-[#d4d0c8] p-1 text-sm text-black">
            {[
              `Next finger: ${finger ?? "-"}`,
              `${text("typing.wpm")}: ${String(session.wpm)}`,
              `${text("typing.accuracy")}: ${String(session.accuracy)}%`,
            ].map((item, i) => (
              <span
                key={i}
                className={`border-2 border-t-[#808080] border-r-white border-b-white border-l-[#808080] px-3 py-0.5 ${i === 0 ? "flex-1" : "min-w-36"}`}
              >
                {item}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export type { ClassicScreenId };
