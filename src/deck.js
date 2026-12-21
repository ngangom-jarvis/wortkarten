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

  // Starter words first, then custom words that are not already present (same article + word).
  // Custom words have no progress yet, so they are due (new).
  function mergeWords(starter, custom) {
    const seen = new Set();
    const out = [];
    for (const e of [...starter, ...custom]) {
      const k = e.article.toLowerCase() + " " + e.word.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(e);
    }
    return out;
  }

  // Next due card: never-seen words first (list order), then the longest overdue.
  // Returns null when nothing is due. `skipWord` avoids showing the same card twice in a row if possible.
  function pickNext(words, progress, now, isDue, skipWord) {
    const due = words.filter((w) => isDue(progress[w.word], now));
    if (due.length === 0) return null;
    const rank = (w) => (progress[w.word] ? progress[w.word].due : -Infinity);
    const sorted = due.map((w, i) => ({ w, i })).sort((a, b) => rank(a.w) - rank(b.w) || a.i - b.i).map((x) => x.w);
    return sorted.find((w) => w.word !== skipWord) || sorted[0];
  }

  // Earliest future due time among all words, or null.
  function nextDueTime(words, progress) {
    let t = null;
    for (const w of words) {
      const s = progress[w.word];
      if (s && (t === null || s.due < t)) t = s.due;
    }
    return t;
  }

  const api = { KEY, loadCustomWords, saveCustomWords, mergeWords, pickNext, nextDueTime };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Deck = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
