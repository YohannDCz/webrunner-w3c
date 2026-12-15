/**
 * Forest Run — game over / win screens: show the final score and make
 * Restart replay the same level.
 */
(function () {
  "use strict";

  const FR = window.ForestRun;
  const keys = FR.STORAGE_KEYS;

  function read(storage, key) {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  const fromUrl = new URLSearchParams(location.search).has("level");
  const levelIndex = fromUrl
    ? FR.levelIndexFromSearch(location.search)
    : FR.clampLevelIndex(read(sessionStorage, keys.level) || 0);

  const score = read(sessionStorage, keys.score);
  const scoreLabel = document.querySelector(".final-score");
  if (scoreLabel) scoreLabel.textContent = `Score: ${score === null ? 0 : score}`;

  const restart = document.querySelector(".restart");
  if (restart) restart.href = `../main.html${FR.levelQuery(levelIndex)}`;

  const muted = read(localStorage, keys.muted) === "1";
  document.querySelectorAll("audio").forEach((audio) => {
    audio.muted = muted;
  });
})();
