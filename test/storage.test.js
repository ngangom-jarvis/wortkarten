const test = require("node:test");
const assert = require("node:assert");
const P = require("../src/storage.js");

function fakeStorage(initial) {
  const m = new Map(Object.entries(initial || {}));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

test("missing data gives empty progress", () => {
  assert.deepStrictEqual(Object.keys(P.loadProgress(fakeStorage())), []);
});

test("save then load restores progress keyed by word text", () => {
  const s = fakeStorage();
  assert.strictEqual(P.saveProgress(s, { Hund: { level: 2, due: 5000 }, Katze: { level: 0, due: 10 } }), true);
  const p = P.loadProgress(s);
  assert.deepStrictEqual(p.Hund, { level: 2, due: 5000 });
  assert.deepStrictEqual(p.Katze, { level: 0, due: 10 });
  assert.strictEqual(p.Maus, undefined);
});

test("corrupt JSON or wrong shape starts fresh", () => {
  for (const bad of ["{not json", "null", "[1,2]", "42", '"x"']) {
    const p = P.loadProgress(fakeStorage({ [P.KEY]: bad }));
    assert.deepStrictEqual(Object.keys(p), [], bad);
  }
});

test("invalid entries are dropped, valid ones kept", () => {
  const raw = JSON.stringify({
    Hund: { level: 1, due: 100 },
    Katze: { level: "x", due: 100 },
    Maus: { level: 1 },
    Baum: null,
    Haus: { level: -1, due: 5 },
  });
  assert.deepStrictEqual(Object.keys(P.loadProgress(fakeStorage({ [P.KEY]: raw }))), ["Hund"]);
});

test("words named like Object properties are safe", () => {
  const raw = '{"__proto__":{"level":1,"due":1},"constructor":{"level":2,"due":2}}';
  const p = P.loadProgress(fakeStorage({ [P.KEY]: raw }));
  assert.deepStrictEqual(p.constructor, { level: 2, due: 2 });
  assert.strictEqual(({}).level, undefined);
});

test("throwing storage does not throw", () => {
  const bad = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("quota"); } };
  assert.deepStrictEqual(Object.keys(P.loadProgress(bad)), []);
  assert.strictEqual(P.saveProgress(bad, {}), false);
});

test("progress for a word survives a word list edit (matched by text)", () => {
  const s = fakeStorage();
  P.saveProgress(s, { Hund: { level: 3, due: 99 } });
  const words = ["Katze", "Hund"]; // reordered / new word added
  const p = P.loadProgress(s);
  assert.deepStrictEqual(words.map((w) => p[w] && p[w].level), [undefined, 3]);
});

test("save rejects invalid progress and does not persist invalid entries", () => {
  for (const bad of [null, undefined, 42, "x", [1, 2]]) {
    const s = fakeStorage();
    assert.strictEqual(P.saveProgress(s, bad), false);
    assert.strictEqual(s.getItem(P.KEY), null);
  }
  const s = fakeStorage();
  assert.strictEqual(P.saveProgress(s, {
    Hund: { level: 1, due: 100 }, Katze: { level: "x", due: 1 }, Maus: { level: 1 },
    Baum: null, Haus: { level: -1, due: 5 }, Tisch: { level: 1, due: NaN },
  }), true);
  assert.deepStrictEqual(Object.keys(JSON.parse(s.getItem(P.KEY))), ["Hund"]);
});

test("missing or malformed storage object never throws", () => {
  const bads = [undefined, null, {}, { getItem: 1, setItem: 2 }, { getItem() { return null; } }, { setItem() {} }, "str"];
  for (const b of bads) {
    assert.deepStrictEqual(Object.keys(P.loadProgress(b)), []);
    assert.doesNotThrow(() => P.saveProgress(b, { Hund: { level: 1, due: 1 } }));
  }
  assert.strictEqual(P.saveProgress({}, {}), false);
  assert.strictEqual(P.saveProgress({ getItem() {} }, {}), false);
});
