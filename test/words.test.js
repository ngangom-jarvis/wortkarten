const test = require("node:test");
const assert = require("node:assert");
const words = require("../data/words.json");

test("starter list has exactly 40 entries", () => {
  assert.strictEqual(words.length, 40);
});

test("every entry has word, valid article and sentence", () => {
  for (const e of words) {
    assert.ok(typeof e.word === "string" && e.word.trim() !== "", "word");
    assert.ok(["der", "die", "das"].includes(e.article), `article of ${e.word}`);
    assert.ok(typeof e.sentence === "string" && e.sentence.trim() !== "", `sentence of ${e.word}`);
  }
});

test("words are unique", () => {
  assert.strictEqual(new Set(words.map(e => e.word)).size, words.length);
});
