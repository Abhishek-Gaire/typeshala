import errorBeepUrl from "../assets/sounds/error-beep.wav";

let audio: HTMLAudioElement | null = null;

function getAudio(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (audio === null) {
    audio = new Audio(errorBeepUrl);
    audio.preload = "auto";
  }
  return audio;
}

/** Play the wrong-key error sound once. Reuses one element to avoid overlap. */
export function playWrongKeySound(): void {
  const el = getAudio();
  if (el === null) return;
  el.currentTime = 0;
  void el.play().catch(() => {
    // Playback can be blocked before a user gesture or unsupported; ignore.
  });
}

/** Reset the cached audio element (tests only). */
export function resetErrorSoundForTests(): void {
  audio = null;
}
