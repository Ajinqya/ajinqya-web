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
  await card.getByText("Print · Paper").waitFor();
  await card.getByText("Add why").click();
  const mark = dialog.getByRole("button", { name: "Mark a spot on the image" });
  await mark.press("Enter");
  await mark.press("ArrowRight");
  await dialog.locator("textarea").fill("Love the margins");
  await button("Save").click();
  await card.getByText("Love the margins").waitFor();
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
  await card.getByText("Edit").click();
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
  await card.getByText("Love the margins").waitFor();

  await button("Account").click();
  await page.getByText("Profile", { exact: true }).first().click();
  await button("Writing").waitFor();
  assert.equal(await card.count(), 0);
  for (const pageName of ["Taste", "Writing", "Speaking"]) {
    await button(pageName).click();
    const text = "## " + pageName + "\n- Example";
    await dialog.locator("textarea").fill(text);
    await button("Save").click();
    await dialog.waitFor({ state: "hidden" });
    await page.reload();
    await button(pageName).click();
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
  await page.getByText("From your notes (1)", { exact: true }).click();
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
