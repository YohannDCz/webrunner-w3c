// Checks that every local file referenced by the pages and styles exists,
// with the exact same letter case: static hosts (GitHub Pages, Vercel) are
// case-sensitive even when a Mac is not.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function existsExactCase(file) {
  const parts = path.relative(root, file).split(path.sep);
  let dir = root;
  for (const part of parts) {
    if (!fs.existsSync(dir) || !fs.readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return true;
}

function references(file) {
  const text = fs.readFileSync(file, "utf8");
  const found = [];
  const patterns = file.endsWith(".css")
    ? [/url\(\s*['"]?([^'")]+)['"]?\s*\)/g]
    : [/\b(?:src|href)\s*=\s*"([^"]+)"/g, /\b(?:src|href)\s*=\s*'([^']+)'/g];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) found.push(match[1]);
  }
  return found.filter((ref) => !/^(https?:|data:|mailto:|#|\$\{)/.test(ref) && !ref.includes("${"));
}

const sources = walk(root).filter((f) => /\.(html|css)$/.test(f) && !f.includes(`${path.sep}tests${path.sep}`));

for (const source of sources) {
  test(`${path.relative(root, source)} only links to files that exist`, () => {
    for (const ref of references(source)) {
      const clean = decodeURI(ref.split(/[?#]/)[0]);
      if (!clean) continue;
      const target = path.resolve(path.dirname(source), clean);
      assert.ok(target.startsWith(root), `${ref} points outside the project`);
      assert.ok(existsExactCase(target), `${ref} does not exist (check the letter case)`);
    }
  });
}

test("scripts reference images that exist", () => {
  const scripts = walk(path.join(root, "scripts")).filter((f) => f.endsWith(".js"));
  for (const script of scripts) {
    const text = fs.readFileSync(script, "utf8");
    for (const match of text.matchAll(/\.\/assets\/[\w/.-]+\.(?:png|webp|mp3)/g)) {
      assert.ok(existsExactCase(path.join(root, match[0])), `${match[0]} in ${path.basename(script)}`);
    }
  }
});
