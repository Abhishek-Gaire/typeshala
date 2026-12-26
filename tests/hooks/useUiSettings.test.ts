/** useUiSettings layout tests (spec 0006, AC-1). */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { getAppVersion, getSettings, saveSettings } from "../../src/infrastructure/tauriApi";
import { defaultSettings } from "../../src/domain/datastore";
import { useUiSettings } from "../../src/hooks/useUiSettings";

vi.mock("../../src/infrastructure/tauriApi", () => ({
  getSettings: vi.fn(),
  saveSettings: vi.fn(),
  getAppVersion: vi.fn(),
  openDownloadPage: vi.fn(),
}));

const mockGet = vi.mocked(getSettings);
const mockSave = vi.mocked(saveSettings);
const mockVersion = vi.mocked(getAppVersion);

beforeEach(() => {
  mockGet.mockReset();
  mockSave.mockReset();
  mockVersion.mockReset();
  mockSave.mockResolvedValue(defaultSettings());
  mockVersion.mockResolvedValue("1.0.2");
});

describe("useUiSettings layout", () => {
  it("exposes the saved romanized layout once loaded (covers AC-1)", async () => {
    mockGet.mockResolvedValueOnce({ ...defaultSettings(), layout: "romanized" });
    const { result } = renderHook(() => useUiSettings());
    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    expect(result.current.layout).toBe("romanized");
  });

  it("persists a layout switch through the settings port (covers AC-1)", async () => {
    mockGet.mockResolvedValueOnce(defaultSettings());
    const { result } = renderHook(() => useUiSettings());
    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    act(() => {
      result.current.setLayout("romanized");
    });
    expect(result.current.layout).toBe("romanized");
    expect(mockSave).toHaveBeenCalledWith({ layout: "romanized" });
  });

  it("exposes splashSeen and persists marking it seen (issue #7)", async () => {
    mockGet.mockResolvedValueOnce(defaultSettings());
    const { result } = renderHook(() => useUiSettings());
    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    expect(result.current.splashSeen).toBe(false);
    act(() => {
      result.current.markSplashSeen();
    });
    expect(result.current.splashSeen).toBe(true);
    expect(mockSave).toHaveBeenCalledWith({ splashSeen: true });
  });

  it("never surfaces a notice when marking the splash seen fails to save", async () => {
    mockGet.mockResolvedValueOnce(defaultSettings());
    mockSave.mockRejectedValueOnce(new Error("no store outside Tauri"));
    const { result } = renderHook(() => useUiSettings());
    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    await act(async () => {
      result.current.markSplashSeen();
      await Promise.resolve();
    });
    expect(result.current.splashSeen).toBe(true);
    expect(result.current.notice).toBeNull();
  });

  it("falls back with a notice when settings cannot load (covers AC-6)", async () => {
    mockGet.mockRejectedValueOnce(new Error("missing store"));
    const { result } = renderHook(() => useUiSettings());
    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    expect(result.current.layout).toBe("qwerty");
    expect(result.current.notice).not.toBeNull();
  });
});
