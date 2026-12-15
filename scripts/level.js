/**
 * Forest Run — DOM helpers shared by the game and the editor:
 * loading a .jmpr file, drawing the floor and the blocks, animating birds,
 * and playing sounds.
 */
(function () {
  "use strict";

  const { STORAGE_KEYS, validateLevel } = window.ForestRun;

  const ASSETS = "./assets/images";
  const MUSHROOMS = ["blue", "red", "black"];
  const BIRD_FRAMES = [1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1].map(
    (n) => `${ASSETS}/obstacle-up/bird${n}.png`
  );
  const BIRD_FRAME_MS = 65;
  const FLOOR_SEGMENTS = 12;
  const FLOOR_TILES_PER_SEGMENT = 4;

  // ---- Loading ----

  async function loadLevel(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Cannot load ${url} (HTTP ${response.status})`);
    const data = await response.json();
    const errors = validateLevel(data);
    if (errors.length) throw new Error(`Invalid level ${url}: ${errors.join("; ")}`);
    return data;
  }

  // ---- Floor ----

  /** Builds the floor tiles once instead of repeating ~300 lines of HTML. */
  function buildFloor(floor) {
    const fragment = document.createDocumentFragment();
    let zIndex = FLOOR_SEGMENTS * FLOOR_TILES_PER_SEGMENT;
    for (let s = 0; s < FLOOR_SEGMENTS; s++) {
      const segment = document.createElement("div");
      segment.className = "floor1";
      for (let t = 0; t < FLOOR_TILES_PER_SEGMENT; t++) {
        const tile = document.createElement("div");
        tile.className = "floor2";
        // Each tile overlaps the next one, so earlier tiles sit on top.
        tile.style.zIndex = zIndex--;
        for (let k = 0; k < 2; k++) {
          const img = document.createElement("img");
          img.src = `${ASSETS}/floor.png`;
          img.alt = "";
          img.decoding = "async";
          tile.appendChild(img);
        }
        segment.appendChild(tile);
      }
      fragment.appendChild(segment);
    }
    floor.replaceChildren(fragment);
  }

  // ---- Birds: one shared timer for every bird on the page ----

  const birds = new Set();
  let birdFrame = 0;
  let birdTimer = null;

  function tickBirds() {
    birdFrame = (birdFrame + 1) % BIRD_FRAMES.length;
    const src = BIRD_FRAMES[birdFrame];
    for (const bird of birds) {
      if (bird.isConnected) bird.src = src;
      else birds.delete(bird);
    }
  }

  function startBirds() {
    if (birdTimer === null) birdTimer = setInterval(tickBirds, BIRD_FRAME_MS);
  }

  function stopBirds() {
    clearInterval(birdTimer);
    birdTimer = null;
  }

  function preloadBirds() {
    new Set(BIRD_FRAMES).forEach((src) => {
      new Image().src = src;
    });
  }

  // ---- Blocks ----

  function setObstacle(block, type) {
    const top = block.querySelector(".box1");
    const bottom = block.querySelector(".box2");
    top.replaceChildren();
    bottom.replaceChildren();
    block.className = `container ${type}`;

    if (type === "B") {
      const mushroom = document.createElement("img");
      const color = MUSHROOMS[Math.floor(Math.random() * MUSHROOMS.length)];
      mushroom.src = `${ASSETS}/obstacle-down/${color}-mushroom.png`;
      mushroom.alt = "Un champignon";
      mushroom.className = "image obstacle down-obstacle";
      bottom.appendChild(mushroom);
    } else if (type === "C") {
      const bird = document.createElement("img");
      bird.src = BIRD_FRAMES[birdFrame];
      bird.alt = "Un oiseau";
      bird.className = "image obstacle up-obstacle";
      top.appendChild(bird);
      birds.add(bird);
    }
  }

  function createBlock(type) {
    const block = document.createElement("div");
    const top = document.createElement("div");
    const bottom = document.createElement("div");
    top.className = "box1";
    bottom.className = "box2";
    block.append(top, bottom);
    setObstacle(block, type);
    return block;
  }

  function renderBlocks(division, blocks) {
    const fragment = document.createDocumentFragment();
    blocks.forEach((block) => fragment.appendChild(createBlock(block.type)));
    division.replaceChildren(fragment);
  }

  // ---- Sound ----

  function isMuted() {
    try {
      return localStorage.getItem(STORAGE_KEYS.muted) === "1";
    } catch {
      return false;
    }
  }

  function setMuted(muted) {
    try {
      localStorage.setItem(STORAGE_KEYS.muted, muted ? "1" : "0");
    } catch {
      /* private mode: sound setting is just not remembered */
    }
    document.querySelectorAll("audio").forEach((audio) => {
      audio.muted = muted;
    });
  }

  function play(audio) {
    if (!audio || isMuted()) return;
    audio.currentTime = 0;
    // Browsers refuse to play before the first user gesture; that is fine.
    audio.play().catch(() => {});
  }

  /** Applies the saved sound setting to the page's <audio> tags. */
  function applySoundSetting() {
    const muted = isMuted();
    document.querySelectorAll("audio").forEach((audio) => {
      audio.muted = muted;
    });
  }

  window.ForestRunDom = Object.freeze({
    loadLevel,
    buildFloor,
    createBlock,
    setObstacle,
    renderBlocks,
    startBirds,
    stopBirds,
    preloadBirds,
    isMuted,
    setMuted,
    play,
    applySoundSetting,
  });
})();
