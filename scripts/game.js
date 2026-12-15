/**
 * Forest Run — the running game (main.html).
 *
 * One requestAnimationFrame loop drives the runner sprite, the jump, the
 * score and the collisions. The track itself scrolls with a CSS transform
 * animation, which pausing freezes in place, so a pause no longer restarts
 * the level.
 */
(function () {
  "use strict";

  const FR = window.ForestRun;
  const DOM = window.ForestRunDom;

  const RUN_FRAME_MS = 150;
  const JUMP_MS = 1500;
  const RUNNER_FRAMES = [1, 2, 3, 4, 5, 6].map(
    (n) => `./assets/images/runner/runner_cours${n}.png`
  );
  const JUMP_KEYS = new Set([" ", "ArrowUp", "z", "Z", "w", "W"]);
  const CROUCH_KEYS = new Set(["ArrowDown", "s", "S"]);

  const levelIndex = FR.levelIndexFromSearch(location.search);
  const query = FR.levelQuery(levelIndex);

  const el = {
    body: document.body,
    game: document.querySelector(".game"),
    division: document.querySelector(".division"),
    floor: document.querySelector(".floor"),
    player: document.getElementById("player-rpg"),
    runner: document.getElementById("runner"),
    jumper: document.querySelector(".jumper"),
    jump1: document.querySelector(".jump1"),
    jump2: document.querySelector(".jump2"),
    croucher: document.querySelector(".croucher"),
    score: document.querySelector(".score"),
    pauseButton: document.querySelector(".pause"),
    pauseMenu: document.querySelector(".pause-menu"),
    resume: document.querySelector(".pause-menu .resume"),
    restart: document.querySelector(".pause-menu .restart"),
    music: document.getElementById("music"),
    sfx: {
      jump: document.getElementById("sfx-jump"),
      crouch: document.getElementById("sfx-crouch"),
      pause: document.getElementById("sfx-pause"),
    },
  };

  const state = {
    level: null,
    obstacles: [], // { img, container, kind } in track order
    nextObstacle: 0, // index of the first obstacle not yet behind the player
    passed: 0,
    score: 0,
    running: false,
    paused: false,
    over: false,
    time: 0, // game time in ms, frozen while paused
    lastFrame: 0,
    jumpStart: null,
    crouching: false,
  };

  // ---- Sprites ----

  const runnerImg = document.createElement("img");
  runnerImg.src = RUNNER_FRAMES[0];
  runnerImg.alt = "Le coureur";
  el.runner.replaceChildren(runnerImg);
  RUNNER_FRAMES.forEach((src) => {
    new Image().src = src;
  });

  function show(node, visible) {
    node.style.display = visible ? "block" : "none";
  }

  function showPose(pose) {
    show(el.runner, pose === "run");
    show(el.jumper, pose === "jump1" || pose === "jump2");
    show(el.jump1, pose === "jump1");
    show(el.jump2, pose === "jump2");
    show(el.croucher, pose === "crouch");
  }

  // ---- Actions ----

  function jump() {
    if (!state.running || state.paused) return;
    if (state.jumpStart !== null || state.crouching) return;
    state.jumpStart = state.time;
    el.player.classList.add("jump");
    showPose("jump1");
    DOM.play(el.sfx.jump);
  }

  function crouch() {
    if (!state.running || state.paused) return;
    if (state.jumpStart !== null || state.crouching) return;
    state.crouching = true;
    el.player.classList.add("crouch");
    showPose("crouch");
    DOM.play(el.sfx.crouch);
  }

  function standUp() {
    if (!state.crouching) return;
    state.crouching = false;
    el.player.classList.remove("crouch");
    showPose("run");
  }

  function updateJump() {
    if (state.jumpStart === null) return;
    const elapsed = state.time - state.jumpStart;
    if (elapsed >= JUMP_MS) {
      state.jumpStart = null;
      el.player.classList.remove("jump");
      showPose("run");
    } else if (elapsed >= JUMP_MS / 2) {
      showPose("jump2");
    }
  }

  // ---- Score and collisions ----

  function collectObstacles() {
    state.obstacles = Array.from(el.division.children).flatMap((container) => {
      const img = container.querySelector(".obstacle");
      if (!img) return [];
      const kind = img.classList.contains("up-obstacle") ? "up" : "down";
      return [{ img, container, kind }];
    });
  }

  function updateScoreAndCollisions() {
    const player = el.player.getBoundingClientRect();

    // Obstacles are in track order, so only the next ones can be passed or hit.
    while (state.nextObstacle < state.obstacles.length) {
      const { container } = state.obstacles[state.nextObstacle];
      if (container.getBoundingClientRect().right >= player.left) break;
      state.nextObstacle++;
      state.passed++;
    }
    const score = FR.scoreFor(state.passed, state.level.difficulty);
    if (score !== state.score) {
      state.score = score;
      el.score.textContent = `Score: ${score}`;
    }

    for (let i = Math.max(0, state.nextObstacle - 1); i < state.obstacles.length; i++) {
      const { img, kind } = state.obstacles[i];
      const rect = img.getBoundingClientRect();
      if (rect.left > player.right) break;
      if (FR.collides(player, rect, kind)) {
        endGame("gameover");
        return;
      }
    }
  }

  // ---- Loop ----

  function frame(now) {
    if (!state.running || state.over) return;
    if (!state.paused) {
      // rAF timestamps can be slightly older than the start time: never go back.
      state.time += Math.min(Math.max(now - state.lastFrame, 0), 100);
      runnerImg.src = RUNNER_FRAMES[Math.floor(state.time / RUN_FRAME_MS) % RUNNER_FRAMES.length];
      updateJump();
      updateScoreAndCollisions();
    }
    state.lastFrame = now;
    if (!state.over) requestAnimationFrame(frame);
  }

  function endGame(result) {
    if (state.over) return;
    state.over = true;
    state.running = false;
    DOM.stopBirds();
    try {
      sessionStorage.setItem(FR.STORAGE_KEYS.score, String(state.score));
      sessionStorage.setItem(FR.STORAGE_KEYS.level, String(levelIndex));
    } catch {
      /* storage disabled: the end screen just shows no score */
    }
    location.href = `./screens/${result}.html${query}`;
  }

  // ---- Pause ----

  function setPaused(paused) {
    if (!state.running || state.over || state.paused === paused) return;
    state.paused = paused;
    el.body.classList.toggle("is-paused", paused);
    el.pauseMenu.hidden = !paused;
    if (paused) {
      DOM.stopBirds();
      el.music.pause();
      DOM.play(el.sfx.pause);
      el.resume.focus();
    } else {
      DOM.startBirds();
      if (!DOM.isMuted()) el.music.play().catch(() => {});
    }
  }

  // ---- Input ----

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setPaused(!state.paused);
      return;
    }
    if (state.paused) return;
    if (JUMP_KEYS.has(event.key)) {
      event.preventDefault();
      jump();
    } else if (CROUCH_KEYS.has(event.key)) {
      event.preventDefault();
      crouch();
    }
    if (el.music.paused && !DOM.isMuted() && state.running) {
      el.music.play().catch(() => {});
    }
  });

  document.addEventListener("keyup", (event) => {
    if (CROUCH_KEYS.has(event.key)) standUp();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPaused(true);
  });

  el.pauseButton.addEventListener("click", () => setPaused(true));
  el.resume.addEventListener("click", () => setPaused(false));
  el.restart.href = `./main.html${query}`;

  el.floor.addEventListener("animationend", (event) => {
    if (event.target === el.floor) endGame("win");
  });

  // ---- Start ----

  async function start() {
    DOM.applySoundSetting();
    DOM.buildFloor(el.floor);
    DOM.preloadBirds();
    try {
      state.level = await DOM.loadLevel(FR.LEVELS[levelIndex].file);
    } catch (error) {
      console.error(error);
      el.score.textContent = "Niveau introuvable";
      return;
    }
    DOM.renderBlocks(el.division, state.level.blocks);
    collectObstacles();
    document.title = `Forest Run - ${state.level.title || FR.LEVELS[levelIndex].name}`;
    el.game.style.setProperty("--run-duration", `${FR.speedForDifficulty(state.level.difficulty)}s`);
    el.body.classList.add("is-running");
    showPose("run");
    DOM.startBirds();
    state.running = true;
    state.lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  start();
})();
