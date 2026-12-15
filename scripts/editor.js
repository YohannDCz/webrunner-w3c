/**
 * Forest Run — level editor (editor.html).
 *
 * Click a block to open the menu, then add a block after it, replace it,
 * delete it, or download the level as a .jmpr file.
 * Open editor.html?level=N to start from one of the game's levels.
 */
(function () {
  "use strict";

  const FR = window.ForestRun;
  const DOM = window.ForestRunDom;

  const EDIT_FILE = "scripts/levels/leveledit.jmpr";

  const el = {
    division: document.querySelector(".division"),
    floor: document.querySelector(".floor"),
    menu: document.querySelector(".menu"),
    add: document.querySelector(".menu .add"),
    edit: document.querySelector(".menu .edit"),
    del: document.querySelector(".menu .delete"),
    download: document.querySelector(".menu .download"),
    addMenu: document.querySelector(".addMenu"),
    editMenu: document.querySelector(".editMenu"),
    count: document.querySelector(".num"),
    pauseButton: document.querySelector(".pause"),
    pauseMenu: document.querySelector(".pause-menu"),
    resume: document.querySelector(".pause-menu .resume"),
  };

  let level = null;
  let selected = null; // the .container element the menu acts on

  // ---- Helpers ----

  function indexOf(block) {
    return Array.prototype.indexOf.call(el.division.children, block);
  }

  function showCount(note) {
    const base = `Nombre de blocks: ${level.blocks.length} / ${FR.MAX_BLOCKS}`;
    el.count.textContent = note ? `${base} (${note})` : base;
  }

  function select(block) {
    if (selected) selected.classList.remove("selected");
    selected = block;
    if (selected) selected.classList.add("selected");
  }

  function openMenu(x, y) {
    el.menu.style.left = `${x}px`;
    el.menu.style.top = `${y}px`;
    el.menu.style.display = "flex";
  }

  function closeMenu() {
    el.menu.style.display = "none";
    el.addMenu.hidden = true;
    el.editMenu.hidden = true;
    select(null);
  }

  function showSubmenu(which) {
    el.addMenu.hidden = which !== "add";
    el.editMenu.hidden = which !== "edit";
  }

  // ---- Block operations ----

  function addAfter(type) {
    if (level.blocks.length >= FR.MAX_BLOCKS) {
      showCount("maximum atteint");
      return;
    }
    const index = indexOf(selected);
    level.blocks = FR.insertBlockAfter(level.blocks, index, type);
    selected.after(DOM.createBlock(type));
    showCount();
  }

  function replace(type) {
    level.blocks = FR.replaceBlock(level.blocks, indexOf(selected), type);
    DOM.setObstacle(selected, type);
    selected.classList.add("selected");
  }

  function remove() {
    if (level.blocks.length <= 1) {
      showCount("un niveau garde au moins un block");
      return;
    }
    level.blocks = FR.removeBlock(level.blocks, indexOf(selected));
    selected.remove();
    selected = null;
    showCount();
  }

  function download() {
    const name = prompt("Entrer le nom du fichier:", level.title || "niveau");
    if (name === null) return; // cancelled
    const blob = new Blob([FR.serializeLevel(level)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = FR.sanitizeFileName(name);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
  }

  // ---- Events ----

  el.add.addEventListener("mouseenter", () => showSubmenu("add"));
  el.edit.addEventListener("mouseenter", () => showSubmenu("edit"));
  el.del.addEventListener("mouseenter", () => showSubmenu(null));
  el.download.addEventListener("mouseenter", () => showSubmenu(null));
  el.menu.addEventListener("mouseleave", () => showSubmenu(null));

  document.addEventListener("click", (event) => {
    if (!level) return;
    const target = event.target;

    if (el.menu.contains(target)) {
      if (!selected) return;
      const add = target.closest(".add1");
      const edit = target.closest(".edit1");
      if (target.closest(".add")) return showSubmenu("add"); // touch screens
      if (target.closest(".edit")) return showSubmenu("edit");
      if (add) addAfter(add.dataset.type);
      else if (edit) replace(edit.dataset.type);
      else if (target.closest(".delete")) remove();
      else if (target.closest(".download")) download();
      else return;
      closeMenu();
      return;
    }

    const block = target.closest(".division .container");
    if (block) {
      select(block);
      showSubmenu(null);
      openMenu(event.clientX, event.clientY);
    } else {
      closeMenu();
    }
  });

  function setPaused(paused) {
    el.pauseMenu.hidden = !paused;
    if (paused) {
      closeMenu();
      el.resume.focus();
    }
  }

  el.pauseButton.addEventListener("click", () => setPaused(true));
  el.resume.addEventListener("click", () => setPaused(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setPaused(el.pauseMenu.hidden);
  });

  // ---- Start ----

  async function start() {
    DOM.buildFloor(el.floor);
    const params = new URLSearchParams(location.search);
    const file = params.has("level")
      ? FR.LEVELS[FR.levelIndexFromSearch(location.search)].file
      : EDIT_FILE;
    try {
      level = await DOM.loadLevel(file);
    } catch (error) {
      console.error(error);
      el.count.textContent = "Niveau introuvable";
      return;
    }
    DOM.renderBlocks(el.division, level.blocks);
    DOM.startBirds();
    showCount();
  }

  start();
})();
