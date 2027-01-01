import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useUiSettings } from "../../src/hooks/useUiSettings";
import { defaultSettings } from "../../src/domain/datastore";

const api = vi.hoisted(() => ({
  getSettings: vi.fn(),
  saveSettings: vi.fn(),
  getAppVersion: vi.fn(() => Promise.resolve("1.0.0")),
  openDownloadPage: vi.fn(),
}));
vi.mock("../../src/infrastructure/tauriApi", () => api);

describe("theme at startup", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    localStorage.clear();
  });

  it("keeps the pre-paint theme while settings are loading", () => {
    api.getSettings.mockReturnValue(new Promise(() => {}));
    document.documentElement.classList.add("dark");
    renderHook(() => useUiSettings());
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("remembers the saved theme for the next launch", async () => {
    api.getSettings.mockResolvedValue({ ...defaultSettings(), theme: "dark" });
    renderHook(() => useUiSettings());
    await waitFor(() => {
      expect(localStorage.getItem("typeshala.theme")).toBe("dark");
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
