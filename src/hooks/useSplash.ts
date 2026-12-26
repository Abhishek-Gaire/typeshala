/**
 * First-launch splash timing (issue #7). While showing, the splash plays
 * its CSS animation (~1.8 s), fades out, then reports seen. Any key or
 * pointer input skips it at once; the skipping input is swallowed in the
 * capture phase so it never reaches the typing screen behind the splash.
 * With prefers-reduced-motion there is no movement and no fade: the
 * finished screen pauses briefly, then continues.
 */
import { useEffect, useState } from "react";

/** Animation timeline before the fade starts, normal motion. */
const HOLD_MS = 1800;
/** Fade-out length after the timeline, normal motion. */
const FADE_MS = 300;
/** Pause on the finished screen under reduced motion. */
const REDUCED_HOLD_MS = 1200;

export interface SplashState {
  /** Splash should be on screen. */
  show: boolean;
  /** Fade-out has started (opacity transition on the splash root). */
  leaving: boolean;
}

function prefersReducedMotion(): boolean {
  return (
    typeof globalThis.matchMedia === "function" &&
    globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Drive the splash while `enabled` (settled settings, not yet seen).
 * Calls `onSeen` exactly once when the splash finishes or is skipped.
 */
export function useSplash(enabled: boolean, onSeen: () => void): SplashState {
  const [dismissed, setDismissed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const show = enabled && !dismissed;

  useEffect(() => {
    if (!show) return;
    const reduced = prefersReducedMotion();
    const hold = reduced ? REDUCED_HOLD_MS : HOLD_MS;
    const fade = reduced ? 0 : FADE_MS;

    const finish = () => {
      setDismissed(true);
      onSeen();
    };
    const fadeTimer = setTimeout(() => {
      setLeaving(true);
    }, hold);
    const doneTimer = setTimeout(finish, hold + fade);

    const skip = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
      finish();
    };
    window.addEventListener("keydown", skip, true);
    window.addEventListener("pointerdown", skip, true);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
      window.removeEventListener("keydown", skip, true);
      window.removeEventListener("pointerdown", skip, true);
    };
  }, [show, onSeen]);

  return { show, leaving };
}
