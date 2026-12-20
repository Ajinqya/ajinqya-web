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
  assert.ok(await panel.evaluate(el => {
    const fields = el.children[1];
    const start = fields.scrollTop;
    fields.scrollTop = start ? 0 : fields.scrollHeight;
    return fields.scrollTop !== start;
  }));
  assert.deepEqual(await copy.boundingBox(), before);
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
  await choose("When another toast arrives", "Replace");
  await button("Show 3 toasts").click();
  await items.getByText("Draft saved").waitFor();
  assert.equal(await items.count(), 1);
  await choose("When another toast arrives", "Queue");
  await page.getByText("2 waiting", { exact: true }).waitFor();
  assert.equal(await items.count(), 1);
  await items.getByRole("button").click();
  await items.getByText("Working offline").waitFor();
  await items.getByRole("button").click();
  await items.getByText("Draft saved").waitFor();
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
  assert.equal(await first.getAttribute("data-behavior"), "Compact");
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
  assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => node.dataset.tone)), ["error", "success", "neutral"]);
  assert.deepEqual(await cards.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).paddingLeft)), ["8px", "8px", "12px"]);
  const pile = first.locator("[data-compact]");
  await first.locator("[data-folded]").waitFor();
  assert.equal(await first.getByRole("button").count(), 1);
  const back = cards.first();
  await back.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  const height = (await pile.boundingBox()).height;
  await pile.hover();
  assert.equal(await first.getByRole("button").count(), 3);
  assert.ok((await pile.boundingBox()).height > height);
  // Compare the rendered card to its layout box while it comes forward.
  const scales = await back.evaluate(async el => {
    const frames = [];
    do {
      const rect = el.getBoundingClientRect();
      const css = getComputedStyle(el);
      frames.push([rect.width / parseFloat(css.width), rect.height / parseFloat(css.height)]);
      await new Promise(requestAnimationFrame);
    } while (el.getAnimations().length);
    return frames;
  });
  assert.ok(scales.some(([x]) => x > .91 && x < .99), "Expected an intermediate scale during expansion");
  for (const [x, y] of scales) assert.ok(Math.abs(x - y) < .002, "Expansion distorted a card");
  assert.equal(await back.evaluate(el => getComputedStyle(el).scale), "1");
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

// Start on the default Toast editor with no user preferences saved.
export async function checkToastCountdown(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const choose = async (label, name) => {
    await panel.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name, exact: true }).click();
  };
  const region = page.locator("[data-position][data-motion]").first();
  const toast = region.locator("[data-tone]");
  const progress = toast.locator('div[aria-hidden="true"] > div');
  // Capture the real export without touching the system clipboard.
  const copied = () => button("Copy decisions").evaluate(el => {
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const writes = [];
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async text => { writes.push(JSON.parse(text)); } },
    });
    try {
      el.click();
      return writes;
    } finally {
      if (original) Object.defineProperty(navigator, "clipboard", original);
      else delete navigator.clipboard;
    }
  });
  const changesOnly = panel.getByRole("checkbox", { name: "Changes only" });
  await changesOnly.uncheck();
  const baseline = await copied();
  assert.equal(baseline[0].scope, "Toast");
  await changesOnly.check();
  await button("Two lines").click();
  await toast.getByText("Your draft is still here.").waitFor();
  const fill = () => progress.evaluate(el => {
    const frame = el.parentElement.getBoundingClientRect();
    const paint = el.getBoundingClientRect();
    return { left: paint.left - frame.left, fraction: paint.width / frame.width };
  });
  const slider = page.getByRole("slider", { name: "Preview progress", exact: true });
  assert.equal(await slider.inputValue(), "50");
  assert.equal(await progress.evaluate(el => getComputedStyle(el).animationName), "none");
  assert.ok(Math.abs((await fill()).fraction - .5) < .01);
  for (const [key, expected] of [["Home", 0], ["End", 1], ["ArrowLeft", .99]]) {
    await slider.press(key);
    assert.ok(Math.abs((await fill()).fraction - expected) < .01);
  }
  assert.deepEqual(await copied(), []);
  await changesOnly.uncheck();
  assert.deepEqual(await copied(), baseline);
  await changesOnly.check();
  await panel.getByRole("slider", { name: "Progress opacity" }).press("ArrowLeft");
  assert.deepEqual((await copied())[0].changes, { toast: { progress: 99 } });
  assert.equal(await progress.evaluate(el => getComputedStyle(el).opacity), "0.99");
  await page.getByLabel("Custom progress color").fill("#336633");
  await button("Neutral").click();
  assert.equal(await slider.inputValue(), "99");
  assert.equal(await progress.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(51, 102, 51)");
  await button("Error").click();
  await panel.getByText("Timing", { exact: true }).click();
  await panel.getByRole("slider", { name: "Error duration" }).press("Home");
  await button("Live").click();
  await progress.waitFor();
  assert.equal(await slider.count(), 0);
  await page.waitForTimeout(330);
  await toast.hover();
  await page.waitForTimeout(80);
  const reading = await fill();
  assert.ok(Math.abs(reading.left) < .5);
  assert.ok(reading.fraction > .2 && reading.fraction < .9);
  await page.waitForTimeout(1100);
  assert.ok(Math.abs((await fill()).fraction - reading.fraction) < .01);
  await page.mouse.move(1, 1);
  await toast.waitFor({ state: "detached", timeout: 1500 });
  await choose("Error", "Persistent");
  await button("Show toast").click();
  await toast.waitFor();
  assert.equal(await progress.count(), 0);
  await page.waitForTimeout(1200);
  assert.ok(await toast.isVisible());
  await toast.getByRole("button").click();
  await toast.waitFor({ state: "detached" });
  await button("Pinned").click();
  assert.equal(await slider.count(), 0);
  assert.equal(await progress.count(), 0);
}

// Measure the first line independently of the optional detail and dismiss button.
export async function checkToastLayout(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const cards = page.locator("[data-tone]");
  const measure = () => cards.evaluateAll(nodes => nodes.map(el => {
    const rect = el.getBoundingClientRect();
    // Subpixel offsets during a glide can round a zero gap to negative zero.
    const px = n => Math.abs(n) < 0.005 ? 0 : Math.round(n * 100) / 100;
    const text = el.querySelector(":scope > span");
    const detail = text.querySelector("span");
    const icon = el.querySelector(":scope > svg")?.getBoundingClientRect();
    const close = el.querySelector("button").getBoundingClientRect();
    const line = parseFloat(getComputedStyle(text).lineHeight);
    const top = text.getBoundingClientRect().top;
    return {
      icon: icon ? px(icon.top + icon.height / 2 - rect.top) : null,
      padding: parseFloat(getComputedStyle(el).paddingLeft),
      title: px(top + line / 2 - rect.top),
      gap: detail && px(detail.getBoundingClientRect().top - top - line),
      close: px(close.top - rect.top), right: px(rect.right - close.right),
      center: px(close.top + close.height / 2 - rect.top),
      overflow: el.scrollWidth - el.clientWidth,
    };
  }));
  await cards.first().waitFor();
  await panel.getByText("Size & type", { exact: true }).click();
  for (const tone of ["Error", "Success", "Neutral"]) {
    await button(tone).click();
    await button("One line").click();
    const one = await measure();
    assert.equal(one.length, 2);
    for (const row of one) {
      assert.equal(row.padding, row.icon === null ? 12 : 8);
      if (row.icon !== null) assert.ok(Math.abs(row.icon - row.title) < 1);
      assert.ok(Math.abs(row.center - row.title) < 1);
      assert.equal(row.close, 5);
      assert.equal(row.right, 5);
      assert.equal(row.overflow, 0);
    }
    await button("Two lines").click();
    const gap = panel.getByRole("slider", { name: "Detail gap" });
    for (const [key, expected] of [["End", 20], ["Home", 0]]) {
      await gap.press(key);
      assert.deepEqual(await measure(), one.map(row => ({ ...row, gap: expected })));
    }
    const fills = await cards.evaluateAll(nodes => nodes.map(node => {
      const fill = node.querySelector("div[aria-hidden] > div");
      const token = getComputedStyle(node).getPropertyValue("--bg-neutral-subtle");
      const actual = getComputedStyle(fill).backgroundColor;
      fill.style.backgroundColor = token;
      const expected = getComputedStyle(fill).backgroundColor;
      fill.style.removeProperty("background-color");
      return { actual, expected };
    }));
    for (const { actual, expected } of fills) assert.equal(actual, expected);
  }
  const left = panel.getByRole("slider", { name: "Left padding" });
  assert.equal(await left.inputValue(), "12");
  await button("microphone").click();
  assert.equal(await left.inputValue(), "8");
  await left.press("ArrowRight");
  assert.deepEqual((await measure()).map(row => row.padding), [9, 9]);
  await button("none").click();
  assert.deepEqual((await measure()).map(row => row.padding), [12, 12]);
  await button("microphone").click();
  assert.equal(await left.inputValue(), "9");
  await left.press("ArrowLeft");
  await panel.getByLabel("Custom icon color").fill("#224466");
  assert.equal(await panel.getByRole("combobox", { name: "Toast Progress color" }).getAttribute("title"), "bg-neutral-subtle");
  await page.setViewportSize({ width: 375, height: 812 });
  await panel.waitFor({ state: "hidden" });
  await button("One line").click();
  const small = await measure();
  await button("Two lines").click();
  for (const [index, row] of (await measure()).entries()) {
    assert.equal(row.padding, 8);
    assert.equal(row.close, small[index].close);
    assert.equal(row.right, small[index].right);
    assert.equal(row.overflow, 0);
    assert.ok(Math.abs(row.center - row.title) < 1 && Math.abs(row.icon - row.title) < 1);
  }
}

export async function checkToastColors(page) {
  const picker = name => page.getByRole("combobox", { name: "Toast " + name, exact: true });
  const search = page.getByRole("searchbox", { name: "Search colors" });
  const options = page.getByRole("option");
  let catalog;
  for (const [field, prefix] of [["Icon color", "icon"], ["Text color", "text"], ["Border", "border"],
    ["Background", "bg"], ["Progress color", "bg"]]) {
    await picker(field).click();
    await search.waitFor();
    const names = await options.allTextContents();
    catalog ??= new Set(names);
    assert.equal(names.length, catalog.size);
    assert.deepEqual(new Set(names), catalog);
    assert.ok(names[0].startsWith(prefix + "-"));
    const count = names.filter(name => name.startsWith(prefix + "-")).length;
    assert.ok(names.slice(0, count).every(name => name.startsWith(prefix + "-")));
    await search.fill("nothing here");
    await page.getByText("No matching colors").waitFor();
    await search.press("Escape");
    assert.ok(await picker(field).evaluate(el => document.activeElement === el));
  }
  await picker("Border").press("ArrowDown");
  await search.fill("ICON positive");
  await search.press("ArrowDown");
  await search.press("Enter");
  assert.equal(await picker("Border").getAttribute("title"), "icon-positive-normal");
  await picker("Border").click();
  await search.waitFor();
  assert.equal(await search.inputValue(), "");
  assert.match(await options.first().textContent(), /^border-/);
  await search.fill("border subtle");
  await page.getByRole("option", { name: "border-subtle", exact: true }).click();
  assert.equal(await picker("Border").getAttribute("title"), "border-subtle");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Properties", exact: true }).click();
  await picker("Progress color").click();
  await search.fill("overlay inverted");
  const rect = await page.getByRole("listbox").boundingBox();
  assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 390 && rect.y + rect.height <= 844);
  await search.press("Escape");
  assert.ok(await picker("Progress color").isVisible());
}

// Start on Toast. Compare the semantic catalogues, then edit the underlying ramps.
export async function checkStudioColorPickers(page) {
  const role = (kind, name) => page.getByRole(kind, { name, exact: true });
  const navigate = name => role("navigation", "Design system sections").getByRole("button", { name, exact: true }).click();
  const search = role("searchbox", "Search colors");
  const field = name => role("combobox", name);
  const options = page.getByRole("option");
  const open = async name => {
    await field(name).click();
    await search.waitFor();
    assert.equal(await search.inputValue(), "");
    assert.ok(await search.evaluate(el => document.activeElement === el));
  };
  const choose = async (name, query, expected) => {
    await open(name);
    await search.fill(query);
    await role("option", expected).click();
    assert.equal(await field(name).getAttribute("title"), expected);
  };
  await open("Toast Text color");
  const catalog = new Set(await options.allTextContents());
  await search.press("Escape");

  await navigate("KBD");
  for (const [name, family, reset] of [["KBD Fill color", "bg", "Transparent"],
    ["KBD Border color", "border", "Auto"], ["KBD Text color", "text", "Auto"], ["Text colour", "text"]]) {
    if (!reset) await navigate("Typography");
    await open(name);
    const names = await options.allTextContents();
    if (reset) assert.equal(names.shift(), reset);
    assert.deepEqual(new Set(names), catalog);
    assert.equal(names.length, catalog.size);
    const recommended = names.filter(token => token.startsWith(family + "-"));
    assert.deepEqual(names.slice(0, recommended.length), recommended);
    await search.fill("ICON Positive normal");
    await search.press("Enter");
    assert.equal(await field(name).getAttribute("title"), "icon-positive-normal");
    if (reset) await choose(name, reset, reset);
  }

  await navigate("Colors");
  await choose("Positive ramp", "red", "Red");
  await choose("text-positive-normal", "red 60", "red-60");
  await choose("Positive ramp", "blue", "Blue");
  assert.equal(await field("text-positive-normal").getAttribute("title"), "blue-60");
  await role("button", "Inverted").click();
  await choose("bg-positive-inverted", "blue 80", "blue-80");
  await choose("Inverted role", "border", "Border");
  await choose("Inverted emphasis", "strong", "Strong");
  await page.getByText("Mix text, icon and border levels", { exact: true }).click();
  await choose("Preview icon", "subtle", "Subtle icon");
  await role("button", "Per hue").click();
  await choose("Base colour", "blue", "Blue");
  await page.getByText("Remove hue", { exact: true }).click();
  await open("Replacement ramp");
  assert.ok(!(await options.allTextContents()).includes("Blue"));
  await search.press("Escape");

  await navigate("KBD");
  await page.setViewportSize({ width: 375, height: 812 });
  await role("button", "Properties").click();
  await open("KBD Fill color");
  const box = await page.getByRole("listbox").boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 375 && box.y + box.height <= 812);
  await search.press("Escape");
  assert.equal(await field("KBD Fill color").getAttribute("title"), "Transparent");
}
