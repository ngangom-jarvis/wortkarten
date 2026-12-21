// Deck helpers: custom word storage, merging and picking the next due card.
(function (root) {
  const KEY = "wortkarten.customwords.v1";
  const ARTICLES = ["der", "die", "das"];

  function validEntry(e) {
    return !!e && typeof e.word === "string" && e.word.trim() !== "" && ARTICLES.includes(e.article) &&
      typeof e.sentence === "string" && e.sentence.trim() !== "";
  }

  // Never throws: missing/corrupt data gives [].
  function loadCustomWords(storage) {
    try {
      const raw = storage.getItem(KEY);
      if (typeof raw !== "string") return [];
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter(validEntry).map((e) => ({ word: e.word, article: e.article, sentence: e.sentence }));
    } catch (e) {
      return [];
    }
  }

  function saveCustomWords(storage, words) {
    try {
      storage.setItem(KEY, JSON.stringify(words.filter(validEntry)));
      return true;
    } catch (e) {
      return false;
    }
  }

  // Stable identity of an entry (article + word), used for dedupe and progress keys.
  function entryKey(e) {
    return e.article.toLowerCase() + " " + e.word.toLowerCase();
  }

  // Starter words first, then custom words that are not already present (same article + word).
  // Custom words have no progress yet, so they are due (new).
  function mergeWords(starter, custom) {
    const seen = new Set();
    const out = [];
    for (const e of [...starter, ...custom].filter(validEntry)) {
      const k = entryKey(e);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(e);
    }
    return out;
  }

  // Next due card: never-seen words first (list order), then the longest overdue.
  // Returns null when nothing is due. `skipKey` (an entryKey) avoids showing the same card twice in a row if possible.
  function pickNext(words, progress, now, isDue, skipKey) {
    const due = words.filter((w) => isDue(progress[entryKey(w)], now));
    if (due.length === 0) return null;
    const rank = (w) => (progress[entryKey(w)] ? progress[entryKey(w)].due : -Infinity);
    const sorted = due.map((w, i) => ({ w, i })).sort((a, b) => rank(a.w) - rank(b.w) || a.i - b.i).map((x) => x.w);
    return sorted.find((w) => entryKey(w) !== skipKey) || sorted[0];
  }

  // Earliest strictly-future due time among all words, or null (overdue cards are ignored).
  function nextDueTime(words, progress, now) {
    let t = null;
    for (const w of words) {
      const s = progress[entryKey(w)];
      if (s && s.due > now && (t === null || s.due < t)) t = s.due;
    }
    return t;
  }

  // Adds parsed words to custom list, saves, merges. `saved` is false if storage failed.
  function addCustomWords(storage, starter, custom, added) {
    const nextCustom = custom.concat(added);
    const saved = saveCustomWords(storage, nextCustom);
    return { custom: nextCustom, words: mergeWords(starter, nextCustom), saved };
  }

  // Loads starter words. Never throws: { words, error } where error is true on any failure.
  async function loadStarterWords(fetchFn, url) {
    try {
      const res = await fetchFn(url);
      if (!res.ok) return { words: [], error: true };
      const data = await res.json();
      if (!Array.isArray(data)) return { words: [], error: true };
      return { words: data.filter(validEntry), error: false };
    } catch (e) {
      return { words: [], error: true };
    }
  }

  const api = { KEY, entryKey, loadCustomWords, saveCustomWords, mergeWords, pickNext, nextDueTime, addCustomWords, loadStarterWords };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Deck = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
