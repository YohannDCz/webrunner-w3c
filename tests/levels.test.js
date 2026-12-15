const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const FR = require("../scripts/core.js");

const root = path.join(__dirname, "..");
const levelDir = path.join(root, "scripts", "levels");
const files = fs.readdirSync(levelDir).filter((f) => f.endsWith(".jmpr"));

test("every level listed in the menu exists", () => {
  FR.LEVELS.forEach(({ file }) => {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} is missing`);
  });
});

for (const file of files) {
  test(`${file} is a valid level`, () => {
    const data = JSON.parse(fs.readFileSync(path.join(levelDir, file), "utf8"));
    assert.deepEqual(FR.validateLevel(data), []);
  });
}

test("the menu levels get harder in order", () => {
  const difficulties = FR.LEVELS.map(({ file }) =>
    JSON.parse(fs.readFileSync(path.join(root, file), "utf8")).difficulty
  );
  assert.deepEqual(difficulties, [1, 2, 3, 4, 5]);
});
