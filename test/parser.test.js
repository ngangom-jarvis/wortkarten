const test = require("node:test");
const assert = require("node:assert");
const { parseWords } = require("../src/parser.js");

test("valid line, with extra spaces", () => {
  const r = parseWords("  der   Hund ;   Der Hund bellt laut.  ");
  assert.deepStrictEqual(r.words, [{ word: "Hund", article: "der", sentence: "Der Hund bellt laut." }]);
  assert.deepStrictEqual(r.errors, []);
});

test("missing article", () => {
  const r = parseWords("Hund; Der Hund bellt.\nein Hund; x");
  assert.strictEqual(r.words.length, 0);
  assert.deepStrictEqual(r.errors.map((e) => e.line), [1, 2]);
});

test("missing semicolon", () => {
  const r = parseWords("der Hund Der Hund bellt.");
  assert.strictEqual(r.words.length, 0);
  assert.strictEqual(r.errors[0].line, 1);
});

test("empty word or sentence is an error", () => {
  const r = parseWords("der ; Satz.\ndie Katze;   ");
  assert.deepStrictEqual(r.errors.map((e) => e.line), [1, 2]);
});

test("empty lines skipped silently, line numbers count them", () => {
  const r = parseWords("\n\ndie Katze; Die Katze schläft.\n   \nkaputt\n");
  assert.strictEqual(r.words.length, 1);
  assert.deepStrictEqual(r.errors.map((e) => e.line), [5]);
});

test("duplicates in input and against existing are skipped", () => {
  const r = parseWords("der Hund; A.\nder hund; B.\ndie Katze; C.", [{ article: "die", word: "Katze", sentence: "x" }]);
  assert.deepStrictEqual(r.words.map((w) => w.word), ["Hund"]);
  assert.deepStrictEqual(r.duplicates.map((d) => d.line), [2, 3]);
  assert.deepStrictEqual(r.errors, []);
});

test("valid lines still added next to bad ones; CRLF handled", () => {
  const r = parseWords("der Hund; A.\r\nbad\r\ndas Pferd; B.");
  assert.strictEqual(r.words.length, 2);
  assert.strictEqual(r.errors[0].line, 2);
});
