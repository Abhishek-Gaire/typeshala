/** Classic practice app. Only the classic shell ships (spec 0012). */
import { useCallback, useEffect, useState } from "react";
import { LayoutShell } from "./components/LayoutShell";
import { StateView } from "./components/StateView";
import { useUiSettings } from "./hooks/useUiSettings";
import { useSplash } from "./hooks/useSplash";
import { SettingsView } from "./features/settings/SettingsView";
import { GameView } from "./features/game/GameView";
import { ClassicShell } from "./components/ClassicShell";
import { SplashScreen } from "./components/SplashScreen";
import { ClassicScreen } from "./features/classic/ClassicScreen";
import type { ClassicScreenId } from "./domain/classicLayout";
import { isStringKey } from "./i18n/keys";
import { loadLessons, saveResult } from "./infrastructure/tauriApi";
import type { NewAttempt } from "./domain/datastore";

type View = { name: "classic" } | { name: "settings" };

/** Nothing is saved when the splash ends, so the next launch shows it again. */
const ignoreSplashEnd = () => {};

export default function App() {
  const ui = useUiSettings();
  const [view, setView] = useState<View>({ name: "classic" });
  const [reloadKey, setReloadKey] = useState(0);
  const [gamePrompts, setGamePrompts] = useState<string[]>([]);
  const [gameLoading, setGameLoading] = useState(false);
  const [classicScreen, setClassicScreen] = useState<ClassicScreenId>("home");
  const [classicLevel, setClassicLevel] = useState(1);
  const [classicName, setClassicName] = useState("");
  const [classicWpm, setClassicWpm] = useState(0);
  const [restartKey, setRestartKey] = useState(0);

  const layout = ui.layout;

  const loadGame = useCallback(async () => {
    setGameLoading(true);
    try {
      const items = await loadLessons();
      setGamePrompts(
        items.filter((l) => l.layout === "qwerty" || l.layout === "romanized").map((l) => l.prompt),
      );
    } catch {
      setGamePrompts([]);
    } finally {
      setGameLoading(false);
    }
  }, []);

  useEffect(() => {
    if (classicScreen !== "game") return;
    void loadGame();
  }, [classicScreen, loadGame, reloadKey]);

  // Splash (issue #7): animated on every launch, on every platform;
  // any key or pointer input skips it without reaching the screen below.
  const splash = useSplash(ui.loaded, ignoreSplashEnd);

  async function handleDone(attempt: NewAttempt) {
    try {
      await saveResult(attempt);
    } catch {
      // Result screen removed: stay in practice on save failure.
    }
  }

  if (!ui.loaded) {
    return (
      <LayoutShell>
        <StateView kind="loading" text={ui.text} />
      </LayoutShell>
    );
  }

  return (
    <LayoutShell fluid={view.name === "settings"}>
      {splash.show && (
        <SplashScreen
          text={ui.text}
          version={ui.version}
          versionState={ui.versionState}
          leaving={splash.leaving}
        />
      )}
      {ui.notice && (
        <p role="status" className="px-4 pt-2 text-sm">
          {isStringKey(ui.notice) ? ui.text(ui.notice) : ui.notice}
        </p>
      )}
      {view.name === "settings" ? (
        <div className="flex-1 bg-(--color-surface) pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-(--color-ink)">
          <div className="mx-auto w-full max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8 md:max-w-3xl md:px-8">
            <header className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setView({ name: "classic" });
                }}
                className="min-h-12 rounded-xl border border-(--color-chrome) px-4 text-sm font-semibold"
              >
                {ui.text("typing.back")}
              </button>
              <h1 className="text-xl font-bold">{ui.text("nav.settings")}</h1>
            </header>
            <SettingsView
              theme={ui.theme}
              locale={ui.locale}
              layout={ui.layout}
              sound={ui.sound}
              promptSize={ui.promptSize}
              version={ui.version}
              versionState={ui.versionState}
              text={ui.text}
              onTheme={(t) => {
                ui.setTheme(t);
              }}
              onLocale={(l) => {
                ui.setLocale(l);
              }}
              onLayout={(l) => {
                ui.setLayout(l);
                setReloadKey((k) => k + 1);
              }}
              onSound={(s) => {
                ui.setSound(s);
              }}
              onPromptSize={(s) => {
                ui.setPromptSize(s);
              }}
              onGetUpdates={() => {
                ui.getUpdates();
              }}
            />
          </div>
        </div>
      ) : (
        <ClassicShell
          screen={classicScreen}
          level={classicLevel}
          layout={layout}
          name={classicName}
          avgWpm={classicWpm}
          version={ui.version}
          versionState={ui.versionState}
          text={ui.text}
          onScreen={setClassicScreen}
          onLevel={setClassicLevel}
          onLayout={(l) => {
            ui.setLayout(l);
            setReloadKey((k) => k + 1);
          }}
          onName={setClassicName}
          onSettings={() => {
            setView({ name: "settings" });
          }}
          onRestart={() => {
            setRestartKey((k) => k + 1);
          }}
        >
          {classicScreen === "game" ? (
            gameLoading ? (
              <StateView kind="loading" text={ui.text} />
            ) : (
              <GameView
                key={`game-${layout}-${String(restartKey)}`}
                layout={layout}
                prompts={gamePrompts}
                text={ui.text}
                onQuit={() => {
                  setClassicScreen("home");
                }}
              />
            )
          ) : (
            <ClassicScreen
              key={`${classicScreen}-${String(classicLevel)}-${layout}-${String(restartKey)}`}
              screen={classicScreen}
              level={classicLevel}
              layout={layout}
              text={ui.text}
              onDone={(attempt) => {
                void handleDone(attempt);
              }}
              onStats={setClassicWpm}
            />
          )}
        </ClassicShell>
      )}
    </LayoutShell>
  );
}
