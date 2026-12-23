import assert from "node:assert/strict";

// Run against a fresh /workbench/demo page. All edits stay in demo memory.
export async function checkNoteOutline(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  const title = page.getByRole("textbox", { name: "Draft name" });
  const outline = page.getByRole("navigation", { name: "Table of contents" });
  const full = "A long title with important information about the document which continues past sixty characters";
  const intro = "Long enough for the next section to be outside the viewport. ".repeat(45);
  const key = value => page.keyboard.press(value);
  const type = text => page.keyboard.insertText(text);
  await note.click();
  await type(full);
  await key("Enter");
  assert.equal(await outline.count(), 0);
  await type(intro);
  for (let i = 0; i < 2; i++) {
    await key("Enter");
    await key("ControlOrMeta+Alt+2");
    await type("Repeat");
    await key("Enter");
    await type("Section " + i + " " + intro);
  }
  await outline.waitFor();
  const short = await title.inputValue();
  assert.ok(short.endsWith("…") && short.length <= 60 && full.startsWith(short.slice(0, -1) + " "));
  assert.ok(await title.evaluate(el => el.scrollWidth <= el.clientWidth));
  await title.hover();
  const tooltip = page.getByRole("tooltip");
  await tooltip.waitFor();
  assert.equal(await tooltip.textContent(), full);
  await title.click();
  assert.equal(await title.inputValue(), full);
  await key("Escape");
  await tooltip.waitFor({ state: "hidden" });

  const view = page.locator('section[aria-label="Draft"] > div > [data-radix-scroll-area-viewport]').first();
  const headings = note.locator("h2");
  const atHeading = async index => page.waitForFunction(([node, root]) =>
    Math.abs(node.getBoundingClientRect().top - root.getBoundingClientRect().top - 32) < 2,
    [await headings.nth(index).elementHandle(), await view.elementHandle()]);
  const ticks = outline.locator("button[data-level]");
  const card = outline.locator("button:has(strong)");
  assert.equal(await ticks.count(), 3);
  assert.equal(await outline.getByRole("separator").count(), 0);
  const geometry = () => view.evaluate(el => {
    const { left, width } = el.querySelector("article").getBoundingClientRect();
    return [left, width, el.scrollTop];
  });
  await view.evaluate(el => { el.scrollTop = el.scrollHeight; });
  const before = await geometry();
  const scales = () => ticks.evaluateAll(rows =>
    rows.map(row => new DOMMatrix(getComputedStyle(row, "::before").transform).a));
  const rest = await scales();
  assert.equal(new Set(rest).size, 1, "current section and heading depth do not change resting widths");
  await ticks.first().hover();
  await card.waitFor();
  assert.equal(await card.locator("strong").innerText(), full);
  const moved = await card.evaluateHandle(el => {
    const state = { glided: false, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches };
    el.addEventListener("transitionrun", event => {
      if (event.propertyName === "transform") state.glided = true;
    });
    return state;
  });
  for (const i of [1, 2, 1]) {
    await ticks.nth(i).hover();
    await page.waitForFunction(el => new DOMMatrix(getComputedStyle(el, "::before").transform).a === 1,
      await ticks.nth(i).elementHandle());
    assert.equal(await card.count(), 1);
    assert.equal(await card.locator("strong").innerText(), "Repeat");
    assert.ok((await card.locator("strong + span").textContent()).startsWith("Section " + (i - 1)));
    const widths = await scales();
    assert.ok(widths[i - 1] > rest[0] && widths[i - 1] < widths[i]);
    if (i === 2) assert.ok(widths[0] > rest[0] && widths[0] < widths[1]);
    const preview = await card.boundingBox();
    const tick = await ticks.nth(i).boundingBox();
    assert.ok(Math.abs(preview.y + preview.height / 2 - tick.y - tick.height / 2) < 1);
    assert.equal(await outline.locator("[data-preview]").count(), 1);
    assert.deepEqual(await geometry(), before);
  }
  const motion = await moved.jsonValue();
  assert.equal(motion.glided, !motion.reduced);
  await card.click();
  await atHeading(0);
  await page.waitForFunction(el => el.getAttribute("aria-current") === "location",
    await ticks.nth(1).elementHandle());
  await card.waitFor({ state: "hidden" });
  await ticks.nth(1).focus();
  await key("ArrowDown");
  await card.waitFor();
  assert.ok((await card.locator("strong + span").textContent()).startsWith("Section 1"));
  await key("Escape");
  await card.waitFor({ state: "hidden" });
  await key("Enter");
  await atHeading(1);
  await ticks.first().hover();
  await card.waitFor();
  await page.mouse.move(0, 0);
  await card.waitFor({ state: "hidden" });
  await headings.last().click();
  await key("End");
  await type(" updated");
  await ticks.last().hover();
  await card.locator("strong").filter({ hasText: /updated/ }).waitFor();
  await ticks.first().click();
  await page.waitForFunction(([node, root]) =>
    Math.abs(node.getBoundingClientRect().top - root.getBoundingClientRect().top - 32) < 2,
    [await note.locator("h1").elementHandle(), await view.elementHandle()]);
  assert.equal(await view.evaluate(el => el.scrollWidth === el.clientWidth), true);
}

// Use a short viewport so arrow-key navigation scrolls the tick rail under the pointer.
export async function checkLongNoteOutline(page) {
  const errors = [];
  const record = error => errors.push(error.message);
  page.on("pageerror", record);
  try {
    await page.setViewportSize({ width: 1190, height: 510 });
    await page.getByRole("button", { name: "Open as page", exact: true }).click();
    await page.getByRole("textbox", { name: "Note", exact: true }).click();
    for (let i = 1; i <= 52; i++) {
      if (i > 1) await page.keyboard.press("ControlOrMeta+Alt+2");
      await page.keyboard.insertText("Section " + i);
      await page.keyboard.press("Enter");
      await page.keyboard.insertText("Example text for this section. ".repeat(8));
      await page.keyboard.press("Enter");
    }
    const outline = page.getByRole("navigation", { name: "Table of contents" });
    const ticks = outline.locator("button[data-level]");
    await ticks.first().hover();
    await ticks.first().focus();
    await page.keyboard.press("End");
    await page.waitForFunction(el => document.activeElement === el &&
      el.parentElement.scrollTop > 0, await ticks.last().elementHandle());
    assert.equal(await outline.locator("strong").innerText(), "Section 52");
    await page.keyboard.press("Home");
    await outline.locator("strong").filter({ hasText: /^Section 1$/ }).waitFor();
    await page.keyboard.press("Enter");
    await outline.locator('[aria-current="location"][aria-label="Section 1"]').waitFor();
    assert.deepEqual(errors, []);
  } finally {
    page.off("pageerror", record);
  }
}

async function openThoughtList(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await button("Open as page").waitFor();
  if (page.viewportSize().width <= 760) {
    await button("Home, navigation").click();
    await page.getByRole("menuitem", { name: "Thoughts", exact: true }).click();
  } else await button("Thoughts").click();
  await button("List").click();
}

// Use a fresh Home demo at desktop and phone widths. Demo entries stay in memory.
export async function checkToday(page) {
  assert.equal(new URL(page.url()).pathname, "/workbench/demo");
  const button = name => page.getByRole("button", { name, exact: true });
  const input = name => page.getByRole("textbox", { name, exact: true });
  const image = page.getByRole("button", { name: /^Open in Taste/ }).locator("img");
  await image.waitFor({ state: "visible" });
  assert.ok(await image.evaluate(el => el.naturalWidth > 0 &&
    el.clientWidth === el.closest("[data-expanded]").clientWidth &&
    Math.abs(el.clientHeight - el.clientWidth * el.naturalHeight / el.naturalWidth) <= 1));
  await button("Search").click();
  const search = input("Search thoughts");
  const ask = button("Ask OpenAI");
  await ask.waitFor({ state: "visible" });
  assert.ok(await ask.isDisabled());
  await search.fill("guitar");
  await ask.waitFor({ state: "visible" });
  const field = await search.boundingBox();
  const action = await ask.boundingBox();
  assert.ok(field.x + field.width < action.x);
  assert.ok(Math.abs(field.y + field.height / 2 - action.y - action.height / 2) < 1);
  await search.fill("give feedback");
  assert.ok(await ask.isVisible() && await ask.isDisabled());
  await button("Give feedback").waitFor({ state: "visible" });
  await search.press("Escape");

  await input("Message").fill("Workshop planning.\n- Find a space\n1. Invite guests\n- [x] Choose the date");
  await button("Send").click();
  await button("View").click();
  const note = input("Note");
  await note.waitFor({ state: "visible" });
  const controls = page.getByRole("group", { name: "Note actions" }).getByRole("button");
  const sizes = await controls.evaluateAll(rows => rows.map(el => [
    el.innerText, el.offsetWidth, el.offsetHeight, el.querySelector("svg").getBoundingClientRect().width,
  ]));
  assert.equal(sizes.length, 6);
  assert.equal(sizes[0][0], "");
  for (const size of sizes) assert.deepEqual(size, sizes[0]);
  const original = await note.innerText();
  await button("Create to-do").click();
  assert.equal(await input("To-do 1").inputValue(), "Find a space");
  assert.equal(await input("To-do 2").inputValue(), "Invite guests");
  assert.equal(await input("To-do 3").count(), 0);
  await input("To-do 1").fill("Book the venue");
  await button("Remove to-do 2").click();
  await button("Add row").click();
  await input("To-do 2").fill("Ask about catering");
  await button("Add to Today").click();
  assert.equal(await note.innerText(), original);
  await button("Create to-do").click();
  assert.equal(await input("To-do 1").inputValue(), "Invite guests");
  assert.equal(await input("To-do 2").count(), 0);
  await button("Close").click();
  await note.click();
  await note.press("ControlOrMeta+a");
  await button("Create to-do from selection").click();
  assert.match(await input("To-do").inputValue(), /^Workshop planning/);
  await button("Close").click();
  await button("Back to Home").click();
  await button("Book the venue").waitFor({ state: "visible" });
  assert.equal(await button("Ask about catering").count(), 1);
  assert.equal(await button("Invite guests").count(), 0);
}

export async function checkEntryReader(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const input = page.locator("[contenteditable=true]").first();
  const heading = "Reader spacing example";
  const typography = node => node.evaluate(root => {
    const style = getComputedStyle(root);
    return [
      [style.fontFamily, style.fontWeight, style.fontSize, style.lineHeight],
      ...["h2", "p + p", "li + li"].map(selector => {
        const block = getComputedStyle(root.querySelector(selector));
        return [block.fontFamily, block.fontWeight, block.marginBlockStart, block.fontSize, block.lineHeight];
      }),
    ];
  });

  await openThoughtList(page);
  await input.click();
  await page.keyboard.insertText(heading);
  await page.keyboard.press("ControlOrMeta+Alt+2");
  for (const line of ["First paragraph", "Second paragraph"]) {
    await page.keyboard.press("Enter");
    await page.keyboard.insertText(line);
  }
  await page.keyboard.press("Enter");
  await page.keyboard.type("- ");
  for (let index = 0; index < 32; index++) {
    if (index) await page.keyboard.press("Enter");
    await page.keyboard.insertText("List item " + index);
  }
  // The page preserves quick-add spacing and use the note type scale.
  const original = await typography(input);
  // Phone quick-add has a larger input font. The reader uses its normal
  // base font, with the same paragraph and heading sizes as on desktop.
  if (page.viewportSize().width <= 760) {
    assert.deepEqual(original[0].slice(2), ["16px", "23.2px"]);
    original[0].splice(2, 2, "12px", "18px");
  }
  original[1].splice(3, 2, "24px", "33.6px");
  for (const block of original.slice(2)) block.splice(3, 2, "16px", "24px");
  await button("Send").click();
  const row = page.getByRole("button", { name: new RegExp(heading) }).first();
  await row.waitFor();
  await input.fill("An unfinished quick add");
  await row.click();

  async function checkView(selector) {
    const reader = page.locator(selector);
    assert.equal(await page.locator("dialog[open]").count(), 0);
    const text = reader.locator("article [contenteditable=true]");
    await text.locator("li").last().waitFor();
    assert.deepEqual(await typography(text), original);
    assert.ok(await reader.evaluate(root => {
      const sheet = root.querySelector("article");
      const box = sheet.getBoundingClientRect();
      const outer = sheet.parentElement.getBoundingClientRect();
      const gaps = [box.top - outer.top, outer.bottom - box.bottom,
        box.left - outer.left, outer.right - box.right];
      return [root, sheet].every(el => getComputedStyle(el).borderRadius === "0px") &&
        gaps[0] > 0 && gaps[2] > 0 && Math.abs(gaps[1]) < 1 &&
        Math.abs(gaps[2] - gaps[3]) < 1 && box.width <= 800;
    }));
    const action = button("Back to Thoughts");
    assert.equal(await action.getAttribute("data-variant"), "outline");
    assert.equal(await button("Edit").count(), 0);
    const before = await action.boundingBox();
    const footer = reader.getByRole("group", { name: "Note actions" });
    const pinned = await footer.boundingBox();
    const viewport = reader.locator("[data-radix-scroll-area-viewport]").first();
    assert.ok(await viewport.evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop > 0 && el.scrollWidth === el.clientWidth &&
        el.getBoundingClientRect().bottom <= el.closest("dialog, section").getBoundingClientRect().bottom + 1;
    }));
    assert.deepEqual(await action.boundingBox(), before);
    {
      assert.deepEqual(await footer.boundingBox(), pinned);
      const pane = await reader.boundingBox();
      assert.ok(pinned.width < pane.width && pinned.width > pinned.height);
      assert.ok(Math.abs(pinned.x + pinned.width / 2 - pane.x - pane.width / 2) < 1);
      assert.ok(pane.y + pane.height - pinned.y - pinned.height < 48);
      const scrollBox = await viewport.boundingBox();
      assert.ok(scrollBox.y + scrollBox.height <= pinned.y, "actions stay below the scrolling text");
      assert.equal(await footer.getByRole("button", { name: "Attach files or images" }).count(), 0);
      assert.equal(await footer.getByRole("button", { name: "Delete", exact: true }).count(), 1);
    }
  }

  await page.waitForURL(/#entry\//);
  await checkView('section[aria-label="Entry"]');
  const field = page.getByRole("textbox", { name: "Note", exact: true });
  assert.ok(!await field.evaluate(el => el.matches(":focus")));
  await field.locator("li").last().click();
  assert.ok(await field.evaluate(el => el.matches(":focus")));
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await page.getByRole("heading", { name: "Thoughts" }).or(button("Thoughts, navigation")).first().waitFor();
  assert.equal(await input.innerText(), "An unfinished quick add");
  await row.click();
  await page.getByRole("textbox", { name:"Note", exact:true }).waitFor();
  const note = page.locator('section[aria-label="Entry"] article [contenteditable=true]');
  await note.locator("h2").waitFor();
  assert.equal(await note.locator("li").count(), 32);
  assert.deepEqual(await typography(note), original);
  await note.locator("h2").click();
  await note.locator("h2").evaluate(el => {
    window.getSelection().collapse(el.firstChild, el.textContent.length);
  });
  await page.keyboard.insertText(" revised");
  const status = page.locator('section[aria-label="Entry"] header [role=status]');
  await status.filter({ hasText: /^Saved$/ }).waitFor();
  assert.ok(await note.evaluate(el => el.matches(":focus")));
  assert.equal(await button("Save").count(), 0);
  const saved = note.locator("h2");
  assert.equal(await saved.innerText(), heading + " revised");
  await note.fill("");
  await button("Restore last version").click();
  await saved.waitFor();
  assert.equal(await saved.innerText(), heading + " revised");
  await note.fill("Leaving before the autosave delay");
  await page.goBack();
  await page.getByText("Leaving before the autosave delay", { exact: true }).first().waitFor();
  await input.waitFor();
  assert.equal(await input.innerText(), "An unfinished quick add");
}

// Run on an isolated demo page. Expanding moves a capture without sending it.
export async function checkComposerPage(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const quick = page.getByRole("textbox", { name: "Message", exact: true });
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await openThoughtList(page);
  const count = page.getByRole("heading", { name: /Recently updated/ }).locator("small");
  const before = await count.innerText();
  await button("Open as page").click();
  await note.waitFor();
  assert.equal(await button("Restore last version").count(), 0);
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await quick.waitFor();
  assert.equal(await count.innerText(), before);
  await button("Open as page").click();
  await note.waitFor();
  await page.locator("article").click({ position: { x: 6, y: 30 } });
  await page.keyboard.insertText("From a blank page");
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await page.getByText("From a blank page", { exact: true }).first().waitFor();
  await quick.click();
  await page.keyboard.insertText("Longer thought");
  await page.keyboard.press("ControlOrMeta+Alt+2");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Continue");
  await page.locator('form input[type=file]').setInputFiles({
    name: "reference.txt", mimeType: "text/plain", buffer: Buffer.from("sample"),
  });
  await button("Open as page").click();
  await note.locator("h2").waitFor();
  await page.waitForFunction(() => document.activeElement?.ariaLabel === "Note");
  await page.keyboard.insertText(" here");
  await page.locator("article a[download='reference.txt']").waitFor();
  await page.getByText("Saved", { exact: true }).waitFor();
  assert.equal(await note.locator("p").first().innerText(), "Continue here");
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await quick.waitFor();
  assert.equal((await quick.innerText()).trim(), "");
  assert.equal(await page.locator("form a[download]").count(), 0);
  const rows = page.getByRole("button", { name: /^Longer thought/ });
  assert.equal(await rows.count(), 1);
  await rows.first().click();
  const preview = page.getByRole("region", { name: "Draft" });
  await preview.locator("h2").waitFor();
  assert.equal(await preview.locator("article p").first().innerText(), "Continue here");
  await preview.locator("a[download='reference.txt']").waitFor();
}

// Use a separate, fresh browser context with local storage enabled and no cloud.
export async function checkNoteAutosave(page) {
  await page.getByText(/Home · Local preview/).waitFor();
  const button = name => page.getByRole("button", { name, exact: true });
  const id = "autosave-case";
  const key = "workbench:entry:" + id;
  const stored = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  assert.equal(await stored(), null);
  await page.evaluate(({ id, key }) => {
    localStorage.setItem(key, JSON.stringify({
      id, kind: "note", updated: new Date().toISOString(), revision: 1,
      meta: { draft: true, work: false }, body: "Original draft",
    }));
  }, { id, key });
  await page.reload();
  await openThoughtList(page);
  await page.getByText("Original draft", { exact: true }).first().click();
  await page.getByRole("textbox", { name:"Note", exact:true }).waitFor();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await note.waitFor();

  // Hold the real storage lock until the first autosave has queued behind it.
  await page.evaluate(k => new Promise(ready => {
    navigator.locks.request(k, () => new Promise(release => {
      window.releaseSave = release;
      ready();
    }));
  }), key);
  await note.fill("First change");
  await page.evaluate(async k => {
    const deadline = performance.now() + 5000;
    while (!(await navigator.locks.query()).pending.some(lock => lock.name === k)) {
      if (performance.now() > deadline) throw Error("No pending autosave");
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }, key);
  await note.fill("Newest change");
  await page.evaluate(() => window.releaseSave());
  await page.getByText("Saved", { exact: true }).waitFor();
  const saved = await stored();
  assert.equal(saved.revision, 3);
  assert.equal(saved.body, "Newest change");
  assert.equal(saved.meta.draft, true);
  await page.reload();
  await note.getByText("Newest change", { exact: true }).waitFor();
  await note.waitFor();
  assert.equal(await button("Edit").count(), 0);

  // Another tab updates the note. Never replace that revision on retry.
  await page.evaluate(k => {
    const old = JSON.parse(localStorage.getItem(k));
    localStorage.setItem(k, JSON.stringify({
      ...old, body: "Another revision", revision: old.revision + 1,
    }));
  }, key);
  await note.getByText("Newest change", { exact: true }).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText("Keep this text");
  assert.equal(await note.innerText(), "Keep this text");
  await button("Retry").waitFor();
  await button("Retry").click();
  await page.getByText("Not saved", { exact: true }).waitFor();
  assert.equal((await stored()).body, "Another revision");
  assert.equal(await note.innerText(), "Keep this text");
}

// Start in a fresh demo with a blank composer.
export async function checkSlashMenu(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  const menu = page.getByRole("group", { name: "Formatting commands" });
  const active = menu.locator("[data-highlighted]");
  await note.click();
  await page.keyboard.type("/");
  await menu.waitFor();
  assert.equal(await active.innerText(), "Heading 1");
  assert.ok(await menu.evaluate(async el => {
    await Promise.all(el.getAnimations().map(animation => animation.finished));
    const box = el.getBoundingClientRect();
    const rows = Array.from(el.querySelectorAll("button"));
    const first = rows[0].getBoundingClientRect();
    return first.left - box.left === 4 && first.top - box.top === 4 &&
      rows.every(row => row.offsetHeight === 28 && row.querySelector("svg")) &&
      box.left >= 8 && box.right <= innerWidth - 8 && box.bottom <= innerHeight - 8;
  }));
  await page.keyboard.press("ArrowUp");
  assert.equal(await active.innerText(), "Paragraph");
  await page.keyboard.press("ArrowDown");
  assert.equal(await active.innerText(), "Heading 1");
  await page.keyboard.type("nu");
  assert.equal(await menu.getByRole("button").count(), 1);
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("One");
  assert.equal(await note.locator("ol li").innerText(), "One");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("/qu");
  await button("Quote").click();
  await page.keyboard.insertText("A quote");
  assert.equal(await note.locator("blockquote").innerText(), "A quote");
  assert.ok(await note.evaluate(el => el.matches(":focus")));
  await page.keyboard.type(" /");
  await menu.waitFor();
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  assert.ok(await note.evaluate(el => el.matches(":focus")));
}

// Exercise real file insertion, image controls and reopening from Thoughts.
export async function checkDocumentWriting(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  const command = async name => {
    await page.keyboard.type("/" + name);
    await page.keyboard.press("Enter");
  };
  await openThoughtList(page);
  await button("Open as page").click();
  await note.click();
  for (const [format, text] of [["h1", "Heading one"], ["h2", "Heading two"], ["divider", "A paragraph"]]) {
    await command(format);
    await page.keyboard.insertText(text);
    await page.keyboard.press("Enter");
  }
  assert.equal(await page.getByLabel("Save to workspace").count(), 0);
  const chooser = page.waitForEvent("filechooser");
  await command("media");
  await (await chooser).setFiles({
    name: "sample.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="440" height="120"><rect width="440" height="120"/></svg>'),
  });
  await note.locator("figure").waitFor();
  await note.locator("figure").hover();
  await button("Add caption").click();
  await page.getByRole("textbox", { name: "Media caption" }).fill("Test caption");
  await page.keyboard.press("Enter");
  await page.getByRole("slider", { name: "Resize image from right" }).press("Home");
  const image = note.locator("img");
  const saved = page.getByText("Saved", { exact: true });
  for (const [align, fraction] of [["left", 0], ["center", .5], ["right", 1]]) {
    await image.hover();
    await button("Align image " + align).click();
    const frame = await note.locator("figure").boundingBox();
    const box = await image.boundingBox();
    assert.ok(Math.abs(box.x - frame.x - fraction * (frame.width - box.width)) < 1);
  }
  await saved.waitFor();
  for (const delayed of [false, true]) {
    await image.hover();
    await button("Remove attachment").click();
    await image.waitFor({ state: "detached" });
    if (delayed) await saved.waitFor();
    await page.keyboard.press("ControlOrMeta+z");
    await image.waitFor();
    await saved.waitFor();
    assert.equal(await note.locator("figcaption").innerText(), "Test caption");
    assert.equal(await button("Align image right").getAttribute("aria-pressed"), "true");
  }
  await image.hover();
  await button("Move block").click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await image.nth(1).hover();
  await button("Align image left").last().click();
  assert.deepEqual(await image.evaluateAll(nodes => nodes.map(el => el.parentElement.dataset.align)),
    ["right", "left"]);
  await image.nth(1).hover();
  await button("Remove attachment").last().click();
  await saved.waitFor();
  assert.equal(await image.count(), 1);
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await page.getByText("Heading one", { exact: true }).first().click();
  const dialog = page.locator("section[aria-label=Draft], section[aria-label=Entry]");
  await dialog.locator("figcaption").waitFor();
  assert.match(await dialog.innerText(), /Heading one/);
  assert.equal(await dialog.locator("figcaption").innerText(), "Test caption");
  assert.equal(await dialog.locator("h1 + h2 + hr + p").innerText(), "A paragraph");
  assert.ok(await dialog.locator("figure").evaluate(el =>
    Math.abs(el.querySelector("img").offsetWidth / el.offsetWidth - 0.2) < 0.01));
}

export async function checkWriterTypography(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  async function write() {
    await button("Open as page").click();
    await note.click();
    await page.keyboard.insertText("Title");
    await page.keyboard.press("Enter");
    await page.keyboard.insertText("Body");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+Alt+2");
    await page.keyboard.insertText("Section");
  }
  const read = () => note.evaluate(el => ["h1", "h2", "p"].map(tag => {
    const style = getComputedStyle(el.querySelector(tag));
    return [parseFloat(style.fontSize), parseFloat(style.lineHeight)];
  }));
  const defaults = [[32, 36.8], [24, 33.6], [16, 24]];
  const tuned = [[36, 45], [28, 42], [20, 35]];
  const url = page.url();
  await write();
  assert.deepEqual(await read(), defaults);
  await button("Writing layout").click();
  for (const [label, size, height] of [["H1", 36, 125], ["H2", 28, 150], ["Paragraph", 20, 175]]) {
    for (const [property, value] of [["font size", size], ["line height", height]]) {
      const name = label + " " + property;
      const field = page.getByRole("spinbutton", { name: name + " value", exact: true });
      await field.fill(String(value));
      await field.press("Enter");
      assert.equal(await page.getByRole("slider", { name, exact: true }).inputValue(), String(value));
    }
  }
  assert.deepEqual(await read(), tuned);
  await page.getByText("Saved", { exact: true }).waitFor();
  await page.goto(url);
  await page.reload();
  await write();
  assert.deepEqual(await read(), tuned);
  await button("Writing layout").click();
  await button("Reset layout").click();
  assert.deepEqual(await read(), defaults);
}

export async function checkWritingLayout(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await note.click();
  await page.keyboard.insertText("Title example");
  for (const text of ["First", "Second"]) {
    await page.keyboard.press("Enter");
    await page.keyboard.insertText(text);
  }
  assert.equal(await note.locator("h1").innerText(), "Title example");
  assert.equal((await note.boundingBox()).width, 640);
  const grip = button("Move block");
  await page.mouse.move(1, 1);
  assert.equal(await grip.evaluate(el => getComputedStyle(el).opacity), "0");
  await note.locator("p").last().hover();
  await page.waitForFunction(el => getComputedStyle(el).opacity === "1", await grip.elementHandle());
  await grip.press("ArrowUp");
  assert.deepEqual(await note.locator("p").allInnerTexts(), ["Second", "First"]);
  const box = await grip.boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10);
  const other = note.locator("p").last();
  const initialTop = (await other.boundingBox()).y;
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + 90, { steps: 8 });
  await page.waitForFunction(([element, top]) => element.getBoundingClientRect().top < top,
    [await other.elementHandle(), initialTop]);
  const moving = await note.locator("p").first().boundingBox();
  const handle = await grip.boundingBox();
  assert.ok(Math.abs(handle.y - moving.y) < 1 && moving.x - handle.x - handle.width === 8);
  assert.deepEqual(await note.locator("p").allInnerTexts(), ["Second", "First"]);
  await page.mouse.up();
  assert.deepEqual(await note.locator("p").allInnerTexts(), ["First", "Second"]);
  await note.locator("p").last().click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("/bu");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("One");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Two");
  await note.locator("li").last().hover();
  await grip.press("ArrowUp");
  assert.deepEqual(await note.locator("li").allInnerTexts(), ["Two", "One"]);
  await button("Writing layout").click();
  await page.getByRole("slider", { name: "Text width", exact: true }).press("Home");
  await page.waitForFunction(el => el.getBoundingClientRect().width === 360, await note.elementHandle());
  await page.getByRole("slider", { name: "Grip size", exact: true }).press("End");
  await button("icon-accent-normal").click();
  assert.equal(await button("icon-accent-normal").getAttribute("aria-pressed"), "true");
  await page.getByLabel("Grip color", { exact: true }).fill("#d315a2");
  assert.equal((await grip.locator("svg").boundingBox()).height, 24);
  await page.waitForFunction(el => getComputedStyle(el).color === "rgb(211, 21, 162)", await grip.elementHandle());
  const sheet = page.locator("section article").filter({ has: note });
  const original = await sheet.boundingBox();
  const limit = page.getByRole("slider", { name: "Page max width", exact: true });
  await limit.press("Home");
  await page.waitForFunction(el => el.getBoundingClientRect().width === 480, await sheet.elementHandle());
  const narrow = await sheet.boundingBox();
  assert.equal(narrow.width, 480);
  assert.equal(narrow.x + narrow.width / 2, original.x + original.width / 2);
  assert.equal((await note.boundingBox()).width, 480 - 2 * 64 - 2);
  await button("Reset layout").click();
  await page.waitForFunction(([el, width]) => el.getBoundingClientRect().width === width, [await sheet.elementHandle(), original.width]);
  assert.equal((await note.boundingBox()).width, 640);
}

export async function checkPageTools(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  const actions = page.getByRole("group", { name: "Note actions" });
  const view = page.locator('section[aria-label="Draft"] > div > [data-radix-scroll-area-viewport]').first();
  await note.waitFor();
  assert.deepEqual(await actions.getByRole("button").evaluateAll(rows => rows.map(el => el.ariaLabel)),
    ["Dictate", "Delete", "Send"]);
  const name = page.getByRole("textbox", {name:"Draft name", exact:true});
  await name.fill("A private draft label");
  await name.press("Enter");
  const saved = page.getByText("Saved", {exact:true});
  await saved.waitFor();
  assert.ok(await button("Send").isDisabled());
  await note.click();
  await page.keyboard.insertText("Draft body");
  assert.equal(await name.inputValue(), "A private draft label");
  await name.fill("");
  await name.press("Enter");
  assert.equal(await name.inputValue(), "Draft body");
  await note.locator("h1").click();
  await note.locator("h1").evaluate(el => window.getSelection().collapse(el, el.childNodes.length));
  await page.keyboard.insertText(" updated");
  assert.equal(await name.inputValue(), "Draft body updated");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Inserted");
  await page.keyboard.press("Enter");
  await page.keyboard.type("- ");
  await page.keyboard.insertText("First");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Last");
  const grip = button("Move block");
  const list = note.locator("ul");
  for (const source of ["Inserted", "Last"]) {
    await note.getByText(source, {exact:true}).hover();
    await grip.hover();
    const box = await grip.boundingBox();
    const target = await note.getByText("First", {exact:true}).boundingBox();
    assert.equal(Math.round((await list.boundingBox()).x - box.x - box.width), 8);
    await page.mouse.down();
    await page.mouse.move(target.x + 35, target.y + target.height, {steps:10});
    await page.locator("[data-drop-guide][data-list]").waitFor();
    await page.mouse.up();
    assert.deepEqual(await list.locator("li").allTextContents(), source === "Inserted"
      ? ["First", "Inserted", "Last"] : ["First", "Last", "Inserted"]);
  }
  await saved.waitFor();
  const initial = await actions.boundingBox();
  await list.locator("li").last().click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("A".repeat(3800));
  await page.waitForFunction(el => el.scrollTop > 0, await view.elementHandle());
  await page.waitForTimeout(280);
  await view.evaluate(el => {
    window.positions = new Set();
    el.addEventListener("scroll", () => window.positions.add(el.scrollTop));
  });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Keep writing");
  await page.waitForTimeout(300);
  assert.ok(await view.evaluate(el => el.clientWidth === el.scrollWidth && el.scrollLeft === 0));
  assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches ||
    window.positions.size > 1));
  assert.deepEqual(await actions.boundingBox(), initial);
  await saved.waitFor();
  await page.getByRole("button", {name: /^Back to /}).first().click();
}

export async function checkImageRow(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await openThoughtList(page);
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await note.click();
  assert.equal(await button("Send").innerText(), "");
  assert.equal(await button("Send").locator("svg").count(), 1);
  assert.ok(await note.evaluate(el => {
    const style = getComputedStyle(el);
    const probe = document.createElement("span");
    probe.style.color = style.getPropertyValue("--icon-brand-normal");
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return !!probe.style.color && style.caretColor === color;
  }));
  await page.keyboard.insertText("Image row example");
  await page.keyboard.press("Enter");
  const choose = page.waitForEvent("filechooser");
  await page.keyboard.type("/media");
  await page.keyboard.press("Enter");
  await (await choose).setFiles([1, 2].map(n => ({
    name: "sample" + n + ".svg", mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="180"><rect width="400" height="180"/></svg>'),
  })));
  const figures = note.locator("figure");
  await figures.nth(1).waitFor();
  await figures.first().hover();
  await page.waitForFunction(() => {
    const grip = document.querySelector('[aria-label="Move block"]').getBoundingClientRect();
    const box = document.querySelector("figure").getBoundingClientRect();
    return Math.abs(grip.y - box.y) < 1 && box.x - grip.right === 8;
  });
  const drag = async (source, dest, across, down, vertical) => {
    const start = await figures.nth(source).boundingBox();
    const target = await figures.nth(dest).boundingBox();
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width * across, target.y + target.height * down, { steps: 8 });
    await page.waitForFunction(side => {
      const guide = document.querySelector("[data-drop-guide]");
      return !guide.hidden && guide.hasAttribute("data-side") === side &&
        getComputedStyle(guide, "::after").backgroundImage.includes("linear-gradient") &&
        getComputedStyle(guide, "::after").maskImage.includes("linear-gradient");
    }, vertical);
    const moving = await figures.nth(source).boundingBox();
    // GPU translation may introduce a subpixel rounding error.
    assert.ok(Math.abs(moving.width - start.width) < .01);
    assert.ok(Math.abs(moving.height - start.height) < .01);
    assert.equal(await figures.nth(source).evaluate(el =>
      getComputedStyle(el.closest(".node-workbenchMedia")).backgroundColor), "rgba(0, 0, 0, 0)");
    await page.mouse.up();
  };
  await drag(1, 0, .92, .5, true);
  await button("Stack images").first().waitFor();
  await page.getByText("Saved", { exact: true }).waitFor();
  const [left, right] = await figures.evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().toJSON()));
  assert.equal(left.top, right.top);
  assert.ok(left.right < right.left);
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await page.getByText("Image row example", { exact: true }).first().click();
  await page.locator("article figure").nth(1).waitFor();
  await page.getByRole("textbox", { name:"Note", exact:true }).waitFor();
  await figures.first().hover();
  await drag(1, 0, .5, 1.15, false);
  await button("Place beside previous image").waitFor();
  assert.ok((await figures.first().boundingBox()).y < (await figures.last().boundingBox()).y);
  await figures.last().hover();
  await page.getByRole("slider", { name: "Resize image from right" }).last().press("Home");
  await page.waitForFunction(figure => {
    const image = figure.querySelector("img");
    return image?.naturalWidth && Math.abs(image.offsetWidth / figure.offsetWidth - 0.2) < 0.01;
  }, await figures.last().elementHandle());
  const area = await figures.last().boundingBox();
  await page.mouse.click(area.x + area.width - 20, area.y + area.height / 2);
  await page.keyboard.insertText("Beside the picture");
  await page.getByRole("separator", { name: "Resize column 1" }).waitFor();
  const beside = await note.getByText("Beside the picture", { exact: true }).boundingBox();
  const image = await note.locator("img").last().boundingBox();
  assert.ok(beside.x >= image.x + image.width && beside.y < image.y + image.height);
  const field = await note.boundingBox();
  await page.mouse.click(field.x + 60, field.y + field.height - 8);
  await page.keyboard.insertText("Below the picture");
  assert.equal(await note.locator(":scope > p").last().innerText(), "Below the picture");
  await page.getByText("Saved", { exact: true }).waitFor();
}

// Start from a fresh desktop Thoughts list. The note stays in demo memory.
export async function checkColumns(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await openThoughtList(page);
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await note.click();
  assert.ok(await note.evaluate(el => {
    const sheet = el.closest("article").getBoundingClientRect();
    const view = el.closest("[data-radix-scroll-area-viewport]");
    const bounds = view.getBoundingClientRect();
    return Math.abs(sheet.bottom - bounds.bottom) < 1 && sheet.top - bounds.top === 64 &&
      view.scrollHeight === view.clientHeight;
  }));
  const title = "Resizing columns";
  await page.keyboard.insertText(title);
  for (const text of ["First idea", "Second idea", "Third idea"]) {
    await page.keyboard.press("Enter");
    await page.keyboard.insertText(text);
  }
  const block = text => note.getByText(text, { exact: true });
  const grip = button("Move block");
  const beside = async (source, target) => {
    await source.hover();
    await page.waitForFunction(([handle, el]) =>
      Math.abs(handle.getBoundingClientRect().top - el.getBoundingClientRect().top) < 1,
      [await grip.elementHandle(), await source.elementHandle()]);
    const from = await grip.boundingBox();
    const dest = await target.boundingBox();
    await page.mouse.move(from.x + 10, from.y + 8);
    await page.mouse.down();
    await page.mouse.move(dest.x + dest.width - 8, dest.y + dest.height / 2, { steps: 8 });
    await page.locator("[data-drop-guide][data-side]").waitFor();
    await page.mouse.up();
  };
  await beside(block("Second idea"), block("First idea"));
  const divider = page.getByRole("separator", { name: "Resize column 1" });
  await divider.waitFor();
  await divider.hover();
  const handle = await divider.boundingBox();
  const x = handle.x + handle.width / 2;
  await page.mouse.move(x, handle.y + 8);
  await page.mouse.down();
  await page.mouse.move(x + 60, handle.y + 8, { steps: 5 });
  await page.mouse.up();
  const width = (await block("First idea").boundingBox()).width;
  assert.equal(width - (await block("Second idea").boundingBox()).width, 120);
  await page.getByText("Saved", { exact: true }).waitFor();
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await page.getByRole("heading", { name: "Thoughts", exact: true }).waitFor();
  await page.getByText(title, { exact: true }).first().click();
  await page.getByRole("textbox", { name:"Note", exact:true }).waitFor();
  await divider.waitFor();
  assert.equal((await block("First idea").boundingBox()).width, width);
  await divider.press("ArrowLeft");
  assert.ok((await block("First idea").boundingBox()).width < width);
  await block("First idea").click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("More detail");
  assert.equal(await note.locator("[data-columns] p").count(), 3);
  await beside(block("Third idea"), block("Second idea"));
  await page.getByRole("separator", { name: "Resize column 2" }).waitFor();
  assert.equal(await note.locator("[data-columns] p").count(), 4);
  await page.setViewportSize({ width: 375, height: 740 });
  await divider.waitFor({ state: "hidden" });
  assert.ok(await note.evaluate(el => el.scrollWidth === el.clientWidth));
  assert.ok((await block("First idea").boundingBox()).y < (await block("Second idea").boundingBox()).y);
  await page.setViewportSize({ width: 1280, height: 850 });
  await divider.waitFor();
}

export async function checkBlockActions(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const item = name => page.getByRole("menuitem", { name, exact: true });
  const grip = button("Move block");
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  const line = note.getByText("Middle", { exact: true }).first();
  const open = async () => {
    await line.hover();
    await grip.click({ button: "right" });
  };
  const turn = async (format, selector) => {
    await open();
    await item("Turn into").click();
    await item(format).click();
    await note.locator(selector).filter({ hasText: "Middle" }).first().waitFor();
  };
  await button("Open as page").click();
  await note.click();
  await page.keyboard.insertText("Block menu example");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.insertText("Middle");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Last");
  for (const [format, selector] of [
    ["Heading 1", "h1 strong"], ["Heading 2", "h2 strong"], ["Quote", "blockquote strong"],
    ["Bullets", "ul li strong"], ["Numbered list", "ol li strong"], ["Paragraph", "p strong"],
    ["Code block", "pre code"], ["Paragraph", "p"],
  ]) await turn(format, selector);
  assert.equal(await note.locator("h1").innerText(), "Block menu example");
  await turn("Numbered list", "ol li");
  await page.waitForFunction(el => el === document.activeElement, await note.elementHandle());
  await line.evaluate(el => window.getSelection().selectAllChildren(el));
  await page.keyboard.insertText("Before");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Middle");
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("After");
  assert.deepEqual(await note.locator("li").allTextContents(), ["Before", "Middle", "After"]);
  await open();
  await item("Duplicate").click();
  assert.deepEqual(await note.locator("li").allTextContents(), ["Before", "Middle", "Middle", "After"]);
  await page.keyboard.press("ControlOrMeta+z");
  assert.deepEqual(await note.locator("li").allTextContents(), ["Before", "Middle", "After"]);
  await turn("Heading 2", "h2");
  assert.deepEqual(await note.locator("li").allTextContents(), ["Before", "After"]);
  assert.equal(await note.locator("ol").last().getAttribute("start"), "3");
  await open();
  await item("Duplicate").click();
  assert.deepEqual(await note.locator("h2").allTextContents(), ["Middle", "Middle"]);
  assert.equal(await note.locator("p").last().innerText(), "Last");
}

export async function checkColumnStacks(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  await openThoughtList(page);
  await button("Open as page").click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  const block = text => note.getByText(text, { exact: true });
  const grip = button("Move block");
  const row = note.locator("[data-columns]");
  const divider = page.getByRole("separator", { name: "Resize column 1" });
  const image = note.locator("img").first();
  await note.click();
  await page.keyboard.insertText("Mixed block stacks");
  for (const label of ["Alpha", "Beta", "Gamma", "Delta", "Outside"]) {
    await page.keyboard.press("Enter");
    await page.keyboard.insertText(label);
  }
  await page.keyboard.press("Enter");
  const picker = page.waitForEvent("filechooser");
  await page.keyboard.type("/media");
  await page.keyboard.press("Enter");
  await (await picker).setFiles({
    name: "stack.svg", mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="360" height="90"><rect width="360" height="90" fill="#3571c5"/></svg>'),
  });
  await image.waitFor();
  await page.getByText("Saved", {exact:true}).waitFor();
  async function move(source, target, y = .8, mode = "inside") {
    const direct = source === image;
    await source.hover();
    if (!direct) await page.waitForFunction(([grip, block]) =>
      Math.abs(grip.getBoundingClientRect().top - block.getBoundingClientRect().top) < 1 &&
      Math.abs(grip.getBoundingClientRect().right - block.getBoundingClientRect().left + 8) < 1,
      [await grip.elementHandle(), await source.elementHandle()]);
    const a = await (direct ? source : grip).boundingBox();
    const b = await target.boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * (mode === "side" ? .95 : .5), b.y + b.height * y, { steps: 7 });
    await page.waitForFunction(mode => {
      const guide = document.querySelector("[data-drop-guide]");
      return !guide.hidden && guide.hasAttribute("data-inside") === (mode === "inside") &&
        guide.hasAttribute("data-side") === (mode === "side");
    }, mode);
    assert.ok(await page.locator("[data-drop-guide]").evaluate(el => {
      const line = getComputedStyle(el, "::after");
      return line.maskImage.includes("linear-gradient") && line.backgroundImage.includes("linear-gradient");
    }));
    await page.mouse.up();
    await image.waitFor();
  }
  const stacks = () => row.locator("[data-node-view-content-react] > *").evaluateAll(cells =>
    cells.map(cell => Array.from(cell.querySelectorAll("p, img"), el => el.tagName === "IMG" ? "image" : el.textContent)));
  await block("Beta").hover();
  await grip.click({ button: "right" });
  const menu = page.getByRole("menu", { name: "Move block" });
  await menu.waitFor();
  assert.ok(await menu.evaluate(el => {
    const style = getComputedStyle(el);
    return style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.getPropertyValue("--bg-neutral").trim();
  }));
  await page.getByRole("menuitem", { name: "Move up" }).click();
  assert.equal(await note.locator("p").first().innerText(), "Beta");
  await block("Beta").hover();
  await grip.click();
  await page.getByRole("menuitem", { name: "Move down" }).click();
  await move(block("Beta"), block("Alpha"), .5, "side");
  await divider.press("ArrowRight");
  const savedWidth = await divider.getAttribute("aria-valuenow");
  await move(block("Gamma"), block("Alpha"));
  await move(block("Delta"), block("Gamma"), .2);
  assert.deepEqual(await stacks(), [["Alpha", "Delta", "Gamma"], ["Beta"]]);
  await move(block("Gamma"), block("Alpha"), .2);
  await move(block("Delta"), block("Beta"));
  assert.deepEqual(await stacks(), [["Gamma", "Alpha"], ["Beta", "Delta"]]);
  await move(image, block("Gamma"));
  assert.deepEqual(await stacks(), [["Gamma", "image", "Alpha"], ["Beta", "Delta"]]);
  await image.waitFor();
  await move(image, block("Beta"));
  assert.deepEqual(await stacks(), [["Gamma", "Alpha"], ["Beta", "image", "Delta"]]);
  assert.equal(await divider.getAttribute("aria-valuenow"), savedWidth);
  await page.getByText("Saved", {exact:true}).waitFor();
  await page.getByRole("button", {name: /^Back to /}).first().click();
  await page.getByRole("heading", {name:"Thoughts", exact:true}).waitFor();
  await page.getByText("Mixed block stacks", {exact:true}).first().click();
  await page.getByRole("textbox", { name:"Note", exact:true }).waitFor();
  await divider.waitFor();
  await image.waitFor();
  assert.deepEqual(await stacks(), [["Gamma", "Alpha"], ["Beta", "image", "Delta"]]);
  await block("Alpha").hover();
  await grip.click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  assert.deepEqual(await stacks(), [["Gamma", "Alpha", "Alpha"], ["Beta", "image", "Delta"]]);
  await page.keyboard.press("ControlOrMeta+z");
  await block("Alpha").hover();
  await grip.click();
  await page.getByRole("menuitem", { name: "Turn into" }).click();
  await page.getByRole("menuitem", { name: "Heading 2" }).click();
  assert.equal(await row.locator("h2").innerText(), "Alpha");
  await page.keyboard.press("ControlOrMeta+z");
  assert.deepEqual(await stacks(), [["Gamma", "Alpha"], ["Beta", "image", "Delta"]]);
  await move(block("Alpha"), block("Outside"), .8, "full");
  assert.deepEqual(await stacks(), [["Gamma"], ["Beta", "image", "Delta"]]);
  await move(block("Gamma"), block("Beta"), .2);
  assert.equal(await row.count(), 0);
  assert.equal(await note.locator("img").count(), 1);
  assert.deepEqual(await note.locator("p").allTextContents(), ["Gamma", "Beta", "Delta", "Outside", "Alpha", ""]);
}

// Fresh browser context on a local development preview, without credentials.
export async function checkArchive(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const mobile = page.viewportSize().width <= 760;
  const archive = async () => {
    if (mobile) {
      await button("Home, navigation").click();
      await page.getByRole("menuitem", {name: "Archive"}).click();
    } else await page.getByRole("link", {name: "Archive"}).click();
    await page.getByRole("heading", {name: "Archive", exact: true}).waitFor();
  };
  const note = page.getByRole("textbox", {name: "Note", exact: true});
  await button("Open as page").click();
  await note.click();
  await page.keyboard.insertText("Keep the latest words");
  const dialog = page.getByRole("dialog", {name: "Delete this draft?"});
  await button("Delete").click();
  await dialog.getByText(/30 days/).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"hidden"});
  assert.ok((await note.innerText()).includes("Keep the latest words"));
  await note.press("End");
  await page.keyboard.insertText(" today");
  await button("Delete").click();
  await dialog.getByRole("button", {name:"Delete",exact:true}).click();
  await button("Open as page").waitFor();
  await archive();
  await page.getByText("Keep the latest words today", {exact:true}).waitFor();
  await page.reload();
  await button("Restore").waitFor();
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await button("Restore").click();
  await page.getByText("No deleted entries").waitFor();
  await page.goto(page.url().split("#")[0]);
  await page.reload();
  await openThoughtList(page);
  await page.getByText("Keep the latest words today", {exact:true}).first().click();
  await page.getByRole("textbox", { name:"Note", exact:true }).waitFor();
  await note.locator("h1").filter({hasText:"Keep the latest words today"}).waitFor();
}

// A fresh local preview, with no cloud credentials or existing entries.
export async function checkBulkArchive(page) {
  const button = name => page.getByRole("button", {name, exact:true});
  await page.getByText(/Home · Local preview/).waitFor();
  await page.evaluate(() => {
    for (const id of ["first","second","third"]) {
      const key = "workbench:entry:" + id;
      if (localStorage.getItem(key)) throw Error("Use a fresh local preview");
      localStorage.setItem(key, JSON.stringify({
        id, body:"Item " + id, kind:"note", updated:new Date().toISOString(),
        meta:{work:false}, revision:1,
      }));
    }
  });
  await page.reload();
  await button("Thoughts").click();
  await button("Select").click();
  for (const id of ["first","third"])
    await page.getByRole("checkbox",{name:"Select Item " + id}).check();
  await button("Delete 2").click();
  const dialog = page.getByRole("dialog",{name:"Delete 2 entries?"});
  await dialog.getByRole("button",{name:"Cancel"}).click();
  await button("Delete 2").click();
  await dialog.getByRole("button",{name:"Delete",exact:true}).click();
  await button("Select").waitFor();
  assert.match(await page.getByRole("log").innerText(), /Item second/);
  assert.doesNotMatch(await page.getByRole("log").innerText(), /Item (first|third)/);
  await page.getByRole("link",{name:"Archive"}).click();
  await button("Restore").first().waitFor();
  assert.equal(await button("Restore").count(), 2);
  await button("Restore").first().click();
  await button("Restore").nth(1).waitFor({state:"detached"});
  await page.reload();
  await button("Restore").waitFor();
  assert.equal(await button("Restore").count(), 1);
}
