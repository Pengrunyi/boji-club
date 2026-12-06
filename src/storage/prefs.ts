const KEY = "boji-club-sound";

export function loadSoundEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

export function saveSoundEnabled(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* private mode or disabled storage */
  }
}

const GUST_HINT = "boji-club-gust-hint";

export function loadGustHint(): boolean {
  try {
    return localStorage.getItem(GUST_HINT) === "1";
  } catch {
    return false;
  }
}

export function saveGustHint(): void {
  try {
    localStorage.setItem(GUST_HINT, "1");
  } catch {
    /* private mode or disabled storage */
  }
}
