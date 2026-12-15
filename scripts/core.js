/**
 * Forest Run — pure game logic.
 *
 * Nothing in here touches the DOM, so the same file is loaded by the pages
 * (as `window.ForestRun`) and by the Node test suite (via `require`).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.ForestRun = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const LEVELS = Object.freeze([
    { name: "Découverte", file: "scripts/levels/level1.jmpr" },
    { name: "Normal", file: "scripts/levels/level2.jmpr" },
    { name: "Perfectionnement", file: "scripts/levels/level3.jmpr" },
    { name: "Expertise", file: "scripts/levels/level4.jmpr" },
    { name: "Maîtrise", file: "scripts/levels/level5.jmpr" },
  ]);

  const BLOCK_TYPES = Object.freeze(["A", "B", "C"]);
  const MAX_BLOCKS = 144;
  const POINTS_PER_OBSTACLE = 10;
  const BLOCK_WIDTH = 120;

  // Seconds needed to scroll the whole track, by difficulty (1 = easiest).
  const SPEED_BY_DIFFICULTY = Object.freeze({ 1: 60, 2: 55, 3: 50, 4: 45, 5: 40 });

  // Collision tolerances, in pixels, tuned with the original sprites.
  const HIT_MARGIN = 15;
  const PLAYER_HIT_WIDTH = 64;

  const STORAGE_KEYS = Object.freeze({
    level: "forestrun.level",
    score: "forestrun.score",
    muted: "forestrun.muted",
  });

  function clampLevelIndex(index) {
    const n = Number.parseInt(index, 10);
    if (!Number.isFinite(n)) return 0;
    return ((n % LEVELS.length) + LEVELS.length) % LEVELS.length;
  }

  /** Reads `?level=N` (1-based, as shown to players) and returns a 0-based index. */
  function levelIndexFromSearch(search) {
    const value = new URLSearchParams(search || "").get("level");
    if (value === null || !/^\d+$/.test(value)) return 0;
    const n = Number(value);
    return n >= 1 && n <= LEVELS.length ? n - 1 : 0;
  }

  function levelQuery(index) {
    return `?level=${clampLevelIndex(index) + 1}`;
  }

  function speedForDifficulty(difficulty) {
    return SPEED_BY_DIFFICULTY[difficulty] || SPEED_BY_DIFFICULTY[1];
  }

  /** Returns a list of problems; an empty list means the level is playable. */
  function validateLevel(data) {
    const errors = [];
    if (!data || typeof data !== "object") return ["level is not an object"];
    if (!Number.isInteger(data.difficulty) || !SPEED_BY_DIFFICULTY[data.difficulty]) {
      errors.push(`difficulty must be an integer from 1 to 5 (got ${data.difficulty})`);
    }
    if (!Array.isArray(data.blocks)) {
      errors.push("blocks must be an array");
      return errors;
    }
    if (data.blocks.length === 0) errors.push("blocks must not be empty");
    if (data.blocks.length > MAX_BLOCKS) {
      errors.push(`a level holds at most ${MAX_BLOCKS} blocks (got ${data.blocks.length})`);
    }
    data.blocks.forEach((block, i) => {
      if (!block || !BLOCK_TYPES.includes(block.type)) {
        errors.push(`block ${i} has an unknown type ${block && block.type}`);
      }
    });
    return errors;
  }

  /**
   * Same rule as the original game: the player's front edge must overlap the
   * obstacle's left edge, and the player must be low enough to touch a
   * mushroom ("down") or high enough to touch a bird ("up").
   */
  function collides(player, obstacle, kind) {
    const horizontal =
      player.right >= obstacle.left + HIT_MARGIN &&
      player.right - PLAYER_HIT_WIDTH <= obstacle.left;
    if (!horizontal) return false;
    if (kind === "down") return player.bottom >= obstacle.top;
    if (kind === "up") return player.top <= obstacle.bottom;
    return false;
  }

  function scoreFor(passedObstacles, difficulty) {
    return passedObstacles * POINTS_PER_OBSTACLE * (difficulty || 1);
  }

  // ---- Editor operations: return a new array, never mutate the input ----

  function assertType(type) {
    if (!BLOCK_TYPES.includes(type)) throw new Error(`Unknown block type: ${type}`);
  }

  function insertBlockAfter(blocks, index, type) {
    assertType(type);
    if (blocks.length >= MAX_BLOCKS) return blocks.slice();
    const at = Math.min(Math.max(index + 1, 0), blocks.length);
    return [...blocks.slice(0, at), { type }, ...blocks.slice(at)];
  }

  function replaceBlock(blocks, index, type) {
    assertType(type);
    if (index < 0 || index >= blocks.length) return blocks.slice();
    return blocks.map((block, i) => (i === index ? { type } : block));
  }

  function removeBlock(blocks, index) {
    if (index < 0 || index >= blocks.length) return blocks.slice();
    return blocks.filter((_, i) => i !== index);
  }

  /** Turns whatever the user typed into a safe download name. */
  function sanitizeFileName(name, fallback = "niveau") {
    const cleaned = String(name || "")
      .replace(/\.jmpr$/i, "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "")
      .trim();
    return `${cleaned || fallback}.jmpr`;
  }

  function serializeLevel(data) {
    return JSON.stringify(data, null, 2);
  }

  return Object.freeze({
    LEVELS,
    BLOCK_TYPES,
    MAX_BLOCKS,
    BLOCK_WIDTH,
    STORAGE_KEYS,
    clampLevelIndex,
    levelIndexFromSearch,
    levelQuery,
    speedForDifficulty,
    validateLevel,
    collides,
    scoreFor,
    insertBlockAfter,
    replaceBlock,
    removeBlock,
    sanitizeFileName,
    serializeLevel,
  });
});
