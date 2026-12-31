/**
 * Classic drill pattern generators (specs 0017, 0019).
 * English rows are built from the screen key set plus a level rule.
 * Romanized rows are built the same way over the Devanagari chars the
 * roman map covers, bucketed by the first pressed key (spec 0022).
 * Pure code with no framework imports.
 */
import type { ClassicCategory } from "./classicLayout";
import type { LayoutId } from "./datastore";
import { ROMAN_MAP, sequenceFor } from "./romanize";

/** One drill row before its prompt is built. */
export interface DrillSpec {
  id: string;
  layout: LayoutId;
  title: string;
  order: number;
  category: ClassicCategory;
  difficulty: number;
  /** Ordered token groups. A group is emitted whole on every repeat. */
  groups: string[][];
  /** How many times each group is emitted. */
  repeat: number;
}

/** The three drill key rows, in All screen order. */
export type DrillKeyRow = "home" | "top" | "bottom";

/** Physical key set per screen, the same five rows the keyboard paints. */
export const CLASSIC_KEYS: Record<DrillKeyRow, { left: string[]; right: string[] }> = {
  home: { left: ["a", "s", "d", "f", "g"], right: ["h", "j", "k", "l", ";"] },
  top: { left: ["q", "w", "e", "r", "t"], right: ["y", "u", "i", "o", "p"] },
  bottom: { left: ["z", "x", "c", "v", "b"], right: ["n", "m", ",", ".", "/"] },
};

const PAIR_MEMBER_REPEAT = 3;

/** Devanagari chars the roman map covers, in map order (spec 0006). */
export const ROMANIZED_CHARS: string[] = Object.values(ROMAN_MAP);

/** Drill row that owns each physical key, the same rows the keyboard paints. */
const ROW_OF_KEY: Record<string, DrillKeyRow> = {};
for (const row of ["home", "top", "bottom"] as const) {
  for (const key of [...CLASSIC_KEYS[row].left, ...CLASSIC_KEYS[row].right]) {
    ROW_OF_KEY[key] = row;
  }
}

/**
 * Chars whose roman sequence starts on one row, in map order. The first
 * pressed key decides the row, so a screen teaches the sequences that
 * begin on its own keys (spec 0022).
 */
export function romanizedRowChars(row: DrillKeyRow): string[] {
  return ROMANIZED_CHARS.filter((char) => {
    const sequence = sequenceFor(char);
    if (sequence === "") return false;
    return ROW_OF_KEY[sequence.charAt(0).toLowerCase()] === row;
  });
}

/** Level 1 groups: left[i] with the mirrored right char, each tripled. */
export function romanizedMirrorPairs(chars: string[]): string[][] {
  const half = Math.ceil(chars.length / 2);
  const left = chars.slice(0, half);
  const right = chars.slice(half);
  const pairs = Math.min(left.length, right.length);
  if (pairs === 0) {
    throw new Error("drill pattern: roman mirror pairs need chars on both hands");
  }
  const groups: string[][] = [];
  for (let i = 0; i < pairs; i++) {
    groups.push([
      left[i].repeat(PAIR_MEMBER_REPEAT),
      right[right.length - 1 - i].repeat(PAIR_MEMBER_REPEAT),
    ]);
  }
  return groups;
}

/** Level 2 groups: every sliding window of three chars as one token. */
export function romanizedTriples(chars: string[]): string[][] {
  if (chars.length < 3) {
    throw new Error("drill pattern: roman triples need at least three chars");
  }
  const groups: string[][] = [];
  for (let i = 0; i + 3 <= chars.length; i++) {
    groups.push([chars.slice(i, i + 3).join("")]);
  }
  return groups;
}

/** Level 3 groups: left[i] with the mirrored right char plus the next left. */
export function romanizedMixedTriples(chars: string[]): string[][] {
  const half = Math.ceil(chars.length / 2);
  const left = chars.slice(0, half);
  const right = chars.slice(half);
  const count = Math.min(left.length, right.length);
  if (count < 3) {
    throw new Error("drill pattern: roman mixed triples need three chars per hand");
  }
  const groups: string[][] = [];
  for (let i = 0; i < count; i++) {
    const token = `${left[i]}${right[right.length - 1 - i]}${left[(i + 2) % left.length]}`;
    // Skip any token that would repeat a char back to back, so the
    // difficulty lint keeps passing without hand tuning.
    if (new Set(token).size !== token.length) continue;
    groups.push([token]);
  }
  if (groups.length === 0) {
    throw new Error("drill pattern: roman mixed triples produced no group");
  }
  return groups;
}

/**
 * All Level 3 review words: simple map chars with no back to back units.
 * The order also keeps every word boundary clean, since the lint reads the
 * whole unit sequence with spaces removed.
 */
export const ROMANIZED_ALL_L3_WORDS: string[] = ["नमन", "मगन", "कमल", "नयन", "पवन", "सरल"];

/**
 * Token groups for one romanized screen and level, mirroring the English
 * pattern over the map chars. All Level 3 is review words, emitted once.
 */
export function romanizedGroups(category: ClassicCategory, difficulty: number): string[][] {
  const chars = category === "all" ? ROMANIZED_CHARS : romanizedRowChars(category);
  if (chars.length === 0) {
    throw new Error(`drill pattern: no romanized chars for screen ${category}`);
  }
  if (difficulty === 1) return romanizedMirrorPairs(chars);
  if (difficulty === 2) return romanizedTriples(chars);
  if (difficulty === 3) {
    if (category === "all") return ROMANIZED_ALL_L3_WORDS.map((word) => [word]);
    return romanizedMixedTriples(chars);
  }
  throw new Error(`drill pattern: unsupported difficulty ${String(difficulty)}`);
}

/**
 * English vertical touch-typing columns (top-home-bottom), optionally with
 * the finger's number-row digit in front. Every char of a column is typed by
 * one hand, so the column carries that hand. This is the same geometry the
 * on-screen keyboard and the finger hint use.
 */
export type EnglishHand = "left" | "right";
export interface EnglishColumn {
  column: string;
  hand: EnglishHand;
}

export const ENGLISH_COLUMNS: readonly EnglishColumn[] = [
  // Left hand: pinky -> index, including the index's second (t/g/b, 5) column.
  { column: "qaz", hand: "left" },
  { column: "wsx", hand: "left" },
  { column: "edc", hand: "left" },
  { column: "rfv", hand: "left" },
  { column: "tgb", hand: "left" },
  { column: "1qaz", hand: "left" },
  { column: "2wsx", hand: "left" },
  { column: "3edc", hand: "left" },
  { column: "4rfv", hand: "left" },
  { column: "5tgb", hand: "left" },
  // Right hand: index -> pinky, including the index's second (y/h/n, 6) column.
  { column: "yhn", hand: "right" },
  { column: "ujm", hand: "right" },
  { column: "ik,", hand: "right" },
  { column: "ol.", hand: "right" },
  { column: "p;/", hand: "right" },
  { column: "6yhn", hand: "right" },
  { column: "7ujm", hand: "right" },
  { column: "8ik,", hand: "right" },
  { column: "9ol.", hand: "right" },
  { column: "0p;/", hand: "right" },
];

const COLUMN_HAND = new Map<string, EnglishHand>(ENGLISH_COLUMNS.map((c) => [c.column, c.hand]));

/**
 * Split a column-pattern line into its vertical columns. Spaces are only
 * grouping, so they are ignored. Returns null when the line is prose or any
 * run is not a known column, which lets callers skip ordinary words.
 */
export function segmentEnglishColumns(line: string): string[] | null {
  const text = line.replace(/ /g, "");
  const columns: string[] = [];
  let i = 0;
  while (i < text.length) {
    const isDigit = text.charAt(i) >= "0" && text.charAt(i) <= "9";
    const length = isDigit ? 4 : 3;
    const candidate = text.slice(i, i + length);
    if (!COLUMN_HAND.has(candidate)) return null;
    columns.push(candidate);
    i += length;
  }
  return columns;
}

/**
 * Same-hand column transitions in one English drill line. Repeating the same
 * column back to back is the intended single-finger drill (e.g. "qaz qaz"), so
 * consecutive duplicates collapse first. Moving between two DIFFERENT columns
 * of the same hand (e.g. qaz -> wsx inside "qazwsx") is the rejected run.
 */
export function englishColumnHandViolations(
  line: string,
): Array<{ from: string; to: string; hand: EnglishHand }> {
  const columns = segmentEnglishColumns(line);
  if (columns === null) return [];
  const distinct: string[] = [];
  for (const column of columns) {
    if (distinct[distinct.length - 1] !== column) distinct.push(column);
  }
  const violations: Array<{ from: string; to: string; hand: EnglishHand }> = [];
  for (let i = 1; i < distinct.length; i++) {
    const from = distinct[i - 1];
    const to = distinct[i];
    const hand = COLUMN_HAND.get(from);
    if (hand !== undefined && hand === COLUMN_HAND.get(to)) {
      violations.push({ from, to, hand });
    }
  }
  return violations;
}

/** Join groups into a prompt: each group emitted repeat times, single spaces. */
export function buildPrompt(groups: string[][], repeat: number): string {
  if (!Number.isInteger(repeat) || repeat < 1) {
    throw new Error(`drill pattern: repeat must be a positive integer, got ${String(repeat)}`);
  }
  if (groups.length === 0) {
    throw new Error("drill pattern: at least one group is required");
  }
  const emissions: string[] = [];
  for (const group of groups) {
    if (group.length === 0) {
      throw new Error("drill pattern: a group must hold at least one token");
    }
    for (const token of group) {
      if (token.length === 0) {
        throw new Error("drill pattern: a token must not be empty");
      }
      if (/\s/.test(token)) {
        throw new Error("drill pattern: a token must not hold whitespace");
      }
    }
    const text = group.join(" ");
    for (let i = 0; i < repeat; i++) emissions.push(text);
  }
  return emissions.join(" ");
}
