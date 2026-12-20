import assert from "node:assert/strict";

// Run with an isolated Playwright page on the Sidebar demo. No account or saved draft needed.
export async function checkSidebarMotion(page) {
  const samples = page.locator("aside[aria-label$='sidebar preview']");
  const workspace = page.locator("main > aside");
  await samples.first().locator("header button").waitFor();
  await page.evaluate(() => document.fonts.ready);

  for (const group of [samples, workspace]) {
    for (const collapse of [true, false]) {
      const results = await group.evaluateAll(async sides => {
        const rows = sides.map(side => [...side.querySelectorAll("nav button, footer a, footer button")]);
        const icons = rows.map(items => items.map(row => row.querySelector("svg, b")));
        const dividers = sides.map(side => side.querySelector("header [data-divider]"));
        function measure() {
          return sides.map((side, i) => {
            const rail = side.getBoundingClientRect();
            const style = getComputedStyle(side);
            const label = side.querySelector("nav button span");
            const collections = getComputedStyle(side.querySelector("section[aria-label=Collections]"));
            const toggle = side.querySelector("header button");
            const button = toggle.getBoundingClientRect();
            const search = getComputedStyle(side.querySelector("[data-search]"));
            return {
              width: rail.width,
              collections: {
                opacity: Number(collections.opacity),
                y: new DOMMatrixReadOnly(collections.transform === "none" ? "" : collections.transform).m42,
                blur: collections.filter === "none" ? 0 : parseFloat(collections.filter.slice(5)),
              },
              left: parseFloat(style.paddingLeft),
              right: parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth),
              toggleWidth: button.width,
              toggleCentre: button.left + button.width / 2 - rail.left,
              toggleFill: getComputedStyle(toggle).backgroundColor,
              divider: dividers[i].getBoundingClientRect().height,
              searchFill: search.backgroundColor,
              searchBorder: search.border,
              avatar: side.querySelector("footer b").getBoundingClientRect().width,
              opacity: Number(getComputedStyle(label).opacity),
              rows: rows[i].map((row, j) => {
                const icon = icons[i][j];
                const box = icon.getBoundingClientRect();
                return {
                  verticalCentre: box.top + box.height / 2 - rail.top,
                  width: row.getBoundingClientRect().width,
                  centre: box.left + box.width / 2 - rail.left,
                  visible: icon.checkVisibility({ opacityProperty: true, visibilityProperty: true })
                    && box.width > 0 && box.left >= rail.left && box.right <= rail.right,
                  square: row.offsetWidth === row.offsetHeight,
                };
              }),
            };
          });
        }
        const start = measure();
        sides[0].querySelector("header button").click();
        await Promise.resolve();
        // Seek the actual CSS transitions, independent of frame rate or machine load.
        const motion = document.getAnimations().filter(a => {
          const target = a.effect.target;
          return sides.some(side => side.contains(target) || side.parentElement === target);
        });
        const duration = Math.max(0, ...motion.map(a => a.effect.getComputedTiming().endTime));
        motion.forEach(a => a.pause());
        const frames = [start];
        for (let step = 1; step <= 10; step++) {
          motion.forEach(a => { a.currentTime = duration * step / 10; });
          frames.push(measure());
        }
        motion.forEach(a => a.finish());
        return frames;
      });
      assert.ok(results[0].length > 0);
      for (const i of results[0].keys()) {
        const frames = results.map(frame => frame[i]);
        const start = frames[0], end = frames.at(-1);
        const [rail, full] = collapse ? [end, start] : [start, end];
        assert.deepEqual(rail.collections, { opacity: 0, y: 6, blur: 3 });
        assert.deepEqual(full.collections, { opacity: 1, y: 0, blur: 0 });
        assert.ok(frames.some(({ collections: c }) => c.opacity > 0 && c.opacity < 1 &&
          c.blur > 0 && c.blur < 3 && c.y > 0 && c.y < 6), "Collections snapped instead of revealing");
        assert.ok(full.divider > 0 && Math.abs(rail.divider * 2 - full.divider) < 0.01);
        assert.ok(frames.some(f => f.divider > rail.divider && f.divider < full.divider),
          "The panel divider snapped instead of morphing");
        assert.equal(rail.avatar, rail.rows.at(-1).width);
        for (const frame of frames) {
          assert.equal(frame.avatar, rail.avatar, "Avatar size changed during the reveal");
        }
        assert.match(full.searchBorder, /^1px solid /);
        assert.notEqual(full.searchFill, "rgba(0, 0, 0, 0)");
        assert.equal(rail.width, Math.max(rail.toggleWidth, rail.rows[0].width) + 16);
        assert.equal(rail.toggleCentre, rail.width / 2);
        assert.deepEqual([rail.left, rail.right], [8, 8]);
        assert.equal(full.left, 12);
        assert.ok(frames.some(f => f.width > rail.width && f.width < full.width));
        assert.ok(frames.some(f => f.opacity > 0 && f.opacity < 1));
        assert.equal(end.opacity, collapse ? 0 : 1);
        assert.equal(end.rows.length, 7);
        for (const j of end.rows.keys()) {
          const compact = (collapse ? end : start).rows[j];
          const expanded = (collapse ? start : end).rows[j];
          assert.ok(frames.some(f => f.rows[j].width > compact.width && f.rows[j].width < expanded.width),
            "A row snapped instead of revealing its contents");
        }
        for (const [index, frame] of frames.entries()) {
          const previous = frames[Math.max(index - 1, 0)];
          // The insets must travel with the edge, not snap when the state changes.
          const expanded = (frame.width - rail.width) / (full.width - rail.width);
          for (const inset of ["left", "right"]) {
            const expected = rail[inset] + expanded * (full[inset] - rail[inset]);
            assert.ok(Math.abs(frame[inset] - expected) < 0.02, "Sidebar padding out of sync");
          }
          assert.equal(frame.toggleFill, "rgba(0, 0, 0, 0)");
          assert.equal(frame.searchFill, full.searchFill);
          assert.equal(frame.searchBorder, full.searchBorder);
          assert.ok(collapse ? frame.divider <= previous.divider : frame.divider >= previous.divider);
          assert.ok(collapse ? frame.width <= previous.width : frame.width >= previous.width);
          for (const [j, row] of frame.rows.entries()) {
            assert.ok(row.visible, "An icon disappeared or was replaced");
            assert.ok(Math.abs(row.verticalCentre - start.rows[j].verticalCentre) < 0.02);
            if (frame.width === rail.width) {
              assert.ok(row.square);
              assert.equal(row.centre, rail.width / 2);
            }
          }
        }
      }
    }
  }
}

// Run on the default demo with a fine pointer. Do not invoke any account action.
export async function checkAccountRow(page) {
  const menu = page.getByRole("menu", { name: "Account" });
  for (const side of await page.locator("aside[aria-label$='sidebar preview'], main > aside").all()) {
    const row = side.getByRole("button", { name: "Account", exact: true });
    await row.scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    const measure = () => row.evaluate(button => {
      const [avatar, label, settings] = button.children;
      const paint = node => {
        const style = getComputedStyle(node);
        return [style.backgroundColor, style.color, style.boxShadow];
      };
      return {
        boxes: [button, avatar, label, settings].map(el => el.getBoundingClientRect().toJSON()),
        row: paint(button), name: paint(label), avatar: paint(avatar), settings: paint(settings),
      };
    });
    const rest = await measure();
    const [target, tile, , action] = rest.boxes;
    assert.equal(tile.width, target.height);
    assert.equal(tile.height, target.height);
    assert.equal(action.width, action.height);
    assert.ok(action.right <= target.right);
    for (const part of rest.boxes.slice(1)) {
      await page.mouse.move(part.x + part.width / 2, part.y + part.height / 2);
      for (let i = 0; i < 5; i++) {
        await page.evaluate(() => new Promise(requestAnimationFrame));
        const hover = await measure();
        assert.deepEqual(hover.boxes, rest.boxes);
        assert.deepEqual(hover.row, rest.row);
        assert.deepEqual(hover.avatar, rest.avatar);
        assert.deepEqual(hover.name, rest.name);
        assert.notEqual(hover.settings[2], rest.settings[2]);
      }
      await page.mouse.click(part.x + part.width / 2, part.y + part.height / 2);
      await menu.waitFor();
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
    }
    await page.mouse.move(1, 1);
    await row.focus();
    await page.keyboard.press("Enter");
    await menu.waitFor();
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    assert.ok(await row.evaluate(button => button.matches(":focus-visible")
      && getComputedStyle(button).outlineStyle !== "none"));
  }
}

// Use the default demo with New in Workbench available.
export async function checkSidebarHeight(page) {
  const side = page.locator("main > aside");
  const viewport = side.locator("[data-radix-scroll-area-viewport]").first();
  const toggle = side.getByRole("button", { name: "Toggle sidebar" });
  async function check(overflow) {
    // Collapsing can cancel a running transition and start a replacement.
    await page.waitForFunction(() => !document.querySelector("main > aside")
      .getAnimations({ subtree: true }).some(animation => animation.playState === "running"));
    const bounds = await side.evaluate(el => {
      const pane = el.querySelector("[data-radix-scroll-area-viewport]");
      const account = el.querySelector('[aria-label="Account"]');
      const box = el.getBoundingClientRect();
      return {
        fullHeight: box.top === 0 && box.bottom === innerHeight,
        pinned: innerHeight - account.getBoundingClientRect().bottom === parseFloat(getComputedStyle(el).paddingBottom),
        outsideMask: !pane.contains(account) && el.querySelector("footer").parentElement === el,
        overflow: pane.scrollHeight > pane.clientHeight,
      };
    });
    assert.deepEqual(bounds, { fullHeight: true, pinned: true, outsideMask: true, overflow });
  }

  await page.setViewportSize({ width: 1440, height: 1024 });
  await side.getByRole("region", { name: "New in Workbench" }).waitFor();
  await check(false);
  await side.getByRole("link", { name: "Changelog", exact: true }).click();
  await page.getByRole("region", { name: "Updates" }).waitFor();
  await check(false);
  await side.getByRole("button", { name: "Home" }).click();
  await page.setViewportSize({ width: 1024, height: 460 });
  await check(true);
  await viewport.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await check(true);
  await toggle.click();
  await check(false);
  await toggle.click();
  await check(true);
}
