const test = require("node:test");
const assert = require("node:assert");
const S = require("../src/scheduler.js");

const NOW = 1_000_000;

test("never-seen word is due", () => {
  assert.strictEqual(S.isDue(undefined, NOW), true);
  assert.strictEqual(S.isDue(null, NOW), true);
  assert.strictEqual(S.isDue({}, NOW), true);
});

test("isDue compares due time with now", () => {
  assert.strictEqual(S.isDue({ level: 1, due: NOW + 1 }, NOW), false);
  assert.strictEqual(S.isDue({ level: 1, due: NOW }, NOW), true);
  assert.strictEqual(S.isDue({ level: 1, due: NOW - 1 }, NOW), true);
});

test("known on a new word goes to level 0 with first interval", () => {
  assert.deepStrictEqual(S.answerKnown(undefined, NOW), { level: 0, due: NOW + S.INTERVALS[0] });
});

test("known moves up one level with a longer interval", () => {
  for (let l = 0; l < S.MAX_LEVEL; l++) {
    const next = S.answerKnown({ level: l, due: 0 }, NOW);
    assert.strictEqual(next.level, l + 1);
    assert.strictEqual(next.due, NOW + S.INTERVALS[l + 1]);
    assert.ok(S.INTERVALS[l + 1] > S.INTERVALS[l]);
  }
});

test("top level is capped", () => {
  const next = S.answerKnown({ level: S.MAX_LEVEL, due: 0 }, NOW);
  assert.strictEqual(next.level, S.MAX_LEVEL);
  assert.strictEqual(next.due, NOW + S.INTERVALS[S.MAX_LEVEL]);
  assert.strictEqual(S.answerKnown({ level: 99, due: 0 }, NOW).level, S.MAX_LEVEL);
});

test("again resets to level 0 with a short fixed delay", () => {
  for (const state of [undefined, { level: 0, due: 0 }, { level: S.MAX_LEVEL, due: 0 }]) {
    assert.deepStrictEqual(S.answerAgain(state, NOW), { level: 0, due: NOW + S.AGAIN_DELAY });
  }
  assert.ok(S.AGAIN_DELAY <= S.INTERVALS[0]);
});

test("a missed word is due again after the delay", () => {
  const s = S.answerAgain({ level: 3, due: 0 }, NOW);
  assert.strictEqual(S.isDue(s, NOW), false);
  assert.strictEqual(S.isDue(s, NOW + S.AGAIN_DELAY), true);
});

test("functions do not mutate input", () => {
  const s = Object.freeze({ level: 1, due: 5 });
  S.answerKnown(s, NOW);
  S.answerAgain(s, NOW);
});
