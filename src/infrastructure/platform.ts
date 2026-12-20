/** Runtime platform gate. One frontend ships to desktop and Android (spec 0016). */
export function isAndroid(): boolean {
  return typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
}
