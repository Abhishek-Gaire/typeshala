/** The game stays desktop only: Android hides its toolbar button (spec 0016). */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ClassicShell } from "../../../src/components/ClassicShell";
import type { StringKey } from "../../../src/i18n/keys";

const text = (key: StringKey): string => key;

function renderShell() {
  render(
    <ClassicShell
      screen="home"
      level={1}
      layout="qwerty"
      name=""
      avgWpm={0}
      version={null}
      versionState="pending"
      text={text}
      onScreen={() => {}}
      onLevel={() => {}}
      onLayout={() => {}}
      onName={() => {}}
      onSettings={() => {}}
      onRestart={() => {}}
    >
      <p>body</p>
    </ClassicShell>,
  );
}

describe("ClassicShell game entry", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the game button on desktop", () => {
    renderShell();
    expect(screen.getByRole("button", { name: /classic\.game/ })).toBeDefined();
  });

  it("hides the game button on Android", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
    );
    renderShell();
    expect(screen.queryByRole("button", { name: /classic\.game/ })).toBeNull();
  });
});
