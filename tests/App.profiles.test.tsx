import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../src/App";
import type { ProfileState } from "../src/domain/datastore";

const api = vi.hoisted(() => ({
  initializeProfiles: vi.fn(),
  getProgress: vi.fn(),
  createProfile: vi.fn(),
  setActiveProfile: vi.fn(),
  renameProfile: vi.fn(),
  resetProfileProgress: vi.fn(),
  loadLessons: vi.fn(),
  saveResult: vi.fn(),
}));

vi.mock("../src/infrastructure/tauriApi", () => api);

vi.mock("../src/hooks/useUiSettings", async () => {
  const { t } = await import("../src/i18n/keys");
  return {
    useUiSettings: () => ({
      theme: "light",
      locale: "en",
      layout: "qwerty",
      sound: true,
      promptSize: "standard",
      promptPx: 28,
      splashSeen: false,
      loaded: true,
      notice: null,
      version: null,
      versionState: "pending",
      text: (key: Parameters<typeof t>[0]) => t(key, "en"),
      setTheme: () => {},
      setLocale: () => {},
      setLayout: () => {},
      setSound: () => {},
      setPromptSize: () => {},
      markSplashSeen: () => {},
      getUpdates: () => {},
      clearNotice: () => {},
    }),
  };
});

vi.mock("../src/hooks/useSplash", () => ({
  useSplash: () => ({ show: false, leaving: false }),
}));

vi.mock("../src/features/classic/ClassicScreen", () => ({
  ClassicScreen: () => null,
}));

const profileState: ProfileState = {
  profiles: [
    {
      id: "p1",
      name: "Learner 1",
      createdAt: "2026-01-01T00:00:00Z",
      progressStartedAt: "2026-01-01T00:00:00Z",
    },
    {
      id: "p2",
      name: "Learner 2",
      createdAt: "2026-01-02T00:00:00Z",
      progressStartedAt: "2026-01-02T00:00:00Z",
    },
  ],
  activeProfileId: "p1",
};

describe("App profile dialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.initializeProfiles.mockResolvedValue(profileState);
    api.getProgress.mockImplementation(() => new Promise(() => {}));
  });

  it("keeps the saved profile active until the manager is opened", async () => {
    const user = userEvent.setup();
    render(<App />);

    const manageButton = await screen.findByRole("button", { name: "Learners: Learner 1" });
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(manageButton);
    await screen.findByRole("dialog", { name: "Learners" });
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Learners" })).toBeNull();
    });
    expect(api.initializeProfiles).toHaveBeenCalledTimes(1);
  });
});
