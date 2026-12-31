import errorBeepUrl from "../assets/sounds/error-beep.wav";
import clickSoftUrl from "../assets/sounds/click-soft.wav";

let errorAudio: HTMLAudioElement | null = null;
let correctAudio: HTMLAudioElement | null = null;

function getErrorAudio(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (errorAudio === null) {
    errorAudio = new Audio(errorBeepUrl);
    errorAudio.preload = "auto";
  }
  return errorAudio;
}

function getCorrectAudio(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (correctAudio === null) {
    correctAudio = new Audio(clickSoftUrl);
    correctAudio.preload = "auto";
  }
  return correctAudio;
}

function playOnce(el: HTMLAudioElement | null): void {
  if (el === null) return;
  el.currentTime = 0;
  void el.play().catch(() => {
    // Playback can be blocked before a user gesture or unsupported; ignore.
  });
}

/** Play the wrong-key error sound once. Reuses one element to avoid overlap. */
export function playWrongKeySound(): void {
  playOnce(getErrorAudio());
}

/** Play the correct-key click sound once. Reuses one element to avoid overlap. */
export function playCorrectKeySound(): void {
  playOnce(getCorrectAudio());
}

/** Reset the cached audio elements (tests only). */
export function resetErrorSoundForTests(): void {
  errorAudio = null;
  correctAudio = null;
}
