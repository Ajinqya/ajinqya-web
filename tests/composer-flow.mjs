import assert from "node:assert/strict";

// Give this check an isolated Composer playground page. Never touch real entries or the mic.
export async function checkComposer(page) {
  assert.equal(new URL(page.url()).pathname, "/workbench/demo");
  const button = (root, name) => root.getByRole("button", { name, exact: true });
  const previews = page.locator('[data-study="candidate"] [contenteditable="true"]');
  await previews.first().waitFor();
  assert.equal(await previews.count(), 2);
  for (const editor of await previews.all()) {
    const box = editor.locator("xpath=ancestor::*[@data-state][1]");
    assert.deepEqual(await box.evaluate(node => {
      const s = getComputedStyle(node);
      return [s.padding, s.borderRadius, ...Array.from(node.querySelectorAll("button"), b => b.ariaLabel)];
    }), ["8px", "0px", "Attach files or images", "Personal", "Clueso", "Dictate", "Open as page", "Send"]);
    const surface = () => box.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderColor, style.color, style.boxShadow];
    });
    const rest = await surface();
    await editor.click();
    assert.ok(await editor.evaluate(el => el.matches(":focus")));
    assert.deepEqual(await surface(), rest);
    const send = box.locator('button[aria-label="Send"]');
    const fill = () => send.evaluate(async el => {
      await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {})));
      // Disabled buttons paint an overlay over the unchanged solid fill.
      return [getComputedStyle(el).backgroundColor, getComputedStyle(el, "::after").backgroundColor];
    });
    const emptyFill = await fill();
    const track = box.getByRole("group", { name: "Save to workspace" });
    assert.ok(await send.isDisabled());
    assert.deepEqual(await track.evaluate(el => [el, ...el.children].map(
      node => getComputedStyle(node).borderRadius)), ["0px", "0px", "0px", "0px"]);
    const arrow = () => send.evaluate(el => {
      const icon = el.querySelector("svg");
      const probe = document.createElement("span");
      probe.style.color = "var(--text-inverted)";
      el.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      let opacity = 1;
      for (let node = icon; node !== el.parentElement; node = node.parentElement)
        opacity *= Number(getComputedStyle(node).opacity);
      return { full: opacity === 1, inverted: getComputedStyle(icon).color === expected };
    });
    assert.deepEqual(await arrow(), { full: true, inverted: true });
    await button(box, "Clueso").click();
    assert.equal(await button(box, "Clueso").getAttribute("aria-pressed"), "true");
    await editor.click();
    await page.keyboard.type("Selected words");
    await page.keyboard.press("Shift+Home");
    await button(box, "Bold").click();
    assert.equal(await editor.locator("strong").innerText(), "Selected words");
    await button(box, "Link").click();
    await box.getByRole("textbox", { name: "Link URL" }).fill("https://example.org");
    await page.keyboard.press("Enter");
    await editor.locator("a strong").waitFor();
    assert.ok(await send.isEnabled());
    const enabledFill = await fill();
    assert.equal(enabledFill[0], emptyFill[0]);
    assert.notEqual(enabledFill[1], emptyFill[1]);
    assert.deepEqual(await arrow(), { full: true, inverted: true });
    const mic = await button(box, "Dictate").elementHandle();
    const before = await mic.boundingBox();
    const sendBefore = await send.boundingBox();
    await mic.click();
    const voice = box.getByRole("group", { name: "Dictation preview" });
    await voice.waitFor();
    assert.equal(await mic.getAttribute("aria-label"), "Stop and transcribe");
    assert.ok(await send.isDisabled());
    assert.ok(await button(box, "Clueso").isDisabled());
    assert.deepEqual(await fill(), emptyFill);
    assert.deepEqual(await arrow(), { full: true, inverted: true });
    await voice.evaluate(el => Promise.all(el.getAnimations({ subtree: true })
      .filter(animation => animation.animationName).map(animation => animation.finished.catch(() => {}))));
    assert.deepEqual(await mic.boundingBox(), before);
    assert.deepEqual(await send.boundingBox(), sendBefore);
    const cancel = await button(voice, "Cancel dictation").boundingBox();
    const wave = await voice.locator("i").first().locator("../..").boundingBox();
    const time = await voice.locator("time").boundingBox();
    assert.ok(before.x < cancel.x && cancel.x < wave.x && wave.x < time.x && time.x < sendBefore.x);
    assert.ok(wave.width > 40 && time.x - wave.x - wave.width === 8);
    assert.equal(sendBefore.x - time.x - time.width, 8);
    await button(voice, "Stop and transcribe").click();
    assert.ok(await button(voice, "Stop and transcribe").isDisabled());
    await button(voice, "Cancel dictation").click();
    assert.equal(await mic.getAttribute("aria-label"), "Dictate");
    assert.ok(await send.isEnabled());
    assert.deepEqual(await fill(), enabledFill);
    assert.equal(await editor.locator("strong").innerText(), "Selected words");
    assert.equal(await button(box, "Clueso").getAttribute("aria-pressed"), "true");
  }

  await page.setViewportSize({ width: 320, height: 680 });
  const narrow = previews.first().locator("xpath=ancestor::*[@data-state][1]");
  await button(narrow, "Dictate").click();
  assert.ok(await narrow.evaluate(el => el.scrollWidth === el.clientWidth));
  const controls = await narrow.locator('button[aria-label="Stop and transcribe"],button[aria-label="Send"]')
    .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
  assert.equal(controls[0], controls[1]);
  await button(narrow, "Cancel dictation").click();
  await page.setViewportSize({ width: 1440, height: 920 });

  const desk = page.locator("main > aside");
  await button(desk, "Thoughts").click();
  const form = page.locator("form[data-dirty]");
  const input = form.locator("[contenteditable=true]");
  await input.click();
  await page.keyboard.type("Quick message fixture");
  await page.keyboard.press("Enter");
  await page.locator("article").getByText("Quick message fixture", { exact: true }).waitFor();
  await input.click();
  await page.keyboard.type("/bu");
  await button(form, "Bullets").waitFor();
  await page.keyboard.press("Enter");
  await page.keyboard.type("One");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Two");
  assert.deepEqual(await input.locator("li").allInnerTexts(), ["One", "Two"]);
  await page.keyboard.press("Control+Enter");
  await page.locator("article li").getByText("Two", { exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 680 });
  await input.click();
  await page.keyboard.type("https://example.org");
  assert.equal(await form.getByRole("group", { name: "Formatting commands" }).count(), 0);
  await page.keyboard.press("Shift+Home");
  await button(form, "Italic").waitFor();
  const bounds = await form.locator(":popover-open").boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320 && bounds.y >= 0 && bounds.y + bounds.height <= 680);
  await page.keyboard.press("Escape");
  assert.equal(await form.locator(":popover-open").count(), 0);
}
