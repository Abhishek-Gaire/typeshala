/**
 * First-launch splash screen (issue #7). Shown once, on desktop and
 * Android alike; the entrance choreography lives in `index.css`
 * (transforms and opacity only, ~1.8 s) and the caller fades it out.
 * All artwork here is original CSS, no copied assets.
 */
import type { StringKey } from "../i18n/keys";
import type { VersionState } from "../hooks/useUiSettings";

const KEYCAPS = ["क", "A"] as const;
/** Home-row keycaps with their staggered entrance classes (F/J pulse last). */
const HOME_ROW: { cap: string; animClass: string }[] = [
  { cap: "A", animClass: "splash-home-key splash-delay-700" },
  { cap: "S", animClass: "splash-home-key splash-delay-780" },
  { cap: "D", animClass: "splash-home-key splash-delay-860" },
  { cap: "F", animClass: "splash-home-pulse-f" },
  { cap: "J", animClass: "splash-home-pulse-j" },
  { cap: "K", animClass: "splash-home-key splash-delay-1100" },
  { cap: "L", animClass: "splash-home-key splash-delay-1180" },
  { cap: ";", animClass: "splash-home-key splash-delay-1260" },
];
const HOME_KEY_CAPS = new Set(["F", "J"]);

export interface SplashScreenProps {
  text: (key: StringKey) => string;
  version: string | null;
  versionState: VersionState;
  /** Fade the whole splash out into the app. */
  leaving?: boolean;
}

export function SplashScreen({ text, version, versionState, leaving = false }: SplashScreenProps) {
  const versionLabel =
    versionState === "ready" && version ? `v${version}` : text("about.versionUnavailable");
  return (
    <div
      role="status"
      aria-label={text("splash.name")}
      className={
        leaving
          ? "fixed inset-0 z-50 flex items-center justify-center bg-(--color-surface) text-(--color-ink) opacity-0 transition-opacity duration-300 motion-reduce:transition-none"
          : "fixed inset-0 z-50 flex items-center justify-center bg-(--color-surface) text-(--color-ink) opacity-100 transition-opacity duration-300 motion-reduce:transition-none"
      }
    >
      <div className="splash-settle flex flex-col items-center px-6 text-center">
        <div aria-hidden="true" className="mb-10 flex gap-4">
          {KEYCAPS.map((cap, i) => (
            <span
              key={cap}
              className={
                i === 0
                  ? "splash-cap flex h-20 w-20 items-center justify-center rounded-xl border border-(--color-chrome) bg-(--color-keyface) text-4xl font-semibold text-(--color-brand) shadow-[0_3px_0_0_var(--color-chrome)]"
                  : "splash-cap-late flex h-20 w-20 items-center justify-center rounded-xl border border-(--color-chrome) bg-(--color-keyface) text-4xl font-semibold text-(--color-brand) shadow-[0_3px_0_0_var(--color-chrome)]"
              }
            >
              {cap}
            </span>
          ))}
        </div>
        <h1 className="splash-rise splash-delay-350 text-5xl font-bold md:text-6xl">
          {text("splash.name")}
        </h1>
        <p className="splash-rise splash-delay-500 mt-3 text-2xl font-semibold text-(--color-brand)">
          {text("splash.nameNe")}
        </p>
        <p className="splash-rise splash-delay-650 mt-4 text-lg text-(--color-muted) md:text-xl">
          {text("splash.tagline")}
        </p>
        <div aria-hidden="true" className="mt-16 flex gap-1.5">
          {HOME_ROW.map((item) => (
            <span
              key={item.cap}
              className={
                HOME_KEY_CAPS.has(item.cap)
                  ? `${item.animClass} flex h-10 w-10 items-center justify-center rounded-xl border border-(--color-brand) bg-(--color-keyface) text-sm font-semibold text-(--color-ink) shadow-[0_3px_0_0_var(--color-chrome)]`
                  : `${item.animClass} flex h-10 w-10 items-center justify-center rounded-xl border border-(--color-chrome) bg-(--color-keyface) text-sm font-semibold text-(--color-ink) shadow-[0_3px_0_0_var(--color-chrome)]`
              }
            >
              {item.cap}
            </span>
          ))}
        </div>
      </div>
      {versionState !== "pending" && (
        <p className="absolute right-5 bottom-4 text-xs text-(--color-muted)">{versionLabel}</p>
      )}
    </div>
  );
}
