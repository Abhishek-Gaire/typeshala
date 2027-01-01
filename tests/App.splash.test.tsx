import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "../src/App";

// Nothing ever resolves: this is the app's first frames.
vi.mock("../src/infrastructure/tauriApi", () => {
  const pending = () => new Promise(() => {});
  return {
    getSettings: pending,
    saveSettings: pending,
    getAppVersion: pending,
    initializeProfiles: pending,
  };
});

describe("App startup", () => {
  it("shows the splash before settings and profiles have loaded", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1, name: "Typeshala" })).toBeDefined();
  });
});
