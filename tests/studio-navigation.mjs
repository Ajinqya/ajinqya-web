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
      const editor = rect(content.querySelector("[data-radix-scroll-area-viewport] > div > div > :first-child"));
      return {
        width: rect(rail).width,
        available: rect(grid).width,
        indent: getComputedStyle(list.querySelector("[data-page]")).marginLeft,
        inset: rect(list.querySelector("summary")).left - rect(rail).left,
        left: rect(rail).left - rect(grid).left,
        height: rect(rail).height - rect(grid).height,
        border: getComputedStyle(rail).borderRightWidth,
        center: editor.left + editor.right - rect(content).left - rect(content).right,
        panel: rect(panel).width,
        panelHeight: rect(panel).height,
        gridHeight: rect(grid).height,
      };
    });
    assert.ok(Math.abs(bounds.width - Math.min(300, bounds.available * 0.3)) < 0.1);
    assert.equal(bounds.indent, "8px");
    assert.equal(bounds.inset, 18);
    assert.equal(bounds.left, 0);
    assert.equal(bounds.height, 0);
    assert.equal(bounds.border, "1px");
    assert.ok(Math.abs(bounds.center) < 1);
    assert.equal(bounds.panel, width >= 1200 ? 320 : 0);
    if (bounds.panel) assert.equal(bounds.panelHeight, bounds.gridHeight);
  }
  const { widths, gridWidth } = await nav.evaluate(list => {
    const rail = list.parentElement;
    const grid = rail.parentElement.parentElement;
    const original = grid.style.getPropertyValue("--studio-sidebar-width");
    try {
      const widths = [100, 260, 2000].map(width => {
        grid.style.setProperty("--studio-sidebar-width", width + "px");
        return rail.offsetWidth;
      });
      return { widths, gridWidth: grid.clientWidth };
    } finally {
      grid.style.setProperty("--studio-sidebar-width", original);
    }
  });
  assert.deepEqual(widths, [192, 260, Math.round(gridWidth * 0.3)]);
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
  assert.equal(marker.color, await selected.evaluate(node => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--border-neutral-strong)";
    node.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }));
  assert.equal(marker.height, marker.line);
  assert.ok(marker.target - marker.height >= 10);
  assert.deepEqual([marker.parent, marker.heading, marker.label], [12, 12, 12]);
  assert.equal(await nav.getByText("Typography", { exact: true })
    .evaluate(node => parseFloat(getComputedStyle(node).fontSize)), marker.label);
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
    const fields = el.querySelector("[data-radix-scroll-area-viewport]");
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
      const fields = el.querySelector("[data-radix-scroll-area-viewport]");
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
  assert.equal(await nav.locator('[data-orientation="vertical"]').count(), 0);
  assert.ok(await viewport.evaluate((el, width) =>
    el.clientWidth === width && el.clientWidth === el.parentElement.clientWidth &&
    el.scrollHeight > el.clientHeight, listWidth));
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
  assert.equal((await nav.boundingBox()).width, (await page.getByRole("button", { name: "Components / KBD" }).boundingBox()).width);
  await search.fill("toast");
  await search.press("Enter");
  await nav.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Components / Toast" }).waitFor();
  await page.setViewportSize({ width: 1440, height: 850 });
}

// Run in a fresh Studio demo. Clipboard access is granted to this isolated browser context.
export async function checkAccordion(page) {
  await page.setViewportSize({ width: 1440, height: 850 });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const button = name => panel.getByRole("button", { name, exact: true });
  const styles = level => nav.locator(`details[data-level="${level}"] > summary`).first()
    .evaluate(el => [getComputedStyle(el).paddingLeft, getComputedStyle(el).fontSize]);
  const copy = async () => {
    await button("Copy decisions").click();
    await panel.getByText(/Decisions copied/).waitFor();
    return JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  };
  await nav.getByRole("button", { name: "Accordion", exact: true }).click();
  const pageRows = page.locator('button[data-page="Accordion"]');
  assert.deepEqual(await pageRows.evaluateAll(rows => rows.map(row => getComputedStyle(row).marginLeft)),
    ["8px", "8px", "8px"]);
  const components = nav.getByText("Components", { exact: true });
  const first = nav.locator('details[data-level="category"]').first();
  const guide = () => first.evaluate(el => getComputedStyle(el, "::before").backgroundColor);
  // Keep the header under the pointer when the list becomes shorter on the first click.
  await nav.locator("[data-radix-scroll-area-viewport]").evaluate(el => { el.scrollTop = 0; });
  await components.dblclick();
  await first.waitFor();
  assert.equal(await page.evaluate(() => getSelection().toString()), "");
  assert.equal(await components.evaluate(el => getComputedStyle(el).userSelect), "none");
  assert.equal(await first.evaluate(el => getComputedStyle(el).marginLeft), "24px");
  assert.equal(await first.evaluate(el => getComputedStyle(el, "::before").left), "-12px");
  assert.equal(await components.evaluate(el => getComputedStyle(el).paddingTop), "4px");
  assert.notEqual(await guide(), "rgba(0, 0, 0, 0)");
  await components.press("Enter");
  await first.waitFor({ state: "hidden" });
  assert.ok(await components.evaluate(el => el.matches(":focus-visible")));
  await components.press("Space");
  await first.waitFor();
  const groups = panel.locator("details");
  await groups.first().getByRole("slider", { name: "Horizontal padding" }).press("ArrowRight");
  assert.deepEqual(await styles("section"), ["1px", "12px"]);
  assert.deepEqual(await styles("category"), ["0px", "12px"]);
  await groups.nth(1).locator("summary").click();
  const category = groups.nth(1);
  const chevron = () => first.locator("summary svg").evaluate(el => el.getBoundingClientRect().right);
  const before = await chevron();
  await category.getByRole("slider", { name: "Left padding" }).press("End");
  assert.equal(await chevron(), before);
  const right = category.getByRole("slider", { name: "Right padding" });
  await right.press("ArrowRight");
  assert.equal(await chevron(), before - 1);
  assert.deepEqual(await styles("category"), ["24px", "12px"]);
  await right.press("Home");
  await category.getByRole("combobox", { name: "Text size" }).click();
  await page.getByRole("option", { name: "text-xs", exact: true }).click();
  assert.deepEqual(await styles("category"), ["24px", "10px"]);
  assert.deepEqual(await styles("section"), ["1px", "12px"]);
  assert.deepEqual((await copy()).changes, { accordion: {
    section: { horizontal: 1 }, category: { left: 24, text: { size: "xs" } },
  } });
  await category.getByRole("checkbox", { name: "Show guide" }).uncheck();
  await nav.getByRole("button", { name: "Section navigation" }).click();
  assert.equal(await guide(), "rgba(0, 0, 0, 0)");
  await panel.getByRole("slider", { name: "Width", exact: true }).press("Home");
  assert.equal(await nav.evaluate(el => el.parentElement.offsetWidth), 192);
  assert.deepEqual((await copy()).changes, { sectionNavigation: { width: 192 } });
  await button("Reset section navigation").click();
  assert.equal(await guide(), "rgba(0, 0, 0, 0)");
  assert.equal(await nav.evaluate(el => el.parentElement.offsetWidth), 300);
  assert.deepEqual(await styles("category"), ["24px", "10px"]);
  await nav.getByRole("button", { name: "Accordion", exact: true }).click();
  await button("Reset accordion").click();
  assert.notEqual(await guide(), "rgba(0, 0, 0, 0)");
  assert.deepEqual(await styles("section"), ["0px", "12px"]);
  assert.deepEqual(await styles("category"), ["0px", "12px"]);
}

// Start with a fresh demo so saved size choices cannot change the available controls.
export async function checkComponentFields(page) {
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  await nav.getByRole("button", { name: "Toast", exact: true }).waitFor();
  const counts = {
    Button: 7, Accordion: 15, KBD: 4, Toast: 25, Input: 9, Select: 10, "Color Picker": 13, Slider: 5,
    Composer: 3, Sidebar: 13, "Section navigation": 3, "Navigation item": 4, "Resize handle": 3, "Scroll area": 6, Menu: 9, Tooltip: 6, Tabs: 8,
  };
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual((await nav.locator('details[data-level="category"] button').allInnerTexts()).sort(),
    Object.keys(counts).sort());
  for (const [name, count] of Object.entries(counts)) {
    await nav.getByRole("button", { name, exact: true }).click();
    const groups = panel.locator("details");
    for (const group of await groups.all()) {
      if (!await group.evaluate(el => el.open)) await group.locator("summary").click();
      const sliders = group.locator('input[type="range"]');
      if (await sliders.count()) await sliders.last().waitFor();
      const fields = await group.getByRole("slider").evaluateAll(nodes => nodes.map(node => node.ariaLabel));
      assert.equal(new Set(fields).size, fields.length, name);
    }
    assert.equal(await panel.getByRole("slider").count(), count, name);
    assert.ok(await panel.evaluate(el => {
      const fields = el.querySelector("[data-radix-scroll-area-viewport]");
      return fields.scrollWidth <= fields.clientWidth;
    }), name);
    assert.equal(await panel.getByRole("combobox", { name: "Copy scope" }).getAttribute("title"), name);
    assert.equal(await panel.getByRole("button", { name: "Copy decisions" }).count(), 1);
    if (name === "Button") assert.equal(await panel.getByLabel("Sample label").count(), 1);
  }
  await page.getByRole("group", { name: "Tab style" }).getByRole("button", { name: "Line", exact: true }).click();
  assert.equal(await panel.locator('input[type="range"]').count(), 8);
}

// Exercise both directions on a fresh Studio page, including the native instant fallback.
export async function checkAccordionMotion(page) {
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const supported = await page.evaluate(() =>
    CSS.supports("interpolate-size: allow-keywords") && CSS.supports("selector(details::details-content)"));
  for (const reducedMotion of ["reduce", "no-preference"]) {
    await page.emulateMedia({ reducedMotion });
    for (const group of [nav.locator("details").first(), nav.locator('details[data-level="category"]').first(),
      page.getByRole("complementary", { name: "Properties" }).locator("details").first()]) {
      const frames = await group.evaluate(async node => {
        const heights = [node.offsetHeight];
        const endpoints = [];
        for (const open of [false, true]) {
          node.open = open;
          const samples = [node.offsetHeight];
          const start = performance.now();
          while (performance.now() - start < 330) {
            await new Promise(requestAnimationFrame);
            samples.push(node.offsetHeight);
          }
          heights.push(samples);
          const content = getComputedStyle(node, "::details-content");
          endpoints.push([content.filter, content.opacity, getComputedStyle(node.querySelector("summary")).filter]);
        }
        return { heights, endpoints };
      });
      if (supported && reducedMotion === "no-preference")
        assert.deepEqual(frames.endpoints, [["blur(3px)", "0", "none"], ["none", "1", "none"]]);
      const [expanded, closing, opening] = frames.heights;
      const collapsed = closing.at(-1);
      assert.ok(collapsed < expanded);
      assert.equal(opening.at(-1), expanded);
      for (const samples of [closing, opening]) {
        if (reducedMotion === "reduce" || !supported) assert.equal(new Set(samples).size, 1);
        else assert.ok(samples.some(h => h > collapsed && h < expanded));
      }
    }
  }
}

export async function checkInterruptedDisclosure(page) {
  const group = page.getByRole("navigation", { name: "Design system sections" }).locator("details").first();
  const result = await group.evaluate(async el => {
    if (!CSS.supports("interpolate-size: allow-keywords") || !CSS.supports("selector(details::details-content)")) return;
    const start = el.offsetHeight;
    el.open = false;
    // Measure the rendered pseudo-element, including engines that omit
    // ::details-content from the Web Animations API.
    const frame = () => new Promise(requestAnimationFrame);
    const time = performance.now();
    while (el.offsetHeight === start && performance.now() - time < 200) await frame();
    const before = el.offsetHeight;
    el.open = true;
    const after = el.offsetHeight;
    await new Promise(resolve => setTimeout(resolve, 320));
    return { start, before, after, end: el.offsetHeight };
  });
  if (!result) return;
  assert.ok(result.before < result.start && result.before > 32);
  assert.ok(Math.abs(result.before - result.after) <= 1);
  assert.equal(result.end, result.start);
}

export async function checkScrollRegion(page) {
  await page.setViewportSize({ width: 1440, height: 640 });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const viewport = nav.locator("[data-radix-scroll-area-viewport]");
  const fades = async (top, bottom) => {
    await page.waitForFunction(([el, a, b]) =>
      el.style.getPropertyValue("--fade-top") === a && el.style.getPropertyValue("--fade-bottom") === b,
      [await viewport.elementHandle(), top + "px", bottom + "px"]);
  };
  await viewport.evaluate(el => { el.scrollTop = 0; });
  await fades(0, 32);
  await viewport.hover();
  await page.mouse.wheel(0, 100);
  await fades(32, 32);
  assert.equal(await nav.locator('[data-orientation="vertical"]').count(), 0);
  await viewport.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await fades(32, 0);
  const search = nav.getByRole("textbox");
  await search.fill("unmatched");
  await fades(0, 0);
  await search.press("Escape");
  await page.emulateMedia({ reducedMotion: "no-preference" });
}

// Start on a fresh /workbench/demo page. Dialog focus inherits the opening action.
export async function checkDialogFocus(page) {
  const search = page.getByRole("button", { name: "Search", exact: true });
  const field = page.getByRole("textbox", { name: "Search all workspaces" });
  const ring = () => field.evaluate(el => getComputedStyle(el.parentElement).outlineColor);
  await search.click();
  await field.waitFor();
  assert.ok(await field.evaluate(el => document.activeElement === el));
  assert.equal(await ring(), "rgba(0, 0, 0, 0)");
  await page.keyboard.type("editor");
  assert.equal(await ring(), "rgba(0, 0, 0, 0)");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  assert.notEqual(await ring(), "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Escape");
  await field.waitFor({ state: "hidden" });
  assert.ok(await search.evaluate(el => document.activeElement === el && getComputedStyle(el).outlineStyle !== "none"));
  await search.click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  assert.equal(await search.evaluate(el => getComputedStyle(el).outlineStyle), "none");
}

// Start on a fresh desktop Studio page. A pointer can focus a control in script
// or click one that already has keyboard focus without firing another focus event.
export async function checkPointerFocus(page) {
  const handle = page.getByRole("separator", { name: "Section navigation width" });
  const ring = target => target.evaluate(el => {
    const style = getComputedStyle(el);
    return [document.activeElement === el, style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0];
  });
  await handle.click();
  assert.deepEqual(await ring(handle), [true, false]);
  await page.keyboard.press("ArrowLeft");
  assert.deepEqual(await ring(handle), [true, true]);
  await handle.click();
  assert.deepEqual(await ring(handle), [true, false]);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  assert.deepEqual(await ring(handle), [true, true]);

  const nav = page.getByRole("navigation", { name: "Design system sections" });
  await nav.getByRole("button", { name: "Slider", exact: true }).click();
  const slider = page.getByRole("slider", { name: "light slider" });
  const halo = () => slider.evaluate(el => getComputedStyle(el).getPropertyValue("--halo"));
  await slider.click();
  assert.equal(await halo(), "");
  await page.keyboard.press("ArrowRight");
  assert.ok(await halo());
  await slider.click();
  assert.equal(await halo(), "");
  await page.getByRole("group", { name: "Slider state" }).getByRole("button", { name: "Focus" }).click();
  await slider.click();
  assert.ok(await halo(), "The deliberately selected Focus preview stays visible");
}

// A drag edits the same draft as the inspector, including in the isolated previews.
export async function checkResizeHandle(page) {
  await page.setViewportSize({ width: 1600, height: 900 });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const handle = page.getByRole("separator", { name: "Section navigation width" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const width = panel.getByRole("slider", { name: "Width", exact: true });
  const startDrag = async (target, dx) => {
    const box = await target.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 4 });
  };
  const drag = async (target, dx, cancel = false) => {
    const initial = await width.inputValue();
    const start = Number(await target.getAttribute("aria-valuenow"));
    const max = Number(await target.getAttribute("aria-valuemax"));
    await startDrag(target, dx);
    assert.equal(await target.evaluate(el => getComputedStyle(el).outlineStyle), "none");
    // The panel and separator must follow the pointer before the draft changes.
    const live = Math.max(192, Math.min(max, start + dx));
    assert.equal(await target.evaluate(el => el.parentElement.offsetWidth), live);
    assert.equal(await target.getAttribute("aria-valuenow"), String(live));
    assert.equal(await target.getAttribute("aria-valuetext"), live + "px");
    assert.equal(await width.inputValue(), initial);
    if (cancel) await page.keyboard.press("Escape");
    await page.mouse.up();
  };
  await nav.getByRole("button", { name: "Section navigation" }).click();
  await drag(handle, 3);
  assert.equal(await width.inputValue(), "303");
  assert.equal(await nav.evaluate(n => n.parentElement.offsetWidth), 303);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await drag(handle, -80, true);
  assert.equal(await width.inputValue(), "303");
  assert.equal(await nav.evaluate(n => n.parentElement.offsetWidth), 303);
  assert.equal(await handle.getAttribute("aria-valuenow"), "303");
  await handle.press("ArrowRight");
  assert.equal(await width.inputValue(), "311");
  await handle.press("Shift+ArrowLeft");
  assert.equal(await width.inputValue(), "310");
  await drag(page.getByRole("separator", { name: "Preview width" }).first(), -20);
  assert.equal(await width.inputValue(), "290");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await panel.getByRole("button", { name: "Copy decisions" }).click();
  await panel.getByText(/Decisions copied/).waitFor();
  const payload = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  assert.deepEqual(payload.changes, { sectionNavigation: { width: 290 } });
  await drag(handle, -300);
  assert.equal(await width.inputValue(), "192");
  await handle.press("End");
  assert.equal(await width.inputValue(), "360");

  // At the 30% cap, cancelling or dragging farther out must preserve the 360px setting.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForFunction(el => Number(el.ariaValueMax) < 360, await handle.elementHandle());
  await drag(handle, -40, true);
  await drag(handle, 25);
  assert.equal(await width.inputValue(), "360");
  await page.setViewportSize({ width: 1600, height: 900 });
  assert.equal(await nav.evaluate(n => n.parentElement.offsetWidth), 360);
  await panel.getByRole("button", { name: "Reset section navigation" }).click();
  await nav.getByRole("button", { name: "Resize handle" }).click();
  const sample = page.getByRole("separator", { name: "Panel width" }).first();
  for (const divider of [handle, ...await page.getByRole("separator", { name: "Panel width" }).all()]) {
    assert.equal(await divider.getAttribute("data-appearance"), "Gradient");
    for (const role of ["border-neutral-subtle", "border-accent-normal", "border-accent-strong"])
      assert.ok(await divider.evaluate((el, token) => getComputedStyle(el).getPropertyValue("--" + token).trim(), role), role);
  }
  await page.getByRole("button", { name: "Left", exact: true }).click();
  const styles = panel.getByRole("group", { name: "Handle style" });
  for (const style of ["Grip", "Dots", "Gradient", "Line"]) {
    await styles.getByRole("button", { name: style, exact: true }).click();
    assert.equal(await handle.getAttribute("data-appearance"), style);
    assert.equal(await sample.getAttribute("data-appearance"), style);
    if (style === "Gradient") {
      const layers = () => sample.evaluate(el => ["::before", "::after"].map(part => getComputedStyle(el, part).opacity));
      const settle = () => sample.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
      await settle();
      assert.deepEqual(await layers(), ["1", "0"]);
      await sample.hover();
      await settle();
      assert.deepEqual(await layers(), ["0", "1"]);
      await page.mouse.down();
      await page.mouse.move(10, 10);
      await settle();
      assert.deepEqual(await layers(), ["0", "1"]);
      await page.keyboard.press("Escape");
      await page.mouse.up();
      await settle();
      assert.deepEqual(await layers(), ["1", "0"]);
    }
  }
  await panel.locator("summary").getByText("Colors", { exact: true }).click();
  await panel.getByRole("combobox", { name: "Resize handle Hover" }).click();
  await page.getByRole("option", { name: "border-neutral-strong", exact: true }).click();
  await page.getByRole("group", { name: "Preview state" }).getByRole("button", { name: "Hover" }).click();
  assert.equal(await sample.getAttribute("data-preview"), "Hover");
  assert.equal(await handle.getAttribute("data-preview"), "Live");
  assert.equal(await handle.evaluate(el => el.style.getPropertyValue("--resize-hover")), "var(--border-neutral-strong)");
  await panel.getByRole("button", { name: "Reset resize handle" }).click();
  await startDrag(sample, 25);
  await page.mouse.up();
  assert.equal(await sample.getAttribute("aria-valuenow"), "167");
  await page.setViewportSize({ width: 390, height: 844 });
  await handle.waitFor({ state: "hidden" });
  assert.ok(await sample.isVisible());
}

export async function checkAccordionOptions(page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  await nav.getByRole("button", { name: "Accordion", exact: true }).click();
  const properties = panel.locator("details").first();
  const components = nav.getByText("Components", { exact: true });
  await properties.getByRole("button", { name: "Start", exact: true }).click();
  assert.equal(await components.getAttribute("data-placement"), "Start");
  await properties.getByRole("button", { name: "Disclosure icon" }).click();
  await properties.getByRole("button", { name: "plus", exact: true }).click();
  assert.equal(await components.locator("svg").getAttribute("data-icon"), "plus");
  await properties.getByRole("checkbox", { name: "One open at a time" }).check();
  await nav.getByText("Foundations", { exact: true }).click();
  assert.equal(await nav.locator('details[data-level="section"][open]').count(), 1);
  const search = nav.getByRole("textbox");
  await search.fill("Accordion");
  await search.press("Enter");
  await nav.getByRole("button", { name: "Accordion", exact: true }).waitFor();
  await properties.getByRole("checkbox", { name: "Open by default" }).uncheck();
  assert.equal(await nav.locator("details[data-level=section][open]").count(), 0);
  await panel.getByRole("button", { name: "Reset accordion" }).click();
  await page.getByRole("button", { name: "Nested", exact: true }).click();
  assert.equal(await page.getByText("Disclosures", { exact: true }).count(), 2);
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.getByLabel("Sample content").fill("Expandable content");
  assert.equal(await page.getByText("Expandable content", { exact: true }).count(), 2);
}

export async function checkNavigationItem(page) {
  await page.setViewportSize({ width: 1440, height: 850 });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const active = nav.getByRole("button", { name: "Navigation item", exact: true });
  await active.click();
  await panel.getByRole("slider", { name: "Indent" }).press("ArrowRight");
  await panel.getByRole("slider", { name: "Active line width" }).press("End");
  const measure = el => [getComputedStyle(el).marginLeft, getComputedStyle(el, "::before").width];
  assert.deepEqual(await active.evaluate(measure), ["9px", "4px"]);
  await nav.getByRole("textbox").fill("navigation item");
  assert.deepEqual(await active.evaluate(measure), ["9px", "4px"]);
  await panel.getByRole("button", { name: "Reset navigation item" }).click();
  assert.deepEqual(await active.evaluate(measure), ["8px", "1px"]);
  await nav.getByRole("textbox").press("Escape");
}

export async function checkScrollEditor(page) {
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  await nav.getByRole("button", { name: "Scroll area" }).click();
  await panel.getByRole("slider", { name: "Thickness", exact: true }).press("ArrowRight");
  await panel.getByRole("slider", { name: "Edge inset" }).press("Home");
  await panel.getByText("Gradient fades", { exact: true }).click();
  await panel.getByRole("slider", { name: "Top fade" }).press("Home");
  await page.setViewportSize({ width: 1440, height: 540 });
  const areas = page.locator("[data-radix-scroll-area-viewport]");
  for (const area of [nav.locator(areas), panel.locator(areas), ...await page.locator("[data-show-thumb]").locator(areas).all()]) {
    await area.evaluate(el => { el.scrollTop = 40; });
    await page.waitForFunction(el => el.scrollTop > 0 && el.style.getPropertyValue("--fade-top") === "0px",
      await area.elementHandle());
    const thumb = area.locator("..").locator(':scope > [data-orientation="vertical"] > div');
    if (await area.evaluate(el => el.parentElement.hasAttribute("data-show-thumb")))
      assert.equal((await thumb.boundingBox()).width, 3);
    else assert.equal(await thumb.count(), 0);
  }
  await panel.getByRole("button", { name: "Copy decisions" }).click();
  await panel.getByText(/Decisions copied/).waitFor();
  const payload = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  assert.deepEqual(payload.changes, { scrollArea: { thickness: 3, inset: 0, topFade: 0 } });
  await panel.getByRole("button", { name: "Reset scroll area" }).click();
}

export async function checkInputActivation(page) {
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  await nav.getByRole("button", { name: "Input", exact: true }).click();
  const input = page.getByRole("textbox", { name: "light input" });
  const dark = page.getByRole("textbox", { name: "dark input" });
  const paint = field => field.evaluate(async el => {
    const box = el.parentElement;
    const css = getComputedStyle(box);
    await Promise.all(box.getAnimations().map(a => a.finished));
    return [css.borderColor, css.outlineColor, getComputedStyle(el).outlineStyle];
  });
  const shadow = async () => {
    await paint(input);
    return input.evaluate(el => getComputedStyle(el.parentElement).boxShadow);
  };
  await page.mouse.move(0, 0);
  const rest = await paint(input);
  const idle = await shadow();
  await input.hover();
  assert.notEqual(await shadow(), idle);
  await input.click();
  const editing = await shadow();
  assert.match(editing, /0px 0px 0px 2px/);
  await page.mouse.move(0, 0);
  assert.equal(await shadow(), editing);
  await input.hover();
  await page.mouse.down();
  assert.equal(await shadow(), editing);
  await page.mouse.up();
  assert.equal(await shadow(), editing);
  await page.keyboard.type("Type");
  const active = await paint(input);
  assert.notEqual(active[0], rest[0]);
  assert.deepEqual(active.slice(1), rest.slice(1));
  await page.keyboard.press("Tab");
  assert.ok(await dark.evaluate(el => document.activeElement === el));
  assert.notEqual((await paint(dark))[1], rest[1]);
  await dark.click();
  assert.equal((await paint(dark))[1], rest[1]);
  await page.keyboard.press("Shift+Tab");
  assert.notEqual((await paint(input))[1], rest[1]);
  const number = page.getByRole("spinbutton").first();
  await number.click();
  assert.equal(await number.evaluate(el => getComputedStyle(el.parentElement).outlineStyle), "none");
  await page.getByRole("group", { name: "Input state" }).getByRole("button", { name: "Active" }).click();
  assert.deepEqual(await paint(input), active);
  const panel = page.getByRole("complementary", { name: "Properties" });
  await panel.getByText("Active shadow", { exact: true }).click();
  await panel.getByRole("slider", { name: "Spread", exact: true }).press("ArrowRight");
  await paint(input);
  assert.match(await input.evaluate(el => getComputedStyle(el.parentElement).boxShadow), /0px 0px 0px 3px/);
  await panel.getByRole("button", { name: "Copy decisions" }).click();
  await panel.getByText(/Decisions copied/).waitFor();
  const payload = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  assert.deepEqual(payload.changes, { input: { activeShadow: { spread: 3 } } });
  await panel.getByRole("button", { name: "Reset input" }).click();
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
  await page.getByRole("option", { name: "border-neutral-subtle", exact: true }).click();
  assert.equal(await picker("Border").getAttribute("title"), "border-neutral-subtle");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Properties", exact: true }).click();
  await picker("Progress color").click();
  await search.fill("overlay disabled");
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
  assert.equal(catalog.size, 79);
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
  assert.equal(await role("button", "Warning").count(), 0);
  await role("button", "Inverted").click();
  for (const [level, step] of [["subtle", "70"], ["normal", "80"], ["strong", "90"]])
    await choose("bg-inverted-" + level, "grey " + step, "grey-" + step);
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

// Start on the Toast page with the default direction and the desktop properties panel open.
export async function checkColorPickerEditor(page) {
  const role = (kind, name) => page.getByRole(kind, { name, exact: true });
  const navigate = name => role("navigation", "Design system sections").getByRole("button", { name, exact: true }).click();
  const preview = mode => role("group", mode + " preview");
  const light = preview("light");
  const dark = preview("dark");
  const checkEnd = async group => {
    const visible = await group.getByRole("listbox").evaluate(list => {
      list.scrollTop = list.scrollHeight;
      const menu = list.closest("[data-pinned], [popover]");
      const last = list.querySelectorAll('[role="option"]');
      const bottom = last[last.length - 1].getBoundingClientRect().bottom;
      list.scrollTop = 0;
      return bottom <= menu.getBoundingClientRect().bottom;
    });
    assert.ok(visible, "Last color should be reachable below the search field");
  };
  const height = async field => (await field.boundingBox()).height;
  await navigate("Color Picker");
  await light.getByRole("searchbox").waitFor();
  assert.equal(new URL(page.url()).searchParams.get("component"), "color-picker");
  for (const name of ["Background", "Border", "Text", "Icon"]) {
    await role("button", name).click();
    for (const group of [light, dark])
      assert.equal(await group.getByRole("listbox").getByRole("group").first().getAttribute("aria-label"), name);
  }
  const search = light.getByRole("searchbox");
  await search.fill("icon positive normal");
  await search.press("Enter");
  for (const group of [light, dark]) {
    assert.equal(await group.getByRole("combobox").getAttribute("title"), "icon-positive-normal");
    assert.ok(await group.getByRole("listbox").isVisible());
  }
  assert.equal(await role("button", "Reset color picker").count(), 0);
  await role("slider", "Trigger height").press("End");
  for (const group of [light, dark]) assert.equal(await height(group.getByRole("combobox")), 48);
  assert.equal(await search.inputValue(), "icon positive normal");
  await search.press("Escape");
  assert.equal(await search.inputValue(), "");
  const panel = role("complementary", "Properties");
  await panel.locator("summary").filter({ hasText: "Menu" }).click();
  await role("slider", "Menu width").press("End");
  for (const group of [light, dark]) {
    const menu = group.locator("[data-pinned]");
    assert.equal((await menu.boundingBox()).width, 420);
    await checkEnd(group);
  }
  await panel.locator("summary").filter({ hasText: "Colors" }).click();
  const ink = role("combobox", "Color Picker Text color");
  assert.equal(await height(ink), 28);
  await ink.click();
  await panel.getByRole("searchbox").fill("text positive normal");
  await panel.getByRole("searchbox").press("Enter");
  assert.equal(await ink.getAttribute("title"), "text-positive-normal");
  await navigate("KBD");
  assert.equal(await height(role("combobox", "KBD Fill color")), 48);
  await navigate("Color Picker");
  await role("button", "Reset color picker").click();
  assert.equal(await height(light.getByRole("combobox")), 28);
  await role("button", "Live").click();
  await page.setViewportSize({ width: 375, height: 812 });
  for (const group of [light, dark]) {
    const trigger = group.getByRole("combobox");
    await trigger.click();
    const box = await group.getByRole("listbox").boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 375 && box.y + box.height <= 812);
    await checkEnd(group);
    await group.getByRole("searchbox").press("Escape");
    await group.getByRole("listbox").waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
}

// Start from a local Workbench URL with access to Studio.
export async function checkBrowserTitles(page) {
  const title = async expected => {
    await page.waitForFunction(name => document.title === name, expected);
    assert.deepEqual(await page.locator("head > title").allTextContents(), [expected]);
  };
  await page.goto("/design-lab");
  await title("Typography");
  await page.goto("/workbench?section=components&component=tabs&tabStyle=line#design-system");
  await title("Tabs");
  await page.reload();
  await title("Tabs");

  const picker = page.getByRole("button", { name: "Components / Tabs" });
  if (await picker.isVisible()) await picker.click();
  const search = page.getByLabel("Search design system", { exact: true });
  await search.fill("Color Picker");
  await search.press("Enter");
  await title("Color Picker");
  assert.equal(new URL(page.url()).searchParams.get("component"), "color-picker");

  await page.evaluate(() => { location.hash = "changelog"; });
  await title("Changelog");
  await page.goBack();
  await title("Color Picker");
  await page.goForward();
  await title("Changelog");
  await page.evaluate(() => { location.hash = ""; });
  await title("Workbench");
}
