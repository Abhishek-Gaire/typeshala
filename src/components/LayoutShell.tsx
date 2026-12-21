/** App shell: full bleed main. Classic chrome owns its own menus. */
import type { ReactNode } from "react";
import { isAndroid } from "../infrastructure/platform";

export function LayoutShell({ children, fluid }: { children: ReactNode; fluid?: boolean }) {
  // Android phone screens are short (about 407dp tall in landscape), so the
  // shell pins to the viewport and practice screens size themselves to fit
  // instead of growing a page scroll. Settings keeps its scroll inside main.
  // Safe area insets are applied by the surfaces themselves (ClassicShell,
  // settings page) so each strip matches its own background. Desktop keeps
  // the 800x600 window floor (dropped for fluid pages like settings) and
  // normal page flow.
  const android = isAndroid();
  return (
    <div
      className={
        android
          ? "flex h-dvh w-full flex-col overflow-hidden bg-white text-black"
          : "flex min-h-screen w-full flex-col overflow-x-auto bg-white text-black"
      }
    >
      <main
        className={
          android
            ? "flex min-h-0 w-full flex-1 flex-col overflow-y-auto"
            : `flex w-full flex-1 flex-col ${fluid ? "" : "min-w-200"}`
        }
      >
        {children}
      </main>
    </div>
  );
}
