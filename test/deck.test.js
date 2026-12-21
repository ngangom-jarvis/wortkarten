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
  const progress = { A: { level: 1, due: 2000 }, B: { level: 0, due: 500 } };
  assert.strictEqual(D.pickNext(words, progress, 1000, S.isDue).word, "C");
  assert.strictEqual(D.pickNext(words, progress, 1000, S.isDue, "C").word, "B");
  assert.strictEqual(D.pickNext(words, { A: { level: 1, due: 2000 }, B: { level: 0, due: 5000 }, C: { level: 0, due: 3000 } }, 1000, S.isDue), null);
});

test("nextDueTime", () => {
  assert.strictEqual(D.nextDueTime([w("der", "A")], {}), null);
  assert.strictEqual(D.nextDueTime([w("der", "A"), w("der", "B")], { A: { level: 0, due: 9 }, B: { level: 0, due: 4 } }), 4);
});
