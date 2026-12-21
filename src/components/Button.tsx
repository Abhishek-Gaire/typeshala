/** Base button on tokens only. Keyboard focus is always visible via themes.css. */
import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet";
  /** Tighter padding for short screens, like Android landscape phones. */
  compact?: boolean;
};

export function Button({ variant = "primary", compact = false, ...rest }: Props) {
  const base = compact
    ? "rounded-lg px-3 py-1 text-xs font-semibold transition focus-visible:outline-3"
    : "rounded-xl px-5 py-3 text-base font-semibold transition focus-visible:outline-3";
  const style =
    variant === "primary"
      ? "bg-(--color-brand) text-white hover:opacity-90"
      : "bg-white text-stone-900 border border-stone-300 hover:bg-stone-100";
  return <button {...rest} className={`${base} ${style} ${rest.className ?? ""}`} />;
}
