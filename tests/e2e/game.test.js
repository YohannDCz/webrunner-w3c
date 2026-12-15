// Browser tests: npm run test:e2e (needs `npx playwright install chromium` once).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const { createServer } = require("../serve.js");

let server;
let browser;
let base;

test.before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});

test.after(async () => {
  await browser?.close();
  server?.close();
});

/** Opens a page that records JS errors and failed local requests. */
async function openPage() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.problems = [];
  page.on("pageerror", (error) => page.problems.push(`JS error: ${error.message}`));
  page.on("response", (response) => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      page.problems.push(`${response.status()} ${response.url()}`);
    }
  });
  // Fonts come from Typekit and Google; keep the tests offline-friendly.
  await page.route(/typekit|googleapis|gstatic/, (route) => route.abort());
  return page;
}

/** Plays automatically: jumps over mushrooms and ducks under birds. */
function autoPlay() {
  const player = document.getElementById("player-rpg");
  const key = (type, k) => document.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }));
  let lastX = null;
  let lastT = null;
  let speed = 300;
  let ducking = false;
  function step(now) {
    const division = document.querySelector(".division");
    const x = division.getBoundingClientRect().left;
    if (lastX !== null && now > lastT && lastX > x) speed = ((lastX - x) / (now - lastT)) * 1000;
    lastX = x;
    lastT = now;
    const p = player.getBoundingClientRect();
    const next = [...document.querySelectorAll(".obstacle")]
      .map((img) => ({ img, rect: img.getBoundingClientRect() }))
      .find(({ rect }) => rect.right > p.left);
    if (next) {
      const distance = next.rect.left - p.right;
      if (next.img.classList.contains("down-obstacle")) {
        if (distance < speed * 0.75 - 30) key("keydown", " ");
      } else if (distance < 120 && !ducking) {
        ducking = true;
        key("keydown", "ArrowDown");
      }
    }
    if (ducking && (!next || !next.img.classList.contains("up-obstacle"))) {
      ducking = false;
      key("keyup", "ArrowDown");
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

test("home screen picks a level and starts the game with it", async () => {
  const page = await openPage();
  await page.goto(`${base}/index.html`);
  assert.equal(await page.textContent("#liste-niveau"), "Découverte");
  await page.click("#suivant");
  await page.click("#suivant");
  assert.equal(await page.textContent("#liste-niveau"), "Perfectionnement");
  await page.click("#precedent");
  await page.click("#suivant");
  await page.click("#play");
  await page.waitForURL(/main\.html\?level=3$/);
  await page.waitForSelector("body.is-running");
  const duration = await page.$eval(".game", (el) => el.style.getPropertyValue("--run-duration"));
  assert.equal(duration, "50s");
  assert.equal(await page.locator(".division .container").count(), 144);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("a runner who does nothing hits an obstacle and sees the score screen", async () => {
  const page = await openPage();
  await page.goto(`${base}/main.html?level=4`);
  await page.waitForURL(/gameover\.html\?level=4$/, { timeout: 15000 });
  assert.match(await page.textContent(".final-score"), /^Score: \d+$/);
  assert.match(await page.getAttribute(".restart", "href"), /main\.html\?level=4$/);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("dodging obstacles scores points, and finishing the track wins", async () => {
  const page = await openPage();
  await page.goto(`${base}/main.html?level=1`);
  await page.waitForSelector("body.is-running");
  await page.evaluate(autoPlay);
  await page.waitForTimeout(12000);
  assert.match(page.url(), /main\.html/, "the bot should still be alive");
  const score = Number((await page.textContent(".score")).replace(/\D/g, ""));
  assert.ok(score >= 30, `expected at least 3 obstacles passed, got ${score} points`);

  // Skip to the end of the track instead of waiting a full minute.
  await page.evaluate(() => {
    document.querySelectorAll(".game .division, .game .floor").forEach((el) =>
      el.getAnimations().forEach((animation) => animation.finish())
    );
  });
  await page.waitForURL(/win\.html\?level=1$/);
  assert.equal(await page.textContent(".final-score"), `Score: ${score}`);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("pause freezes the level in place and resume carries on", async () => {
  const page = await openPage();
  await page.goto(`${base}/main.html?level=1`);
  await page.waitForSelector("body.is-running");
  await page.waitForTimeout(500);
  const position = () => page.$eval(".division", (el) => el.getBoundingClientRect().left);

  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible(".pause-menu"), true);
  const frozen = await position();
  await page.waitForTimeout(800);
  assert.equal(await position(), frozen);

  await page.click(".pause-menu .resume");
  assert.equal(await page.isVisible(".pause-menu"), false);
  await page.waitForTimeout(300);
  assert.ok((await position()) < frozen, "the track should move again");
  assert.match(page.url(), /main\.html\?level=1$/, "resume must not reload the level");

  await page.click("button.pause");
  assert.match(await page.getAttribute(".pause-menu .restart", "href"), /main\.html\?level=1$/);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("the editor adds, replaces and deletes blocks, then downloads the level", async () => {
  const page = await openPage();
  await page.goto(`${base}/editor.html`);
  const blocks = page.locator(".division .container");
  await page.waitForFunction(() => document.querySelectorAll(".division .container").length === 12);
  assert.equal(await page.textContent(".num"), "Nombre de blocks: 12 / 144");

  // Add a bird after the 3rd block.
  await blocks.nth(2).click();
  await page.hover(".menu .add");
  await page.click(".addMenu [data-type=C]");
  assert.equal(await blocks.count(), 13);
  assert.equal(await blocks.nth(3).getAttribute("class"), "container C");
  assert.equal(await blocks.nth(3).locator(".up-obstacle").count(), 1);

  // Turn it into a mushroom.
  await blocks.nth(3).click();
  await page.hover(".menu .edit");
  await page.click(".editMenu [data-type=B]");
  assert.match(await blocks.nth(3).getAttribute("class"), /^container B/);
  assert.equal(await blocks.nth(3).locator(".up-obstacle").count(), 0);
  assert.equal(await blocks.nth(3).locator(".down-obstacle").count(), 1);

  // Delete the first block.
  await blocks.nth(0).click();
  await page.click(".menu .delete");
  assert.equal(await blocks.count(), 12);
  assert.equal(await page.textContent(".num"), "Nombre de blocks: 12 / 144");

  // Download.
  page.once("dialog", (dialog) => dialog.accept("mon niveau"));
  await blocks.nth(0).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.click(".menu .download")]);
  assert.equal(download.suggestedFilename(), "mon niveau.jmpr");
  const saved = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
  assert.equal(saved.blocks.length, 12);
  assert.deepEqual(
    saved.blocks.slice(0, 3).map((b) => b.type),
    ["A", "A", "B"],
    "the deleted first block shifts the new mushroom to index 2"
  );

  // Pause keeps the edits.
  await page.keyboard.press("Escape");
  assert.equal(await page.isVisible(".pause-menu"), true);
  await page.click(".pause-menu .resume");
  assert.equal(await blocks.count(), 12);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("settings remember the sound choice and the game respects it", async () => {
  const page = await openPage();
  await page.goto(`${base}/screens/parametres.html`);
  await page.click(".sound-toggle[data-muted='1']");
  assert.equal(await page.getAttribute(".sound-toggle[data-muted='1']", "aria-pressed"), "true");
  await page.goto(`${base}/main.html?level=1`);
  await page.waitForSelector("body.is-running");
  assert.equal(await page.$eval("#music", (audio) => audio.muted), true);
  assert.deepEqual(page.problems, []);
  await page.context().close();
});

test("information and settings screens load without errors", async () => {
  const page = await openPage();
  for (const screen of ["informations", "parametres"]) {
    await page.goto(`${base}/screens/${screen}.html`);
    await page.click("text=Quit");
    await page.waitForURL(/index\.html$/);
  }
  assert.deepEqual(page.problems, []);
  await page.context().close();
});
