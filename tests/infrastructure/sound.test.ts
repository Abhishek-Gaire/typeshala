/** Unit tests for the key sound wrapper (issues #23, #37). */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type FakeAudio = {
  preload: string;
  currentTime: number;
  play: ReturnType<typeof vi.fn>;
};

describe("sound wrapper", () => {
  const originals: FakeAudio[] = [];

  beforeEach(() => {
    originals.length = 0;
    vi.stubGlobal(
      "Audio",
      vi.fn(function (this: FakeAudio) {
        const audio: FakeAudio = {
          preload: "",
          currentTime: 5,
          play: vi.fn(() => Promise.resolve()),
        };
        originals.push(audio);
        return audio as unknown as HTMLAudioElement;
      }),
    );
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("plays the correct-key click by resetting and playing one element (AC-5)", async () => {
    const { playCorrectKeySound } = await import("../../src/infrastructure/sound");

    playCorrectKeySound();
    playCorrectKeySound();

    expect(originals).toHaveLength(1);
    expect(originals[0].currentTime).toBe(0);
    expect(originals[0].play).toHaveBeenCalledTimes(2);
  });

  it("plays the wrong-key beep by resetting and playing one element (AC-5)", async () => {
    const { playWrongKeySound } = await import("../../src/infrastructure/sound");

    playWrongKeySound();
    playWrongKeySound();

    expect(originals).toHaveLength(1);
    expect(originals[0].currentTime).toBe(0);
    expect(originals[0].play).toHaveBeenCalledTimes(2);
  });

  it("keeps click and error sounds on separate elements", async () => {
    const { playCorrectKeySound, playWrongKeySound } =
      await import("../../src/infrastructure/sound");

    playCorrectKeySound();
    playWrongKeySound();

    expect(originals).toHaveLength(2);
    expect(originals[0].play).toHaveBeenCalledTimes(1);
    expect(originals[1].play).toHaveBeenCalledTimes(1);
  });
});
