import assert from "node:assert/strict";

// Run on an isolated /workbench/demo?section=components&component=toast#design-system page.
export async function checkStudioNavigation(page) {
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const selected = nav.getByRole("button", { name: "Toast", exact: true });
  const other = nav.getByRole("button", { name: "KBD", exact: true });
  await selected.waitFor();
  const square = nav.locator("summary, button, input, span:has(> input)");
  assert.deepEqual(await square.evaluateAll(nodes => nodes
    .filter(node => getComputedStyle(node).borderRadius !== "0px")
    .map(node => node.outerHTML.slice(0, 100))), []);
  for (const width of [1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    const properties = page.getByRole("complementary", { name: "Properties" });
    await properties.waitFor({ state: width >= 1200 ? "visible" : "hidden" });
    const bounds = await nav.evaluate(list => {
      const rail = list.parentElement;
      const grid = rail.parentElement.parentElement;
      const content = rail.nextElementSibling;
      const panel = grid.querySelector("aside[aria-label='Properties']");
      const rect = node => node.getBoundingClientRect();
      const editor = rect(content.firstElementChild);
      return {
        left: rect(rail).left - rect(grid).left,
        height: rect(rail).height - rect(grid).height,
        border: getComputedStyle(rail).borderRightWidth,
        center: editor.left + editor.right - rect(content).left - rect(content).right,
        panel: rect(panel).width,
        panelHeight: rect(panel).height,
        gridHeight: rect(grid).height,
      };
    });
    assert.equal(bounds.left, 0);
    assert.equal(bounds.height, 0);
    assert.equal(bounds.border, "1px");
    assert.ok(Math.abs(bounds.center) < 1);
    assert.equal(bounds.panel, width >= 1200 ? 320 : 0);
    if (bounds.panel) assert.equal(bounds.panelHeight, bounds.gridHeight);
  }
  const paint = button => button.evaluate(node => {
    const css = getComputedStyle(node);
    return [css.color, css.borderLeftColor, css.backgroundColor, css.boxShadow];
  });
  const active = await paint(selected);
  const idle = await paint(other);
  const marker = await selected.evaluate(node => {
    const edge = getComputedStyle(node, "::before");
    const row = getComputedStyle(node);
    const heading = getComputedStyle(node.parentElement.querySelector("summary"));
    return {
      color: edge.backgroundColor, height: parseFloat(edge.height),
      line: parseFloat(row.lineHeight), target: node.offsetHeight,
      label: parseFloat(row.fontSize), heading: parseFloat(heading.fontSize),
      parent: parseFloat(getComputedStyle(node.closest("details").parentElement.querySelector("summary")).fontSize),
      gap: parseFloat(getComputedStyle(node.closest("details")).marginTop),
    };
  });
  assert.equal(marker.color, active[0]);
  assert.equal(marker.height, marker.line);
  assert.ok(marker.target - marker.height >= 10);
  assert.ok(marker.label < marker.heading && marker.heading < marker.parent);
  assert.ok(marker.gap >= 8);
  assert.equal(active[1], idle[1]);
  assert.notEqual(active[0], idle[0]);
  await other.hover();
  assert.deepEqual(await paint(other), [active[0], idle[1], "rgba(0, 0, 0, 0)", "none"]);
  await selected.hover();
  assert.deepEqual(await paint(selected), [active[0], active[1], "rgba(0, 0, 0, 0)", "none"]);
}

export async function checkStudioProperties(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const copy = button("Copy decisions");
  await page.setViewportSize({ width: 1440, height: 720 });
  await panel.waitFor();
  await panel.getByText("Size & type", { exact: true }).click();
  const radius = panel.getByRole("slider", { name: "Corner radius" });
  const before = await copy.boundingBox();
  assert.ok(before.height >= 32);
  await radius.press("End");
  assert.equal(await radius.inputValue(), "32");
  assert.deepEqual(await copy.boundingBox(), before);
  await button("Hide properties").click();
  assert.ok(!await panel.isVisible());
  await button("Properties").click();
  assert.equal(await radius.inputValue(), "32");
  await button("Reset toast").click();
  assert.equal(await radius.inputValue(), "0");

  for (const name of await nav.locator("button").allInnerTexts()) {
    await nav.getByRole("button", { name, exact: true }).click();
    assert.equal(await copy.count(), 1, name);
    assert.equal(await panel.locator("header h2").first().innerText(), "Tune properties", name);
    assert.ok(await panel.evaluate(el => {
      const fields = el.children[1];
      return fields.childElementCount > 0 && fields.scrollWidth <= fields.clientWidth;
    }), name);
  }
  await nav.getByRole("button", { name: "Toast", exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await panel.waitFor({ state: "hidden" });
  await button("Properties").click();
  await panel.getByRole("heading", { name: "Tune properties" }).waitFor();
  assert.equal(await panel.evaluate(el => el.getBoundingClientRect().bottom), 844);
  assert.equal(await panel.getByRole("combobox", { name: "Copy scope" }).getAttribute("title"), "Toast");
  assert.ok(await panel.getByRole("checkbox", { name: "Changes only" }).isChecked());
  await panel.getByText("Timing", { exact: true }).click();
  await panel.getByRole("slider", { name: "Error duration" }).press("Home");
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden" });
  assert.ok(await button("Properties").evaluate(el => document.activeElement === el));
  await button("Properties").click();
  assert.equal(await panel.getByRole("slider", { name: "Error duration" }).inputValue(), "1000");
  await button("Hide properties").click();
}

export async function checkStudioSearch(page) {
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const search = nav.getByRole("textbox", { name: "Search design system" });
  await page.setViewportSize({ width: 1440, height: 640 });
  await search.waitFor();
  const viewport = nav.locator("[data-radix-scroll-area-viewport]");
  const listWidth = await viewport.evaluate(el => el.clientWidth);
  await viewport.hover();
  const thumb = nav.locator('[data-orientation="vertical"] > div').first();
  await thumb.waitFor();
  assert.equal(await thumb.evaluate(el => getComputedStyle(el).borderRadius), "0px");
  assert.ok(await viewport.evaluate((el, width) =>
    el.clientWidth === width && el.clientWidth === el.parentElement.clientWidth &&
    el.scrollHeight > el.clientHeight, listWidth));
  assert.equal(await thumb.evaluate(el => getComputedStyle(el.parentElement).position), "absolute");
  const top = (await search.boundingBox()).y;
  await viewport.evaluate(el => { el.scrollTop = el.scrollHeight; });
  assert.equal((await search.boundingBox()).y, top);
  await nav.getByText("Feedback", { exact: true }).click();
  await search.fill("unmatched");
  await nav.getByText("No matching pages").waitFor();
  await search.press("Escape");
  assert.equal(await search.inputValue(), "");
  await search.fill("notification");
  await search.press("Enter");
  await nav.locator('button[aria-current][data-page="Toast"]').waitFor();
  await search.fill("keyboard");
  await search.press("ArrowDown");
  await page.keyboard.press("Enter");
  await nav.locator('button[aria-current][data-page="KBD"]').waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Components / KBD" }).click();
  await search.fill("toast");
  await search.press("Enter");
  await nav.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Components / Toast" }).waitFor();
  await page.setViewportSize({ width: 1440, height: 850 });
}

// Start with the default Toast editor on desktop.
export async function checkToastPreview(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const group = name => panel.getByText(name, { exact: true }).click();
  const choose = async (name, value) => {
    await panel.getByRole("combobox", { name, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  };
  const regions = page.locator("[data-position][data-motion]");
  const first = regions.first();
  const items = first.locator("[data-tone]");
  await first.waitFor();
  assert.equal(await regions.count(), 2);
  assert.equal(await first.getAttribute("data-position"), "Composer");
  assert.equal(await items.evaluate(el => getComputedStyle(el).borderRadius), "0px");
  await items.locator('svg[data-icon="flag"]').waitFor();
  await button("circle exclamation").click();
  await items.locator('svg[data-icon="circle-exclamation"]').waitFor();
  await panel.getByLabel("Custom background").fill("#334455");
  assert.equal(await items.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(51, 68, 85)");
  await choose("Toast Border", "border-negative-normal");
  await button("Success").click();
  assert.notEqual(await items.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(51, 68, 85)");
  await group("Shadow");
  await panel.getByRole("slider", { name: "Horizontal offset" }).press("Home");
  assert.match(await items.evaluate(el => getComputedStyle(el).boxShadow), /-32px/);
  await group("Placement");
  await choose("Position", "Top right");
  assert.equal(await first.getAttribute("data-position"), "Top right");
  await group("Motion");
  await choose("Animation", "None");
  assert.equal(await items.evaluate(el => getComputedStyle(el).animationName), "none");
  await group("Multiple toasts");
  await button("Show 3 toasts").click();
  await items.getByText("Couldn't upload attachment").waitFor();
  assert.equal(await items.count(), 1);
  await choose("When another toast arrives", "Queue");
  await page.getByText("2 waiting", { exact: true }).waitFor();
  assert.equal(await items.count(), 1);
  await items.getByRole("button").click();
  await items.getByText("Changes saved").waitFor();
  await items.getByRole("button").click();
  await items.getByText("Couldn't upload attachment").waitFor();
  await choose("When another toast arrives", "Stack");
  await items.nth(2).waitFor();
  await button("Add toast").click();
  await page.getByText("1 waiting", { exact: true }).waitFor();
  assert.equal(await items.count(), 3);
  await items.first().getByRole("button").click();
  assert.equal(await items.count(), 3);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await first.evaluate(el => el.scrollWidth <= el.clientWidth));
}

// Run on a fresh Toast editor. Observe the existing card, independently of its entrance.
export async function checkToastStack(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const choose = async (name, value) => {
    await panel.getByRole("combobox", { name, exact: true }).click();
    await page.getByRole("option", { name: value, exact: true }).click();
  };
  const first = page.locator("[data-position][data-motion]").first();
  const cards = first.locator("[data-tone]");
  await button("Neutral").click();
  await first.locator('[data-tone="neutral"]').waitFor();
  assert.equal(await cards.locator(":scope > svg").count(), 0);
  await button("Live").click();
  await first.getByRole("status").waitFor();
  await panel.getByText("Multiple toasts", { exact: true }).click();
  await choose("When another toast arrives", "Stack");
  await panel.getByRole("slider", { name: "Glide duration" }).press("End");
  await button("Add toast").click();
  const moving = () => cards.first().evaluate(el => el.parentElement.getAnimations().length);
  assert.equal(await moving(), 1);
  await choose("When another toast arrives", "Compact");
  await button("Show 3 toasts").click();
  await cards.nth(2).waitFor();
  const pile = first.locator("[data-compact]");
  await first.locator("[data-folded]").waitFor();
  assert.equal(await first.getByRole("button").count(), 1);
  const height = (await pile.boundingBox()).height;
  await pile.hover();
  assert.equal(await first.getByRole("button").count(), 3);
  assert.ok((await pile.boundingBox()).height > height);
  await page.mouse.move(1, 1);
  await first.locator("[data-folded]").waitFor();
  await pile.focus();
  assert.equal(await first.getByRole("button").count(), 3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await panel.getByText("Placement", { exact: true }).click();
  await choose("Position", "Top left");
  await cards.nth(2).waitFor();
  assert.equal(await moving(), 0);
  assert.equal(await cards.first().evaluate(el => getComputedStyle(el).animationName), "none");
}
