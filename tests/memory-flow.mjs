import assert from "node:assert/strict";

// Run in a fresh browser context on a local development preview without credentials.
export async function checkMemory(page) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function navigate(name) {
    const phone = page.getByRole("button", { name: /, navigation$/ });
    if (page.viewportSize().width < 700) {
      await phone.click();
      await page.getByRole("menuitem", { name, exact: true }).click();
    } else await page.getByRole("link", { name, exact: true }).click();
  }
  await page.getByRole("button", { name: "Account" }).waitFor();
  await navigate("Taste");
  await button("Add reference").click();
  const dialog = page.locator("dialog[open]");
  assert.ok(await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth));
  assert.equal(
    await dialog.evaluate((el) => getComputedStyle(el).borderRadius),
    "0px",
  );
  const details = dialog.locator('details[data-level="section"]');
  const toggle = details.locator("summary");
  assert.equal(await toggle.innerText(), "Link and collections");
  assert.equal(await details.evaluate((el) => el.open), false);
  await toggle.press("Enter");
  await dialog.getByLabel("Link", { exact: true }).fill("javascript:alert(1)");
  await button("Save").click();
  await dialog.getByRole("alert").waitFor();
  await dialog
    .getByLabel("Link", { exact: true })
    .fill("https://www.pinterest.com/example/quiet/");
  await dialog.getByLabel("Title").fill("Quiet references");
  await dialog.getByLabel("Collections").fill("Print, Paper, Print");
  await toggle.press("Space");
  assert.equal(await details.evaluate((el) => el.open), false);
  await toggle.click();
  assert.equal(
    await dialog.getByLabel("Title").inputValue(),
    "Quiet references",
  );
  await dialog.locator("input[type=file]").setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await button("Save").click();
  const card = page.locator("article").filter({ hasText: "Quiet references" });
  await card.waitFor();
  await page.reload();
  await card.locator("img").evaluate((img) => img.decode());
  assert.doesNotMatch(await card.innerText(), /sample.png|Print · Paper/);
  await card.getByText("Write why").click();
  assert.equal(await dialog.count(), 0);
  await card.locator("textarea").fill("Love the margins");
  await card.getByRole("button", { name: "Save", exact: true }).click();
  await card.getByRole("button", { name: "Read why" }).click();
  assert.equal(await dialog.count(), 0);
  await card.getByText("Love the margins").waitFor();
  await card.getByRole("button", { name: "Hide why" }).click();
  await card.getByRole("button", { name: "Open Quiet references" }).click();
  await dialog.getByText("Love the margins").waitFor();
  await dialog.getByText("Print · Paper").waitFor();
  await dialog.getByText("Edit").click();
  const mark = dialog.getByRole("button", { name: "Mark a spot on the image" });
  await mark.press("Enter");
  await mark.press("ArrowRight");
  await button("Save").click();
  await card.getByLabel("Marked at 52% across, 50% down").waitFor();
  await page.getByLabel("Filter references").click();
  await page.getByRole("option", { name: "Paper" }).click();
  const search = page.getByLabel("Search references");
  await search.fill("unrelated");
  assert.equal(await card.count(), 0);
  await search.fill("MARGINS");
  await card.waitFor();
  assert.ok(
    await card.evaluate((e) => e.getBoundingClientRect().right <= innerWidth),
  );
  await page.keyboard.press("Control+k");
  await dialog.locator("input").fill("Quiet references");
  assert.equal(await dialog.getByText("Quiet references").count(), 0);
  await dialog.getByRole("button", { name: "Close" }).click();
  await card.getByRole("button", { name: "Open Quiet references" }).click();
  await button("Delete").click();
  const deletion = page.getByRole("dialog", { name: "Delete this reference?" });
  await deletion.getByText(/attachments/).waitFor();
  await deletion.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByText("What caught your eye?").waitFor();
  await page.reload();
  await page.getByText("What caught your eye?").waitFor();

  await navigate("Archive");
  await page
    .getByRole("article")
    .filter({ hasText: "Quiet references" })
    .getByRole("button", { name: "Restore" })
    .click();
  await page.getByText("No deleted entries").waitFor();
  await navigate("Taste");
  await card.locator("img").evaluate((img) => img.decode());
  await card.getByRole("button", { name: "Read why" }).click();
  await card.getByText("Love the margins").waitFor();
  assert.equal(await dialog.count(), 0);

  await button("Account").click();
  await page.getByText("Profile", { exact: true }).first().click();
  await button("Writing").waitFor();
  assert.equal(await card.count(), 0);
  for (const pageName of ["Taste", "Writing", "Speaking"]) {
    await button(pageName).click();
    const text = "## " + pageName + "\n- Example";
    await button("Markdown").click();
    await dialog.locator("textarea").fill(text);
    await button("Save").click();
    await dialog.waitFor({ state: "hidden" });
    await page.reload();
    await button(pageName).click();
    assert.equal(
      await dialog.locator("[contenteditable] h2").innerText(),
      pageName,
    );
    assert.equal(
      await dialog.locator("[contenteditable] li").innerText(),
      "Example",
    );
    await button("Markdown").click();
    assert.equal(await dialog.locator("textarea").inputValue(), text);
    await button("Close").click();
  }
  await page.getByText("Browse my references", { exact: false }).click();
  await button("Add reference").click();
  await dialog.locator("textarea").fill("https://example.org/board");
  await button("Save").click();
  await page
    .locator('article a[href="https://example.org/board"]')
    .first()
    .waitFor();
}

// Use an isolated local context. A long note used to squeeze Review down to one letter.
export async function checkReviewWidth(page) {
  await page.evaluate(() => {
    const id = "review-width";
    localStorage.setItem(
      "workbench:entry:" + id,
      JSON.stringify({
        id,
        kind: "note",
        revision: 1,
        updated: new Date().toISOString(),
        body:
          "I like " +
          "examples with enough context to explain the decision. ".repeat(50),
        meta: { work: false },
      }),
    );
  });
  await page.reload();
  await page.locator("summary").filter({ hasText: "From your notes" }).click();
  const review = page.getByRole("button", { name: "Review", exact: true });
  await review.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await review.evaluate(async (button) => {
    await Promise.allSettled(
      button.getAnimations({ subtree: true }).map((a) => a.finished),
    );
  });
  const bounds = await review.evaluate((button) => {
    const label = button.children[1].firstElementChild;
    const row = button.parentElement.getBoundingClientRect();
    return {
      fullLabel:
        label.scrollWidth <= label.clientWidth + 1 &&
        label.scrollHeight <= label.clientHeight + 1,
      insideRow:
        button.getBoundingClientRect().right <=
        Math.min(row.right, innerWidth) + 1,
      singleLine:
        label.getClientRects().length > 0 &&
        label.clientHeight <=
          parseFloat(getComputedStyle(label).lineHeight) + 1,
    };
  });
  assert.deepEqual(bounds, {
    fullLabel: true,
    insideRow: true,
    singleLine: true,
  });
  await review.click();
  await page.getByRole("dialog", { name: "Add reference" }).waitFor();
}

// Start on Taste in a fresh local browser context.
export async function checkTasteLayout(p) {
  await p.getByText("What caught your eye?").waitFor();
  await p.evaluate(() => {
    for (let i = 0; i < 15; i++) {
      const id = crypto.randomUUID(),
        updated = new Date(Date.UTC(2026, 1, i + 1)).toISOString();
      localStorage.setItem(
        "workbench:entry:" + id,
        JSON.stringify({
          id,
          kind: "note",
          body: "Memory",
          revision: 1,
          updated,
          meta: {
            created: updated,
            work: false,
            collections: ["Design"],
            memory: {
              title: "Study " + i + " composition".repeat((i % 5) * 2),
              category: i % 2 ? "Typeface" : "Visual",
              url: "",
              observation: i % 2 ? "Typeface details" : "",
            },
          },
        }),
      );
    }
  });
  await p.reload();
  await p.locator("article").first().waitFor();
  for (const width of [1280, 850, 375, 320, 1280]) {
    await p.setViewportSize({ width, height: 820 });
    await p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    const cards = await p
      .locator("article")
      .evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().toJSON()),
      );
    const ends = new Map();
    for (const c of cards) {
      assert(c.right <= width);
      if (ends.has(c.left))
        assert(Math.abs(c.top - ends.get(c.left) - 16) < 1.1);
      ends.set(c.left, c.bottom);
    }

    if (width === 1280) assert.equal(ends.size, 3);
    if (width < 500) assert.equal(ends.size, 1);
  }
  await p.getByLabel("Filter notes").click();
  await p.getByRole("option", { name: "Missing notes" }).click();
  assert.equal(await p.locator("article").count(), 8);
  await p.getByLabel("Sort references").click();
  await p.getByRole("option", { name: "Oldest first" }).click();
  assert.match(await p.locator("article").first().innerText(), /Study 0/);
}
