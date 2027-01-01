/** Classic practice app. Only the classic shell ships (spec 0012). */
import { useCallback, useEffect, useState, type ReactNode } from "react";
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
import {
  createProfile,
  getProgress,
  initializeProfiles,
  loadLessons,
  renameProfile,
  resetProfileProgress,
  saveResult,
  setActiveProfile,
} from "./infrastructure/tauriApi";
import type { NewAttempt, ProfileState } from "./domain/datastore";
import { ProfileDialog, type ProfileAverages } from "./features/profiles/ProfileDialog";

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
  const [classicWpm, setClassicWpm] = useState(0);
  const [restartKey, setRestartKey] = useState(0);
  const [profileState, setProfileState] = useState<ProfileState | null>(null);
  const [profileAverages, setProfileAverages] = useState<ProfileAverages>({});
  const [profileDialogMode, setProfileDialogMode] = useState<"manager" | null>(null);
  const [profileError, setProfileError] = useState("");
  const [activeLesson, setActiveLesson] = useState(false);

  const layout = ui.layout;

  const refreshProfileAverages = useCallback(async (state: ProfileState) => {
    const entries = await Promise.all(
      state.profiles.map(async (profile) => {
        try {
          const progress = await getProgress({ profileId: profile.id });
          const completed = progress.attempts.filter((attempt) => attempt.completed);
          const average =
            completed.length === 0
              ? null
              : completed.reduce((sum, attempt) => sum + attempt.wpm, 0) / completed.length;
          return [profile.id, average] as const;
        } catch {
          return [profile.id, null] as const;
        }
      }),
    );
    setProfileAverages(Object.fromEntries(entries));
  }, []);

  useEffect(() => {
    void initializeProfiles()
      .then((state) => {
        setProfileState(state);
        setProfileError("");
        if (state.notice === "invalid-active-profile-repaired") {
          setProfileError("profile.invalidActive");
        }
        return refreshProfileAverages(state);
      })
      .catch(() => {
        setProfileError("profile.loadFailed");
      });
  }, [refreshProfileAverages]);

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
  // Starts at mount (settings pre-warm behind it) instead of waiting for
  // the settings load, so no blank screen precedes it.
  const splash = useSplash(true, ignoreSplashEnd);

  async function handleDone(attempt: NewAttempt) {
    try {
      await saveResult({
        ...attempt,
        profileId: profileState?.activeProfileId ?? "",
      });
      if (profileState !== null) await refreshProfileAverages(profileState);
    } catch {
      // Result screen removed: stay in practice on save failure.
    }
  }

  async function handleProfileOk(
    selectedProfileId: string,
    createName: string | null,
    renames: Map<string, string>,
  ) {
    try {
      let state: ProfileState | null = null;
      if (createName !== null) {
        state = await createProfile(createName);
      } else {
        state = await setActiveProfile(selectedProfileId);
      }
      for (const [profileId, name] of renames) {
        await renameProfile(profileId, name);
      }
      if (createName === null) {
        state = await setActiveProfile(selectedProfileId);
      } else {
        state = await initializeProfiles();
      }
      setProfileState(state);
      await refreshProfileAverages(state);
      setProfileDialogMode(null);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : ui.text("profile.loadFailed"));
    }
  }

  async function handleProfileReset(profileId: string) {
    try {
      await resetProfileProgress(profileId);
      if (profileState !== null) await refreshProfileAverages(profileState);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : ui.text("profile.loadFailed"));
    }
  }

  // Rendered around every branch below, at the same tree position, so it is on
  // screen from the first frame and its animation never restarts.
  const withSplash = (content: ReactNode) => (
    <>
      {splash.show && (
        <SplashScreen
          text={ui.text}
          version={ui.version}
          versionState={ui.versionState}
          leaving={splash.leaving}
        />
      )}
      {content}
    </>
  );

  if (!ui.loaded) {
    return withSplash(
      <LayoutShell>
        <StateView kind="loading" text={ui.text} />
      </LayoutShell>,
    );
  }
  if (profileState === null) {
    return withSplash(
      <LayoutShell>
        {profileError !== "" ? (
          <StateView kind="error" text={ui.text} />
        ) : (
          <StateView kind="loading" text={ui.text} />
        )}
      </LayoutShell>,
    );
  }

  const activeProfile =
    profileState.profiles.find((profile) => profile.id === profileState.activeProfileId) ??
    profileState.profiles[0];
  const profileAverage = profileAverages[activeProfile.id] ?? null;

  return withSplash(
    <LayoutShell fluid={view.name === "settings"}>
      {ui.notice && (
        <p role="status" className="px-4 pt-2 text-sm">
          {isStringKey(ui.notice) ? ui.text(ui.notice) : ui.notice}
        </p>
      )}
      {profileError !== "" && (
        <p role="status" className="px-4 pt-2 text-sm">
          {profileError}
        </p>
      )}
      {profileDialogMode !== null && (
        <ProfileDialog
          profiles={profileState.profiles}
          activeProfileId={profileState.activeProfileId}
          averages={profileAverages}
          locale={ui.locale}
          mode={profileDialogMode}
          text={ui.text}
          onCancel={() => {
            setProfileDialogMode(null);
          }}
          onOk={async (selectedId, createName, renames) => {
            await handleProfileOk(selectedId, createName, renames);
          }}
          onResetConfirm={handleProfileReset}
        />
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
          profileName={activeProfile.name}
          profileAvgWpm={profileAverage}
          liveWpm={classicWpm}
          version={ui.version}
          versionState={ui.versionState}
          text={ui.text}
          onScreen={setClassicScreen}
          onLevel={setClassicLevel}
          onLayout={(l) => {
            ui.setLayout(l);
            setReloadKey((k) => k + 1);
          }}
          onSettings={() => {
            setView({ name: "settings" });
          }}
          onProfiles={() => {
            if (!activeLesson) setProfileDialogMode("manager");
          }}
          profileManagerDisabled={activeLesson}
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
              profileId={profileState.activeProfileId}
              text={ui.text}
              sound={ui.sound}
              onActiveChange={setActiveLesson}
              onDone={(attempt) => {
                void handleDone(attempt);
              }}
              onStats={setClassicWpm}
            />
          )}
        </ClassicShell>
      )}
    </LayoutShell>,
  );
}
