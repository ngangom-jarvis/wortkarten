// Parser for pasted word lists. One line per word: "der Hund; Der Hund bellt laut."
// parseWords(text, existing) -> { words, errors, duplicates }
//  words:      valid new entries { word, article, sentence }
//  errors:     [{ line (1-based), text, reason }] for unreadable lines
//  duplicates: [{ line, text }] lines skipped because article+word already exists
// `existing` is an optional list of entries already known (duplicates are checked against it).
(function (root) {
  const ARTICLES = ["der", "die", "das"];

  function key(article, word) {
    return article.toLowerCase() + " " + word.toLowerCase();
  }

  function parseWords(text, existing) {
    const words = [];
    const errors = [];
    const duplicates = [];
    const seen = new Set();
    for (const e of existing || []) {
      if (e && typeof e.article === "string" && typeof e.word === "string") seen.add(key(e.article, e.word));
    }
    const lines = String(text == null ? "" : text).split(/\r\n|\r|\n/);
    lines.forEach((raw, i) => {
      const line = i + 1;
      const trimmed = raw.trim();
      if (trimmed === "") return;
      const fail = (reason) => errors.push({ line, text: trimmed, reason });
      const semi = trimmed.indexOf(";");
      if (semi < 0) return fail("Semikolon fehlt");
      const left = trimmed.slice(0, semi).trim();
      const sentence = trimmed.slice(semi + 1).trim();
      const m = left.match(/^(\S+)\s*(.*)$/);
      const article = m ? m[1].toLowerCase() : "";
      const word = m ? m[2].trim().replace(/\s+/g, " ") : "";
      if (!ARTICLES.includes(article)) return fail("Artikel muss der, die oder das sein");
      if (word === "") return fail("Wort fehlt");
      if (sentence === "") return fail("Beispielsatz fehlt");
      const k = key(article, word);
      if (seen.has(k)) return void duplicates.push({ line, text: trimmed });
      seen.add(k);
      words.push({ word, article, sentence });
    });
    return { words, errors, duplicates };
  }

  const api = { ARTICLES, parseWords };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Parser = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
