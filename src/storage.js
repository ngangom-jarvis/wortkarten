// Progress storage: map of word text -> { level, due }, kept in localStorage.
// Storage is passed in (anything with getItem/setItem) so tests can use a fake.
// Never throws: missing/corrupt data gives an empty progress, failed saves return false.
(function (root) {
  const KEY = "wortkarten.progress.v1";

  function validState(s) {
    return !!s && typeof s === "object" && Number.isInteger(s.level) && s.level >= 0 &&
      typeof s.due === "number" && Number.isFinite(s.due);
  }

  // Returns a prototype-less object so words like "constructor" are safe keys.
  function loadProgress(storage) {
    const progress = Object.create(null);
    let raw;
    try {
      raw = storage.getItem(KEY);
      if (typeof raw !== "string") return progress;
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return progress;
      for (const word of Object.keys(data)) {
        if (validState(data[word])) progress[word] = { level: data[word].level, due: data[word].due };
      }
    } catch (e) {
      return Object.create(null);
    }
    return progress;
  }

  function saveProgress(storage, progress) {
    try {
      if (!progress || typeof progress !== "object" || Array.isArray(progress)) return false;
      const clean = Object.create(null);
      for (const word of Object.keys(progress)) {
        if (validState(progress[word])) clean[word] = { level: progress[word].level, due: progress[word].due };
      }
      storage.setItem(KEY, JSON.stringify(clean));
      return true;
    } catch (e) {
      return false;
    }
  }

  const api = { KEY, loadProgress, saveProgress };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Storage = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
