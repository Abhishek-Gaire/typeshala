/** useSplash timing, skip, and reduced-motion tests (issue #7). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useSplash } from "../../src/hooks/useSplash";

function stubMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  stubMotion(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("useSplash", () => {
  it("stays hidden when not enabled", () => {
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSplash(false, onSeen));
    expect(result.current.show).toBe(false);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onSeen).not.toHaveBeenCalled();
  });

  it("auto-dismisses after the animation and fade (1.8 s + 0.3 s)", () => {
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSplash(true, onSeen));
    expect(result.current).toEqual({ show: true, leaving: false });
    act(() => {
      vi.advanceTimersByTime(1799);
    });
    expect(result.current.leaving).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toEqual({ show: true, leaving: true });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.show).toBe(false);
    expect(onSeen).toHaveBeenCalledTimes(1);
  });

  it("skips at once on a key press and the input never reaches the screen below", () => {
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSplash(true, onSeen));
    const below = vi.fn();
    document.body.addEventListener("keydown", below);
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    });
    expect(result.current.show).toBe(false);
    expect(onSeen).toHaveBeenCalledTimes(1);
    // Capture-phase skip stopped propagation before the bubble listener.
    expect(below).not.toHaveBeenCalled();
    // Later keys flow normally again.
    act(() => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
    });
    expect(below).toHaveBeenCalledTimes(1);
    document.body.removeEventListener("keydown", below);
  });

  it("skips at once on a pointer press", () => {
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSplash(true, onSeen));
    act(() => {
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    });
    expect(result.current.show).toBe(false);
    expect(onSeen).toHaveBeenCalledTimes(1);
  });

  it("under reduced motion holds the finished screen briefly, then continues with no fade", () => {
    stubMotion(true);
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSplash(true, onSeen));
    expect(result.current).toEqual({ show: true, leaving: false });
    act(() => {
      vi.advanceTimersByTime(1199);
    });
    expect(result.current.show).toBe(true);
    expect(onSeen).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.show).toBe(false);
    expect(onSeen).toHaveBeenCalledTimes(1);
  });
});
