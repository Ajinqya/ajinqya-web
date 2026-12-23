import assert from "node:assert/strict";

// Use a fresh local Workbench context without credentials.
export async function checkShareCapture(page, origin) {
  const url = "https://open.spotify.com/track/example?si=abc%2Fxyz";
  const share = async (text) => {
    await page.goto(origin + "/workbench#capture=" + encodeURIComponent(text));
    await dialog.waitFor();
    assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  };
  const dialog = page.getByRole("dialog", { name: "Save to Workbench" });
  const records = () =>
    page.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("workbench:entry:"))
        .map((k) => JSON.parse(localStorage.getItem(k))),
    );
  await share("Play this\n" + url);
  assert.equal(await dialog.locator("a").getAttribute("href"), url);
  assert.equal(
    await dialog.getByLabel("Category").getAttribute("title"),
    "Song",
  );
  assert.equal((await records()).length, 0);
  await dialog.getByLabel("Category").click();
  await page.getByRole("option", { name: "Other" }).click();
  await dialog.locator("textarea").fill("The last chord");
  await dialog.getByText("Edit title").click();
  await dialog.getByLabel("Title").fill("Finale");
  await dialog.getByRole("button", { name: "Save to Taste" }).click();
  await page.waitForURL("**#taste");
  await page.reload();
  const card = page.locator("article").filter({ hasText: "Finale" });
  await card.getByRole("button", { name: "Read why" }).click();
  await card.getByText("The last chord").waitFor();
  const [item] = await records();
  assert.equal(item.meta.memory.category, "Other");
  assert.equal(item.meta.memory.url, url);
  await share("https://pin.it/Example");
  await dialog.getByRole("button", { name: "Save to Taste" }).click();
  await page
    .locator("article")
    .filter({ hasText: "pin.it" })
    .getByText("Write why")
    .waitFor();
  await share("https://x.com/test/status/123");
  await dialog.getByRole("button", { name: "Close" }).click();
  assert.equal((await records()).length, 2);
  await share("https://example.org/article");
  await dialog.locator("textarea").fill("Keep this in Stream");
  await dialog.getByRole("button", { name: "Send to Stream" }).click();
  await dialog.waitFor({ state: "hidden" });
  const entries = await records();
  assert.equal(entries.length, 3);
  assert.equal(entries.filter((e) => e.meta.memory).length, 2);
  assert.equal(
    entries.find((e) => !e.meta.memory).body,
    "https://example.org/article\nKeep this in Stream",
  );
}
