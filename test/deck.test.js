const test = require("node:test");
const assert = require("node:assert");
const D = require("../src/deck.js");
const S = require("../src/scheduler.js");

const fake = (init) => {
  const m = new Map(Object.entries(init || {}));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)) };
};
const w = (article, word) => ({ article, word, sentence: "s" });

test("custom words round trip; corrupt or missing gives []", () => {
  const s = fake();
  assert.deepStrictEqual(D.loadCustomWords(s), []);
  D.saveCustomWords(s, [w("der", "Hund")]);
  assert.deepStrictEqual(D.loadCustomWords(s), [w("der", "Hund")]);
  assert.deepStrictEqual(D.loadCustomWords(fake({ [D.KEY]: "{oops" })), []);
  assert.deepStrictEqual(D.loadCustomWords(fake({ [D.KEY]: '[{"word":1}]' })), []);
});

test("mergeWords appends new words and drops duplicates", () => {
  const m = D.mergeWords([w("der", "Hund")], [w("der", "hund"), w("die", "Kuh")]);
  assert.deepStrictEqual(m.map((x) => x.word), ["Hund", "Kuh"]);
});

test("pickNext: new words are due, answered future words are not", () => {
  const words = [w("der", "A"), w("der", "B"), w("der", "C")];
  const progress = { "der a": { level: 1, due: 2000 }, "der b": { level: 0, due: 500 } };
  assert.strictEqual(D.pickNext(words, progress, 1000, S.isDue).word, "C");
  assert.strictEqual(D.pickNext(words, progress, 1000, S.isDue, "der c").word, "B");
  assert.strictEqual(D.pickNext(words, { "der a": { level: 1, due: 2000 }, "der b": { level: 0, due: 5000 }, "der c": { level: 0, due: 3000 } }, 1000, S.isDue), null);
});

test("nextDueTime", () => {
  assert.strictEqual(D.nextDueTime([w("der", "A")], {}, 0), null);
  const ws = [w("der", "A"), w("der", "B")];
  assert.strictEqual(D.nextDueTime(ws, { "der a": { level: 0, due: 9 }, "der b": { level: 0, due: 4 } }, 0), 4);
  // overdue ignored, earliest future returned
  assert.strictEqual(D.nextDueTime(ws, { "der a": { level: 0, due: 9 }, "der b": { level: 0, due: 4 } }, 5), 9);
  assert.strictEqual(D.nextDueTime(ws, { "der a": { level: 0, due: 3 }, "der b": { level: 0, due: 4 } }, 5), null);
});

test("mergeWords ignores malformed entries", () => {
  const bad = [null, undefined, 5, {}, { word: "X" }, { article: "der", word: 1, sentence: "s" }, { article: "xx", word: "Y", sentence: "s" }];
  assert.deepStrictEqual(D.mergeWords([w("der", "A"), ...bad], [...bad, w("die", "B")]), [w("der", "A"), w("die", "B")]);
});

test("addCustomWords reports storage failure but still merges", () => {
  const failing = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
  const r = D.addCustomWords(failing, [w("der", "A")], [], [w("die", "B")]);
  assert.strictEqual(r.saved, false);
  assert.strictEqual(r.words.length, 2);
  const ok = D.addCustomWords(fake(), [w("der", "A")], [], [w("die", "B")]);
  assert.strictEqual(ok.saved, true);
});

test("loadStarterWords reports fetch failures", async () => {
  const good = await D.loadStarterWords(async () => ({ ok: true, json: async () => [w("der", "A"), { bad: 1 }] }), "u");
  assert.deepStrictEqual(good, { words: [w("der", "A")], error: false });
  for (const f of [async () => { throw new Error("offline"); }, async () => ({ ok: false }), async () => ({ ok: true, json: async () => { throw new Error("x"); } }), async () => ({ ok: true, json: async () => ({}) })]) {
    assert.deepStrictEqual(await D.loadStarterWords(f, "u"), { words: [], error: true });
  }
});

test("same word with different articles has separate progress", () => {
  const words = [w("der", "Band"), w("das", "Band")];
  const progress = { [D.entryKey(words[0])]: { level: 1, due: 9000 } };
  assert.strictEqual(D.pickNext(words, progress, 1000, S.isDue).article, "das");
  assert.strictEqual(D.nextDueTime(words, progress, 1000), 9000);
});
