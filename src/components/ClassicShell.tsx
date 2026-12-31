/** Shared classic shell (spec 0012 Option 2). Win95 style gray chrome, raised buttons, icon toolbar. */
import { useState, type ReactNode } from "react";
import type { ClassicScreenId } from "../domain/classicLayout";
import type { LayoutId } from "../domain/datastore";
import type { StringKey } from "../i18n/keys";
import type { VersionState } from "../hooks/useUiSettings";
import { isAndroid } from "../infrastructure/platform";
import { VersionLine } from "./VersionLine";

const SCREENS: readonly { id: ClassicScreenId; key: StringKey; icon: string }[] = [
  { id: "home", key: "classic.home", icon: "\uD83C\uDFE0" },
  { id: "top", key: "classic.top", icon: "\u26F0\uFE0F" },
  { id: "bottom", key: "classic.bottom", icon: "\uD83D\uDC1F" },
  { id: "all", key: "classic.all", icon: "\uD83C\uDF0D" },
  { id: "game", key: "classic.game", icon: "\uD83C\uDFAF" },
  { id: "free", key: "classic.free", icon: "\uD83D\uDCA3" },
];
const LEVEL_DOTS = ["bg-(--color-level1)", "bg-(--color-level2)", "bg-(--color-level3)"] as const;

const RAISED = "border-2 border-t-white border-l-white border-b-[#808080] border-r-[#808080]";
const SUNKEN = "border-2 border-t-[#808080] border-l-[#808080] border-b-white border-r-white";

export function ClassicShell({
  screen,
  level,
  layout,
  profileName,
  profileAvgWpm,
  liveWpm,
  name,
  avgWpm,
  version,
  versionState,
  text,
  onScreen,
  onLevel,
  onLayout,
  onSettings,
  onRestart,
  onProfiles,
  profileManagerDisabled,
  children,
}: {
  screen: ClassicScreenId;
  level: number;
  layout: LayoutId;
  profileName?: string;
  profileAvgWpm?: number | null;
  liveWpm?: number;
  name?: string;
  avgWpm?: number;
  version: string | null;
  versionState: VersionState;
  text: (key: StringKey) => string;
  onScreen: (s: ClassicScreenId) => void;
  onLevel: (l: number) => void;
  onLayout: (l: LayoutId) => void;
  onSettings: () => void;
  onRestart: () => void;
  onProfiles?: () => void;
  profileManagerDisabled?: boolean;
  onName?: (n: string) => void;
  children: ReactNode;
}) {
  type MenuId = "perform" | "lessons" | "help";
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  /** Short Android screens fit the chrome in one compact row (no page scroll). */
  const android = isAndroid();
  function toggle(menu: MenuId) {
    setOpenMenu((cur) => (cur === menu ? null : menu));
  }
  function closeMenus() {
    setOpenMenu(null);
  }
  const LESSON_SCREENS: ClassicScreenId[] = ["home", "top", "bottom", "all"];
  const LESSON_KEYS: StringKey[] = ["classic.home", "classic.top", "classic.bottom", "classic.all"];
  // The game listens to a physical keyboard only, so Android hides its button.
  const screens = SCREENS.filter((s) => !(android && s.id === "game"));
  const MENU_POP = `absolute top-full left-0 z-10 min-w-44 ${RAISED} bg-[#d4d0c8] py-1`;
  const MENU_ITEM =
    "block w-full px-3 py-1 text-left text-sm text-black hover:bg-[#16205b] hover:text-white";
  return (
    <section
      aria-label="classic practice"
      className={`flex flex-1 flex-col bg-[#d4d0c8] ${
        android
          ? "h-full min-h-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
          : ""
      }`}
    >
      <nav
        className={`flex items-center px-2 py-1 text-black ${android ? "gap-5 pr-3 text-sm" : "gap-7 text-base"}`}
        aria-label="menu"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            closeMenus();
            setAboutOpen(false);
          }
        }}
      >
        <img
          src="/typeshala_app_icon.svg"
          alt="Typeshala"
          width={20}
          height={20}
          className="h-5 w-5"
        />
        <div className="relative">
          <button
            type="button"
            aria-haspopup="true"
            aria-expanded={openMenu === "perform"}
            onClick={() => {
              toggle("perform");
            }}
            className="hover:underline"
          >
            {text("menu.perform")}
          </button>
          {openMenu === "perform" && (
            <div role="menu" className={MENU_POP}>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM}
                onClick={() => {
                  onRestart();
                  closeMenus();
                }}
              >
                {text("menu.restart")}
              </button>
            </div>
          )}
        </div>
        <div className="relative">
          <button
            type="button"
            aria-haspopup="true"
            aria-expanded={openMenu === "lessons"}
            onClick={() => {
              toggle("lessons");
            }}
            className="hover:underline"
          >
            {text("menu.lessons")}
          </button>
          {openMenu === "lessons" && (
            <div role="menu" className={MENU_POP}>
              {LESSON_SCREENS.map((s, idx) => (
                <button
                  key={s}
                  type="button"
                  role="menuitem"
                  className={MENU_ITEM}
                  onClick={() => {
                    onScreen(s);
                    closeMenus();
                  }}
                >
                  {text(LESSON_KEYS[idx])}
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={onSettings} className="hover:underline">
          {text("menu.options")}
        </button>
        <div className="relative ml-auto">
          <button
            type="button"
            aria-haspopup="true"
            aria-expanded={openMenu === "help"}
            onClick={() => {
              toggle("help");
            }}
            className="hover:underline"
          >
            {text("menu.help")}
          </button>
          {openMenu === "help" && (
            <div role="menu" className={`${MENU_POP} right-0 left-auto`}>
              <button
                type="button"
                role="menuitem"
                className={MENU_ITEM}
                onClick={() => {
                  setAboutOpen(true);
                  closeMenus();
                }}
              >
                {text("menu.about")}
              </button>
            </div>
          )}
        </div>
      </nav>
      {aboutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => {
            setAboutOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={text("about.title")}
            className={`${RAISED} w-full max-w-md bg-[#d4d0c8] p-3`}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <p className="text-sm font-bold text-black">{text("about.title")}</p>
            <VersionLine
              version={version}
              versionState={versionState}
              text={text}
              className="text-black"
            />
            <p className="mt-1 text-sm text-black">{text("about.body")}</p>
            <p className="mt-1 text-sm text-black">{text("about.platforms")}</p>
            <button
              type="button"
              autoFocus
              onClick={() => {
                setAboutOpen(false);
              }}
              className={`${RAISED} mt-3 bg-[#d4d0c8] px-3 py-1 text-sm text-black`}
            >
              {text("menu.close")}
            </button>
          </div>
        </div>
      )}
      <div
        className={
          android
            ? "flex w-full max-w-full flex-nowrap items-stretch gap-1 p-1 pr-3"
            : "flex w-fit max-w-full flex-wrap items-stretch gap-1.5 p-1"
        }
        role="toolbar"
        aria-label="screens"
      >
        {screens.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={screen === s.id}
            onClick={() => {
              onScreen(s.id);
            }}
            className={`flex flex-col items-center justify-center text-black ${
              android
                ? "w-24 flex-none gap-0.5 px-1 py-0.5 text-sm"
                : "min-h-22 min-w-30 flex-1 gap-1 px-3 py-2 text-sm"
            } ${screen === s.id ? `${SUNKEN} bg-[#d4d0c8] font-bold` : `${RAISED} bg-[#d4d0c8]`}`}
          >
            <span
              aria-hidden="true"
              className={android ? "text-[36px] leading-none" : "text-5xl leading-none"}
            >
              {s.icon}
            </span>
            <span className="text-center leading-tight">{text(s.key)}</span>
          </button>
        ))}
        <div
          className={`flex items-center ${RAISED} bg-[#d4d0c8] ${
            android
              ? "flex-col justify-center gap-0.5 px-3 py-0.5"
              : "min-w-48 flex-col justify-center gap-1 px-3 py-1"
          }`}
          role="group"
          aria-label={text("classic.level")}
        >
          {[1, 2, 3].map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={level === l}
              onClick={() => {
                onLevel(l);
              }}
              className={`flex items-center gap-1 rounded-full border whitespace-nowrap text-black ${
                android
                  ? "flex-1 px-5 py-px text-[11px] leading-none"
                  : "px-4 py-0.5 text-sm leading-tight"
              } ${level === l ? `${SUNKEN} bg-white font-bold` : `${RAISED} bg-[#d4d0c8]`}`}
            >
              <span
                aria-hidden="true"
                className={`inline-block rounded-full border border-black ${
                  android ? "h-2.5 w-2.5" : "h-2.5 w-2.5"
                } ${LEVEL_DOTS[l - 1]}`}
              />
              {text("classic.level")} {String(l)}
            </button>
          ))}
        </div>
        <div
          className={`flex ${SUNKEN} bg-[#d4d0c8] ${
            android
              ? "ml-auto flex-col items-start gap-0.5 px-1.5 py-0.5"
              : "min-w-64 flex-col gap-1 px-3 py-1"
          }`}
        >
          <div
            className={`flex ${android ? "gap-1 text-lg" : "gap-3 text-3xl"}`}
            role="group"
            aria-label="language"
          >
            <button
              type="button"
              aria-pressed={layout === "traditional"}
              aria-label={text("layout.traditional")}
              title={text("layout.traditional")}
              onClick={() => {
                onLayout("traditional");
              }}
              className={layout === "traditional" ? "outline-2 outline-black" : "opacity-50"}
            >
              {"\uD83C\uDDF3\uD83C\uDDF5"}
            </button>
            <button
              type="button"
              aria-pressed={layout === "romanized"}
              aria-label={text("layout.romanized")}
              title={text("layout.romanized")}
              onClick={() => {
                onLayout("romanized");
              }}
              className={`${layout === "romanized" ? "outline-2 outline-black" : "opacity-50"} px-1 text-base font-bold`}
            >
              {"\u0905"}
            </button>
            <button
              type="button"
              aria-pressed={layout === "qwerty"}
              aria-label={text("layout.english")}
              title={text("layout.english")}
              onClick={() => {
                onLayout("qwerty");
              }}
              className={layout === "qwerty" ? "outline-2 outline-black" : "opacity-50"}
            >
              {"\uD83C\uDDEC\uD83C\uDDE7"}
            </button>
          </div>
          <div className={android ? "flex flex-col items-start gap-0.5" : "contents"}>
            <button
              type="button"
              disabled={profileManagerDisabled}
              title={profileManagerDisabled ? text("profile.activeLesson") : text("profile.manage")}
              onClick={() => onProfiles?.()}
              className={`bg-[#d4d0c8] text-black ${RAISED} ${android ? "px-2 py-0.5 text-[10px]" : "px-2 py-1 text-sm"} disabled:opacity-50`}
            >
              {text("profile.manage")}: {profileName ?? name ?? ""}
            </button>
            <p
              className={`whitespace-nowrap text-black ${android ? "text-[10px] leading-none" : "text-sm"}`}
              aria-live="polite"
            >
              {text("classic.avgSpeed")}:{" "}
              {(profileAvgWpm ?? avgWpm ?? null) === null
                ? text("profile.noAverage")
                : `${String(Math.round(profileAvgWpm ?? avgWpm ?? 0))} w/m`}{" "}
              {text("typing.wpm")}: {Math.round(liveWpm ?? 0)}
            </p>
          </div>
        </div>
      </div>
      <div className={`flex flex-1 flex-col bg-white ${SUNKEN} ${android ? "min-h-0 p-1" : "p-4"}`}>
        {children}
      </div>
    </section>
  );
}
