const test = require("node:test");
const assert = require("node:assert/strict");
const FR = require("../scripts/core.js");

test("levelIndexFromSearch reads a 1-based level and falls back to the first one", () => {
  assert.equal(FR.levelIndexFromSearch("?level=1"), 0);
  assert.equal(FR.levelIndexFromSearch("?level=5"), 4);
  assert.equal(FR.levelIndexFromSearch("?level=6"), 0);
  assert.equal(FR.levelIndexFromSearch("?level=0"), 0);
  assert.equal(FR.levelIndexFromSearch("?level=-2"), 0);
  assert.equal(FR.levelIndexFromSearch("?level=abc"), 0);
  assert.equal(FR.levelIndexFromSearch(""), 0);
  assert.equal(FR.levelIndexFromSearch(undefined), 0);
});

test("levelQuery and levelIndexFromSearch round-trip", () => {
  FR.LEVELS.forEach((_, i) => {
    assert.equal(FR.levelIndexFromSearch(FR.levelQuery(i)), i);
  });
});

test("clampLevelIndex wraps around in both directions", () => {
  assert.equal(FR.clampLevelIndex(-1), FR.LEVELS.length - 1);
  assert.equal(FR.clampLevelIndex(FR.LEVELS.length), 0);
  assert.equal(FR.clampLevelIndex("3"), 3);
  assert.equal(FR.clampLevelIndex("nope"), 0);
});

test("speedForDifficulty is faster for harder levels and has a safe default", () => {
  const speeds = [1, 2, 3, 4, 5].map(FR.speedForDifficulty);
  assert.deepEqual(speeds, [60, 55, 50, 45, 40]);
  assert.equal(FR.speedForDifficulty(9), 60);
  assert.equal(FR.speedForDifficulty(undefined), 60);
});

test("scoreFor gives 10 points per obstacle times the difficulty", () => {
  assert.equal(FR.scoreFor(0, 3), 0);
  assert.equal(FR.scoreFor(4, 1), 40);
  assert.equal(FR.scoreFor(4, 5), 200);
  assert.equal(FR.scoreFor(2), 20);
});

test("collides: mushrooms hit a runner on the ground, not a jumping one", () => {
  const mushroom = { left: 300, top: 500, bottom: 620 };
  const onGround = { left: 240, right: 330, top: 500, bottom: 620 };
  const inTheAir = { ...onGround, top: 300, bottom: 420 };
  assert.equal(FR.collides(onGround, mushroom, "down"), true);
  assert.equal(FR.collides(inTheAir, mushroom, "down"), false);
});

test("collides: birds hit a standing runner, not a crouching one", () => {
  const bird = { left: 300, top: 400, bottom: 480 };
  const standing = { left: 240, right: 330, top: 470, bottom: 620 };
  const crouching = { ...standing, top: 555 };
  assert.equal(FR.collides(standing, bird, "up"), true);
  assert.equal(FR.collides(crouching, bird, "up"), false);
});

test("collides: nothing happens when the obstacle is not under the runner's front", () => {
  const runner = { left: 240, right: 330, top: 500, bottom: 620 };
  assert.equal(FR.collides(runner, { left: 320, top: 500 }, "down"), false); // not reached yet
  assert.equal(FR.collides(runner, { left: 200, top: 500 }, "down"), false); // already behind
  assert.equal(FR.collides(runner, { left: 300, top: 500 }, "sideways"), false);
});

test("validateLevel accepts a good level and explains bad ones", () => {
  assert.deepEqual(FR.validateLevel({ difficulty: 2, blocks: [{ type: "A" }, { type: "C" }] }), []);
  assert.ok(FR.validateLevel(null).length);
  assert.match(FR.validateLevel({ difficulty: 7, blocks: [{ type: "A" }] })[0], /difficulty/);
  assert.match(FR.validateLevel({ difficulty: 1, blocks: [] })[0], /empty/);
  assert.match(FR.validateLevel({ difficulty: 1, blocks: [{ type: "Z" }] })[0], /unknown type/);
  assert.match(FR.validateLevel({ difficulty: 1 })[0], /array/);
  const tooLong = Array.from({ length: FR.MAX_BLOCKS + 1 }, () => ({ type: "A" }));
  assert.match(FR.validateLevel({ difficulty: 1, blocks: tooLong })[0], /at most/);
});

test("insertBlockAfter adds after the index without touching the input", () => {
  const blocks = [{ type: "A" }, { type: "B" }];
  const result = FR.insertBlockAfter(blocks, 0, "C");
  assert.deepEqual(result.map((b) => b.type), ["A", "C", "B"]);
  assert.deepEqual(blocks.map((b) => b.type), ["A", "B"]);
  assert.deepEqual(FR.insertBlockAfter(blocks, 1, "C").map((b) => b.type), ["A", "B", "C"]);
  assert.throws(() => FR.insertBlockAfter(blocks, 0, "Q"), /Unknown block type/);
});

test("insertBlockAfter stops at the maximum level size", () => {
  const full = Array.from({ length: FR.MAX_BLOCKS }, () => ({ type: "A" }));
  assert.equal(FR.insertBlockAfter(full, 3, "B").length, FR.MAX_BLOCKS);
});

test("replaceBlock and removeBlock work on one block and ignore bad indexes", () => {
  const blocks = [{ type: "A" }, { type: "B" }, { type: "C" }];
  assert.deepEqual(FR.replaceBlock(blocks, 1, "C").map((b) => b.type), ["A", "C", "C"]);
  assert.deepEqual(FR.removeBlock(blocks, 0).map((b) => b.type), ["B", "C"]);
  assert.deepEqual(FR.removeBlock(blocks, 9).map((b) => b.type), ["A", "B", "C"]);
  assert.deepEqual(FR.replaceBlock(blocks, -1, "A").map((b) => b.type), ["A", "B", "C"]);
  assert.deepEqual(blocks.map((b) => b.type), ["A", "B", "C"]);
});

test("sanitizeFileName keeps a usable .jmpr name", () => {
  assert.equal(FR.sanitizeFileName("mon niveau"), "mon niveau.jmpr");
  assert.equal(FR.sanitizeFileName("niveau.jmpr"), "niveau.jmpr");
  assert.equal(FR.sanitizeFileName("../../etc/passwd"), "....etcpasswd.jmpr");
  assert.equal(FR.sanitizeFileName("   "), "niveau.jmpr");
  assert.equal(FR.sanitizeFileName(null), "niveau.jmpr");
});

test("serializeLevel produces JSON that validates again", () => {
  const level = { title: "T", difficulty: 1, blocks: [{ type: "B" }] };
  assert.deepEqual(FR.validateLevel(JSON.parse(FR.serializeLevel(level))), []);
});
