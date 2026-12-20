import assert from "node:assert/strict";

// Use an isolated page. Equal neutral values can hide a label leaking into an SVG.
export async function checkStudioColors(page, origin) {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 880 });
    const checkTabSizes = async () => {
      const sizes = page.getByLabel("Tab size", { exact: true }).getByRole("button");
      await sizes.first().waitFor();
      assert.deepEqual(await sizes.allTextContents(), ["sm", "md"]);
      assert.equal(await sizes.last().getAttribute("aria-pressed"), "true");
    };
    await page.goto(origin + "/workbench/demo?section=components&component=tabs&tabStyle=line#design-system");
    await checkTabSizes();
    for (const mode of ["light", "dark"]) {
      const tab = page.getByLabel(mode + " line tabs", { exact: true }).getByRole("button", { name: "Select", exact: true });
      await tab.hover();
      await page.waitForFunction(button =>
        getComputedStyle(button.firstElementChild).backgroundColor !== "rgba(0, 0, 0, 0)",
        await tab.elementHandle());
      const paint = await tab.evaluate(button => {
        const target = button.getBoundingClientRect();
        const label = button.firstElementChild.getBoundingClientRect();
        const style = getComputedStyle(button.firstElementChild);
        return {
          topInset: style.paddingTop,
          offset: style.marginTop,
          shadow: getComputedStyle(button).boxShadow,
          fill: getComputedStyle(button).backgroundColor,
          gap: target.bottom - label.bottom,
          clickable: document.elementFromPoint(target.x + target.width / 2, target.bottom - 2) === button,
        };
      });
      assert.equal(paint.shadow, "none");
      assert.equal(paint.topInset, "2px");
      assert.equal(paint.offset, "-2px");
      assert.equal(paint.fill, "rgba(0, 0, 0, 0)");
      assert.ok(paint.gap > 2 && paint.clickable, mode + " line tab at " + width);
    }
    for (const component of ["input", "button", "menu", "tabs", "composer", "toast", "select", "sidebar"]) {
      await page.goto(origin + "/workbench/demo?section=components&component=" + component + "#design-system");
      await page.getByRole("button", { name: "Properties", exact: true }).or(
        page.getByRole("navigation", { name: "Design system sections" })
      ).first().waitFor({ state: "attached" });
      if (component === "tabs") {
        await checkTabSizes();
        for (const mode of ["light", "dark"]) {
          const workspace = page.getByLabel(mode + " workspace", { exact: true });
          await workspace.waitFor();
          assert.equal(await workspace.locator("svg").count(), 0);
        }
      }
      if (component === "input") await page.getByLabel("dark input", { exact: true }).waitFor();
      if (component === "button") {
        await page.getByRole("button", {name:"Disabled", exact:true}).click();
        const overlays = await page.locator('button[data-state="Disabled"]:disabled').evaluateAll(nodes =>
          nodes.map(node => {
            const layer = getComputedStyle(node, "::after");
            return [layer.backgroundColor, layer.pointerEvents, getComputedStyle(node).opacity];
          }));
        assert.deepEqual(overlays, [
          ["rgba(255, 255, 255, 0.5)", "none", "1"],
          ["rgba(0, 0, 0, 0.5)", "none", "1"],
        ]);
      }
      await page.addStyleTag({ content: `
        * {
          --icon-neutral-subtle: rgb(3,4,5) !important;
          --icon-neutral-normal: rgb(5,6,7) !important;
          --icon-neutral-strong: rgb(7,8,9) !important;
          --icon-inverted-strong: rgb(9,10,11) !important;
          --text-neutral-normal: red !important;
          --text-neutral-subtle: blue !important;
          --text-inverted-strong: lime !important;
          --text-neutral-strong: purple !important;
        }` });
      const paints = await page.locator("svg[data-icon]:visible").evaluateAll(icons =>
        icons.map(icon => getComputedStyle(icon).color));
      const label = component + " at " + width;
      assert.ok(paints.length, label);
      assert.ok(paints.every(color => !["rgb(255, 0, 0)", "rgb(0, 0, 255)", "rgb(0, 255, 0)", "rgb(128, 0, 128)"].includes(color)), label);
      if (component === "input" || component === "menu") {
        for (const mode of ["light", "dark"]) {
          const icons = component === "input"
            ? page.getByLabel(mode + " input", { exact: true }).locator("..").locator("svg")
            : page.locator('[aria-label="' + mode + ' theme actions"] svg[data-icon]').filter({visible:true});
          const expected = component === "input" ? "rgb(3, 4, 5)" : "rgb(5, 6, 7)";
          assert.equal(await icons.first().evaluate(el => getComputedStyle(el).color), expected, mode + " " + label);
        }
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label);
    }
  }
}
