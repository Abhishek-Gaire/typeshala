/** First-launch splash screen tests (issue #7). */
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SplashScreen } from "../../src/components/SplashScreen";
import type { StringKey } from "../../src/i18n/keys";

const text = (key: StringKey): string => key;

describe("SplashScreen", () => {
  it("shows the name, tagline, and version", () => {
    render(<SplashScreen text={text} version="1.0.5" versionState="ready" />);
    expect(screen.getByRole("heading", { name: "splash.name" })).toBeDefined();
    expect(screen.getByText("splash.nameNe")).toBeDefined();
    expect(screen.getByText("splash.tagline")).toBeDefined();
    expect(screen.getByText("v1.0.5")).toBeDefined();
  });

  it("hides the version line while the version read is pending", () => {
    render(<SplashScreen text={text} version={null} versionState="pending" />);
    expect(screen.queryByText("about.versionUnavailable")).toBeNull();
    expect(screen.queryByText(/about\.version:/)).toBeNull();
  });

  it("fades out while leaving", () => {
    render(<SplashScreen text={text} version="1.0.5" versionState="ready" leaving />);
    expect(screen.getByRole("status").className).toContain("opacity-0");
  });

  it("has no dismiss handlers of its own (skip lives in the caller)", () => {
    render(<SplashScreen text={text} version="1.0.5" versionState="ready" />);
    fireEvent.click(screen.getByRole("status"));
    fireEvent.keyDown(screen.getByRole("status"), { key: "Escape" });
    fireEvent.keyDown(screen.getByRole("status"), { key: "a" });
    expect(screen.getByRole("heading", { name: "splash.name" })).toBeDefined();
  });
});
