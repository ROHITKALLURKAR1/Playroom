const STORAGE_KEY = "playroom-state-v1";

export function createDefaultState() {
  return {
    version: 1,
    profile: { name: "Player", age: 8, avatar: "🦊" },
    results: [],
    settings: { sound: false },
    daily: { date: "", completed: false }
  };
}

let storageWarning = "";

export function getStorageWarning() {
  return storageWarning;
}

export function loadState() {
  storageWarning = "";
  let raw;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Playroom could not read local storage.", error);
    storageWarning = "Progress storage is unavailable in this browser. You can still play, but progress may not be saved.";
    return createDefaultState();
  }
  if (!raw) return createDefaultState();

  try {
    const saved = JSON.parse(raw);
    if (!saved || saved.version !== 1 || typeof saved !== "object") throw new Error("Unrecognized saved data.");
    const defaults = createDefaultState();
    return {
      ...defaults,
      ...saved,
      profile: { ...defaults.profile, ...(saved.profile || {}) },
      results: Array.isArray(saved.results) ? saved.results.filter((item) => item && typeof item.game === "string") : [],
      settings: { ...defaults.settings, ...(saved.settings || {}) },
      daily: { ...defaults.daily, ...(saved.daily || {}) }
    };
  } catch (error) {
    console.error("Playroom found unreadable saved progress.", error);
    storageWarning = "Saved progress could not be read, so this visit starts fresh. New progress can still be saved.";
    return createDefaultState();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageWarning = "";
    return true;
  } catch (error) {
    console.error("Playroom could not save progress.", error);
    storageWarning = "Progress could not be saved. Check your browser storage settings and try again.";
    return false;
  }
}
