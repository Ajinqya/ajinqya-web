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
  assert.equal(marker.color, active[0]);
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
  const radius = panel.getByRole("slider", { name: "Corner radius" });
  const before = await copy.boundingBox();
  assert.ok(before.height >= 32);
  await radius.press("Home");
  assert.equal(await radius.inputValue(), "0");
  assert.deepEqual(await copy.boundingBox(), before);
  await button("Hide properties").click();
  assert.ok(!await panel.isVisible());
  await button("Properties").click();
  assert.equal(await radius.inputValue(), "0");
  await button("Reset toast").click();
  assert.equal(await radius.inputValue(), "8");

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
  const counts = {
    Button: 7, Accordion: 15, KBD: 4, Toast: 11, Input: 9, Select: 10, Slider: 5,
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

// A drag edits the same draft as the inspector, including in the isolated previews.
export async function checkResizeHandle(page) {
  await page.setViewportSize({ width: 1600, height: 900 });
  const nav = page.getByRole("navigation", { name: "Design system sections" });
  const handle = page.getByRole("separator", { name: "Section navigation width" });
  const panel = page.getByRole("complementary", { name: "Properties" });
  const width = panel.getByRole("slider", { name: "Width", exact: true });
  const drag = async (target, dx, cancel = false) => {
    const box = await target.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 4 });
    if (cancel) await page.keyboard.press("Escape");
    await page.mouse.up();
  };
  await nav.getByRole("button", { name: "Section navigation" }).click();
  await drag(handle, 3);
  assert.equal(await width.inputValue(), "303");
  assert.equal(await nav.evaluate(n => n.parentElement.offsetWidth), 303);
  await drag(handle, -80, true);
  assert.equal(await width.inputValue(), "303");
  await handle.press("ArrowRight");
  assert.equal(await width.inputValue(), "311");
  await handle.press("Shift+ArrowLeft");
  assert.equal(await width.inputValue(), "310");
  await drag(page.getByRole("separator", { name: "Preview width" }).first(), -20);
  assert.equal(await width.inputValue(), "290");
  await panel.getByRole("button", { name: "Copy decisions" }).click();
  await panel.getByText(/Decisions copied/).waitFor();
  const payload = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  assert.deepEqual(payload.changes, { sectionNavigation: { width: 290 } });
  await drag(handle, -300);
  assert.equal(await width.inputValue(), "192");
  await handle.press("End");
  assert.equal(await width.inputValue(), "360");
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
  await page.getByRole("option", { name: "text-subtle", exact: true }).click();
  await page.getByRole("group", { name: "Preview state" }).getByRole("button", { name: "Hover" }).click();
  assert.equal(await sample.getAttribute("data-preview"), "Hover");
  assert.equal(await handle.getAttribute("data-preview"), "Live");
  assert.equal(await handle.evaluate(el => el.style.getPropertyValue("--resize-hover")), "var(--text-subtle)");
  await panel.getByRole("button", { name: "Reset resize handle" }).click();
  await drag(sample, 25);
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
