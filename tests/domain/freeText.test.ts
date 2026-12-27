/** Unit tests for free typing conversion (issue #9). */
import { describe, expect, it } from "vitest";
import { convertFreeText } from "../../src/domain/freeText";

describe("convertFreeText", () => {
  it("converts Traditional Preeti keys to Devanagari", () => {
    expect(convertFreeText("dk", "traditional")).toBe("मप");
    expect(convertFreeText("dd", "traditional")).toBe("मम");
  });

  it("flushes an extendable Traditional unit at the end and grows it on the next key", () => {
    expect(convertFreeText("k", "traditional")).toBe("प");
    expect(convertFreeText("km", "traditional")).toBe("फ");
  });

  it("keeps spaces between Traditional words", () => {
    expect(convertFreeText("d k", "traditional")).toBe("म प");
  });

  it("converts Romanized sequences to Devanagari", () => {
    expect(convertFreeText("mama", "romanized")).toBe("मम");
    expect(convertFreeText("ka", "romanized")).toBe("क");
  });

  it("shows a pending Romanized prefix until its sequence completes", () => {
    expect(convertFreeText("m", "romanized")).toBe("m");
    expect(convertFreeText("mam", "romanized")).toBe("मm");
  });

  it("keeps a pending prefix visible when the next key breaks the sequence (issue #12)", () => {
    expect(convertFreeText("ne", "romanized")).toBe("ne");
    expect(convertFreeText("nepal", "romanized")).toBe("neपl");
    expect(convertFreeText("mx", "romanized")).toBe("mx");
    expect(convertFreeText("kx", "romanized")).toBe("kx");
  });

  it("keeps a pending prefix visible when a space or Devanagari key interrupts it (issue #12)", () => {
    expect(convertFreeText("n ", "romanized")).toBe("n ");
    expect(convertFreeText("nम", "romanized")).toBe("nम");
  });

  it("passes Devanagari keys through (OS Nepali keyboard)", () => {
    expect(convertFreeText("म", "traditional")).toBe("म");
    expect(convertFreeText("मम", "romanized")).toBe("मम");
  });

  it("passes keys with no mapping through unchanged", () => {
    expect(convertFreeText("5", "romanized")).toBe("5");
  });

  it("leaves qwerty text unchanged", () => {
    expect(convertFreeText("hi", "qwerty")).toBe("hi");
  });
});
