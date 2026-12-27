/**
 * Free typing conversion (issue #9): physical keys in, display text out.
 * Unlike the prompt-bound sessions, free text has no expected unit, so the
 * raw key string is replayed through the layout converter and whatever
 * commits shows. A pending exact unit flushes at the end or on a space;
 * a pending prefix stays visible as typed until its sequence completes.
 * Keys with no mapping (digits, punctuation) and Devanagari keys from an
 * OS Nepali keyboard pass through unchanged.
 */
import type { LayoutId } from "./datastore";
import { advancePreeti, exactCommitPreeti } from "./preeti";
import { advanceRoman, exactCommit } from "./romanize";

const DEVANAGARI = /[\u0900-\u097F]/u;

/** Convert raw free-typing keys to display text for the layout. */
export function convertFreeText(raw: string, layout: LayoutId): string {
  if (layout === "qwerty" || raw === "") return raw;
  const advance = layout === "traditional" ? advancePreeti : advanceRoman;
  const flushExact = layout === "traditional" ? exactCommitPreeti : exactCommit;
  let pending = "";
  let out = "";
  for (const ch of raw) {
    if (ch === " " || DEVANAGARI.test(ch)) {
      // A pending prefix that cannot complete is still echoed as typed,
      // so no typed key is silently discarded (issue #12).
      out += flushExact(pending) ?? pending;
      pending = "";
      out += ch;
      continue;
    }
    const step = advance(pending, ch);
    out += step.commits.join("");
    if (step.error) {
      // The buffered letters of a dropped invalid sequence stay visible.
      if (pending !== "" && step.commits.length === 0) out += pending;
      out += ch;
    }
    pending = step.buffer;
  }
  return out + (flushExact(pending) ?? pending);
}
