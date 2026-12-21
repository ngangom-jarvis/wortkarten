const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

test("manifest uses relative start_url and scope", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.strictEqual(m.start_url, "./");
  assert.strictEqual(m.scope, "./");
  assert.strictEqual(m.display, "standalone");
});

test("index.html has iOS meta tags and only relative URLs", () => {
  const html = read("index.html");
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.match(html, /rel="manifest"/);
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (m[1].startsWith("#")) continue;
    assert.ok(!/^(\/|[a-z]+:)/i.test(m[1]), "not relative: " + m[1]);
  }
});

test("service worker precaches every file the page loads, incl. words.json", () => {
  const sw = read("sw.js");
  const html = read("index.html");
  const files = [...sw.match(/FILES = \[([\s\S]*?)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(files.includes("data/words.json"));
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(files.includes(m[1]), "missing in cache list: " + m[1]);
  for (const f of files) if (f !== "./") assert.ok(fs.existsSync(path.join(root, f)), "no such file: " + f);
  assert.match(sw, /const VERSION = "/);
  assert.ok(!/["'`]\/[a-z]/i.test(sw.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/startsWith\("wortkarten-"\)/, "")), "absolute path in sw.js");
  assert.match(read("app.js"), /register\("\.\/sw\.js"\)/);
});
