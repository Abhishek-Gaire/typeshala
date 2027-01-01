/** Full five row classic keyboard (spec 0012 AC-6). The next key glows red, plus its opposite hand Shift when needed. */
import {
  classicRowsFor,
  codeForChar,
  codeForNextUnit,
  glyphForKey,
  type ClassicKey,
} from "../domain/classicLayout";
import type { LayoutId } from "../domain/datastore";
import { isAndroid } from "../infrastructure/platform";

const RAISED = "border-2 border-t-white border-l-white border-b-[#808080] border-r-[#808080]";

export interface KeyPress {
  code: string;
  correct: boolean;
  n: number;
}

export function ClassicKeyboard({
  layout,
  next,
  litCode,
  shiftCodes,
  wrongKey,
  sequenceCodes = [],
  sequenceText,
  press,
  onTapKey,
}: {
  layout: LayoutId;
  next: string;
  /** Physical key to light instead of deriving it from `next`, for multi-key units. */
  litCode?: string;
  /** Shift keys to light with the lit target; both hands when Shift is needed (issue #22). */
  shiftCodes?: readonly string[];
  wrongKey?: string | null;
  /** Key codes still to press for a multi-key char, current key first. */
  sequenceCodes?: string[];
  /** Spoken form of the sequence, hidden visually. */
  sequenceText?: string;
  press?: KeyPress | null;
  /**
   * Touch and mouse input path (spec 0016). When present, char keys, space,
   * and Backspace render as buttons that report taps. Buttons are outside
   * the tab order and never summon the device keyboard: typing stays inside
   * the app board. Modifiers other than Backspace stay inert display.
   */
  onTapKey?: (key: ClassicKey) => void;
}) {
  const rows = classicRowsFor(layout);
  const android = isAndroid();
  const lit = litCode ?? (next === "" ? "" : codeForNextUnit(next, layout));
  const wrong =
    wrongKey === null || wrongKey === undefined || wrongKey === ""
      ? ""
      : codeForChar(wrongKey, layout);
  return (
    <>
      <style>{`@keyframes classic-key-press { 0% { transform: scale(1); } 35% { transform: scale(0.82); } 100% { transform: scale(1); } }`}</style>
      <div
        className={
          android
            ? "mx-auto mb-0 flex h-[207px] w-full max-w-full flex-none flex-col justify-center overflow-hidden bg-[#d4d0c8] p-1"
            : "mx-auto mt-auto mb-2.5 flex max-h-[55vh] min-h-[42.5vh] w-[75vw] max-w-full min-w-160 flex-col justify-center overflow-hidden bg-[#d4d0c8] p-2 shadow-lg"
        }
        aria-label="keyboard"
      >
        {rows.map((row, i) => (
          <div
            key={i}
            className={`flex min-h-0 flex-1 last:mb-0 ${android ? "mb-0.5 gap-0.5" : "mb-1 gap-1"}`}
          >
            {row.map((key) => {
              const active = key.code === lit || (shiftCodes?.includes(key.code) ?? false);
              const missed = key.code !== "" && key.code === wrong && !active;
              const pressed = press !== null && press !== undefined && key.code === press.code;
              const glyph = glyphForKey(key, layout, next);
              const steps =
                sequenceCodes.length > 1
                  ? sequenceCodes.flatMap((c, n) => (c === key.code ? [n + 1] : []))
                  : [];
              const queued = !active && steps.length > 0;
              // Backspace gets extra width: its 9-letter label must fit the
              // bundled Inter face at the 1024px verification floor (issue #47).
              const wide =
                key.kind === "space"
                  ? "flex-[8]"
                  : key.code === "Backspace"
                    ? "flex-[2.5]"
                    : key.kind === "modifier"
                      ? "flex-[1.8]"
                      : "flex-1";
              const face = `relative flex min-w-0 items-center justify-center overflow-hidden px-1 text-center leading-none text-black ${android ? "py-0.5 text-[clamp(0.6rem,1.2vw,0.9rem)]" : "py-[clamp(0.5rem,2.5vh,1.25rem)] text-[clamp(0.75rem,1.5vw,1.125rem)]"} ${wide} ${
                pressed
                  ? press.correct
                    ? "border-2 border-[#4d7c0f] bg-[#65a30d] font-bold text-white"
                    : "border-2 border-[#808080] bg-[#f97316] font-bold text-white"
                  : active
                    ? "border-2 border-[#808080] bg-[#ff0000] font-bold text-white"
                    : missed
                      ? "border-2 border-[#ff0000] bg-[#ffcccc]"
                      : queued
                        ? "border-2 border-[#1d4ed8] bg-[#bfdbfe] font-bold"
                        : key.kind === "char"
                          ? `${RAISED} bg-[#f5f5f5] text-[#0000aa]`
                          : `${RAISED} bg-[#808000]`
              }`;
              const label =
                key.kind === "char" ? (
                  <span>
                    <span>{glyph.main}</span>
                    {glyph.alt !== undefined && glyph.alt !== "" && (
                      <sub className="ml-0.5 text-[10px]">{glyph.alt}</sub>
                    )}
                  </span>
                ) : key.kind === "space" ? (
                  <span aria-hidden="true">{"\u00a0"}</span>
                ) : (
                  <span className="text-xs">{key.base}</span>
                );
              const content = (
                <>
                  {label}
                  {(key.code === "KeyF" || key.code === "KeyJ") && (
                    <span aria-hidden="true" className="absolute bottom-1 h-0.5 w-4 bg-current" />
                  )}
                  {steps.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 right-1 text-[10px] leading-none font-bold"
                    >
                      {steps.join(" ")}
                    </span>
                  )}
                </>
              );
              const tappable =
                onTapKey !== undefined &&
                (key.kind === "char" ||
                  key.kind === "space" ||
                  key.code === "Backspace" ||
                  (layout === "qwerty" && (key.code === "ShiftLeft" || key.code === "ShiftRight")));
              if (tappable) {
                const tap = onTapKey;
                return (
                  <button
                    key={pressed ? `${key.code}-${String(press.n)}` : key.code}
                    type="button"
                    tabIndex={-1}
                    aria-label={key.code}
                    aria-current={active ? "true" : undefined}
                    style={pressed ? { animation: "classic-key-press 160ms ease-out" } : undefined}
                    className={face}
                    onClick={() => {
                      tap(key);
                    }}
                  >
                    {content}
                  </button>
                );
              }
              return (
                <span
                  key={pressed ? `${key.code}-${String(press.n)}` : key.code}
                  aria-current={active ? "true" : undefined}
                  style={pressed ? { animation: "classic-key-press 160ms ease-out" } : undefined}
                  className={face}
                >
                  {content}
                </span>
              );
            })}
          </div>
        ))}
        {sequenceCodes.length > 1 && <p className="sr-only">{sequenceText}</p>}
      </div>
    </>
  );
}
