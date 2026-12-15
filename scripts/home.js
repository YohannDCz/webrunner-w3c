/**
 * Forest Run — home screen: pick a level with the arrows, then Play.
 * The choice travels to the game in the URL (main.html?level=N).
 */
(function () {
  "use strict";

  const FR = window.ForestRun;
  const label = document.getElementById("liste-niveau");
  const play = document.getElementById("play");

  let index = 0;
  try {
    index = FR.clampLevelIndex(sessionStorage.getItem(FR.STORAGE_KEYS.level) || 0);
  } catch {
    /* storage disabled: start on the first level */
  }

  function render() {
    label.textContent = FR.LEVELS[index].name;
    play.href = `./main.html${FR.levelQuery(index)}`;
    try {
      sessionStorage.setItem(FR.STORAGE_KEYS.level, String(index));
    } catch {
      /* ignore */
    }
  }

  function step(direction) {
    index = FR.clampLevelIndex(index + direction);
    render();
  }

  document.getElementById("precedent").addEventListener("click", () => step(-1));
  document.getElementById("suivant").addEventListener("click", () => step(1));
  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "ArrowRight") step(1);
  });

  render();
})();
