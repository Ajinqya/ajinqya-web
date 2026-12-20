import assert from "node:assert/strict";

// Use a fresh desktop demo context. These fixtures never read account data.
export async function checkFeatureCard(page) {
  assert.equal(new URL(page.url()).pathname, "/workbench/demo");
  const card = page.getByRole("region", { name: "New in Workbench" });
  const link = card.getByRole("link");
  const next = card.getByRole("button", { name: "Next feature" });
  const previous = card.getByRole("button", { name: "Previous feature" });
  const entries = ["A first feature", "Second / feature", "Third feature", "Older feature"]
    .map((title, i) => ({
      title, project: "Workbench", date: "2026-12-20", kind: "Added", text: "Details",
      preview: ["sheets", "avatar", "sound"][i],
    }));
  // Each instance gets its own pattern ID. Compare the drawing geometry.
  const paths = svg => [...svg.querySelectorAll("path")].map(path => path.getAttribute("d"));
  async function checkAccent(drawing) {
    const result = await drawing.evaluate(svg => {
      const style = getComputedStyle(svg);
      const purple = style.getPropertyValue("--purple-60").trim();
      const brand = style.getPropertyValue("--bg-brand-strong").trim();
      const accents = [...svg.querySelectorAll('[fill="var(--bg-brand-strong)"]')];
      return { purple, brand, count: accents.length };
    });
    assert.ok(result.purple);
    assert.equal(result.brand, result.purple);
    assert.ok(result.count > 0);
  }

  let feed = [];
  const endpoint = "**/api/changelog";
  const respond = route => route.fulfill({ json: feed });
  await page.route(endpoint, respond);
  try {
    for (const length of [0, 1, 2, 3, 4]) {
      feed = entries.slice(0, length);
      await page.reload();
      const count = Math.min(length, 3);
      if (!count) {
        await page.getByRole("link", { name: "Changelog", exact: true }).click();
        await page.getByText("No changes match these filters.", { exact: false }).first().waitFor();
        assert.equal(await card.count(), 0);
        await page.goBack();
        continue;
      }
      await card.waitFor();
      assert.equal(await link.count(), 1);
      assert.equal(await next.count(), Number(count > 1));
      assert.equal(await previous.count(), Number(count > 1));
      const check = async index => {
        assert.equal(await link.getAttribute("aria-label"), feed[index].title);
        const drawing = link.locator("svg");
        assert.equal(await drawing.count(), 1);
        assert.equal(await drawing.getAttribute("aria-hidden"), "true");
        assert.ok((await drawing.boundingBox())?.height > 0);
        await checkAccent(drawing);
      };
      await check(0);
      if (count === 1) continue;
      await previous.click();
      await check(count - 1);
      await previous.press("ArrowRight");
      for (let i = 0; i < count; i++) {
        await check(i);
        const shape = await link.locator("svg").evaluate(paths);
        await link.locator("svg").click();
        const heading = page.locator("article[data-feature] h3");
        assert.equal(await heading.innerText(), feed[i].title);
        const drawing = page.locator("article[data-feature] svg");
        await checkAccent(drawing);
        assert.deepEqual(await drawing.evaluate(paths), shape);
        assert.equal(await page.locator("article svg").count(), length);
        await page.goBack();
        await card.waitFor();
        await check(i);
        await next.click();
      }
      await check(0);
    }
  } finally {
    await page.unroute(endpoint, respond);
  }
}

// Run in a fresh demo context with a mouse. Repeat with reduced motion enabled.
export async function checkIllustrationMotion(page) {
  assert.equal(new URL(page.url()).pathname, "/workbench/demo");
  const motion = await page.evaluate(() => matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
  ).matches);
  const card = page.getByRole("region", { name: "New in Workbench" });
  async function check(art) {
    await page.mouse.move(1, 1);
    await art.scrollIntoViewIfNeeded();
    const parts = art.locator("[data-move]");
    const state = () => parts.evaluateAll(nodes => nodes.map(n => getComputedStyle(n).transform));
    const settle = () => art.evaluate(async svg => {
      // Force style resolution before collecting transitions on child parts.
      svg.getBoundingClientRect();
      await Promise.all(svg.getAnimations({ subtree: true }).map(a => a.finished));
    });
    await settle();
    const rest = await state();
    assert.ok(rest.length, await art.getAttribute("data-preview-art"));
    const bounds = await art.boundingBox();
    await art.hover();
    await settle();
    const hovered = await state();
    if (motion) assert.notDeepEqual(hovered, rest, await art.getAttribute("data-preview-art"));
    else assert.deepEqual(hovered, rest);
    assert.deepEqual(await art.boundingBox(), bounds);
    await page.mouse.move(1, 1);
    await settle();
    assert.deepEqual(await state(), rest);
  }

  await card.waitFor();
  for (let i = 0; i < 3; i++) {
    await check(card.locator("[data-preview-art]"));
    await card.getByRole("button", { name: "Next feature" }).click();
  }
  await page.getByRole("link", { name: "Changelog", exact: true }).click();
  const updates = page.getByRole("region", { name: "Updates" });
  const entries = updates.locator("article");
  await entries.first().waitFor();
  const drawings = updates.locator("[data-preview-art]");
  assert.equal(await drawings.count(), await entries.count());
  for (const drawing of await drawings.all()) await check(drawing);
  for (const width of [1280, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const misplaced = await entries.evaluateAll(nodes => nodes.filter(node => {
      const title = node.querySelector("h3")?.getBoundingClientRect();
      const drawing = node.querySelector("[data-preview-art]");
      const art = drawing.getBoundingClientRect();
      const frame = drawing.parentElement;
      const box = frame.getBoundingClientRect();
      const description = node.querySelector("p").getBoundingClientRect();
      const metadata = node.querySelector("footer").getBoundingClientRect();
      return (title && (title.bottom > description.top || title.left !== box.left)) ||
        metadata.bottom >= box.top || node.lastElementChild !== frame ||
        box.left !== description.left || box.right !== description.right ||
        Math.abs(box.height - box.width * 7 / 8) > 1 ||
        Math.abs(art.left + art.right - box.left - box.right) > 1 ||
        Math.abs(art.top + art.bottom - box.top - box.bottom) > 1 ||
        art.width > 240 || art.width > box.width ||
        parseFloat(getComputedStyle(frame).borderLeftWidth) < 1;
    }).map(node => node.textContent));
    assert.deepEqual(misplaced, [], "Centred drawings in full-width boxes at " + width);
    const measurements = await entries.evaluateAll(nodes => nodes.slice(0, -1).map((node, i) => {
      const end = Math.max(...Array.from(node.children, el => el.getBoundingClientRect().bottom));
      const next = nodes[i + 1];
      return {
        gap: next.getBoundingClientRect().top - end,
        sameDay: node.parentElement === next.parentElement,
      };
    }));
    for (const { gap, sameDay } of measurements) {
      assert.ok(gap >= 64);
      if (width === 1280 || sameDay) assert.equal(Math.round(gap), width === 1280 ? 80 : 64);
    }
  }
}
