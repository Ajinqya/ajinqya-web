import assert from "node:assert/strict";

// Use a disposable Playwright page on the expanded Workbench demo only.
export async function checkProfilePhoto(page) {
  assert.equal(new URL(page.url()).pathname, "/workbench/demo");
  const side = page.locator("main > aside");
  const account = side.getByRole("button", { name: "Account", exact: true });
  const tile = account.locator("b");
  const fallback = tile.locator("svg g");
  const original = await fallback.innerHTML();
  const img = tile.locator("img");

  async function select(label) {
    await account.click();
    await page.getByRole("menuitem", { name: label, exact: true }).click();
    await page.getByRole("menu", { name: "Account" }).waitFor({ state: "hidden" });
  }
  async function choose(label, buffer) {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), select(label)]);
    await chooser.setFiles({ name: "sample.png", mimeType: "image/png", buffer });
  }
  async function fixture(fill) {
    const data = await page.evaluate(fill => {
      const canvas = document.createElement("canvas");
      canvas.width = 120;
      canvas.height = 40;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = fill;
      ctx.fillRect(40, 0, 40, 40);
      return canvas.toDataURL();
    }, fill);
    return Buffer.from(data.split(",")[1], "base64");
  }
  async function verify(channel) {
    await img.waitFor();
    const result = await img.evaluate(async image => {
      await image.decode();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0, 28, 28);
      return [image.naturalWidth, image.naturalHeight, image.offsetWidth, image.offsetHeight,
        ...ctx.getImageData(1, 1, 1, 1).data];
    });
    assert.deepEqual(result.slice(0, 4), [256, 256, 28, 28]);
    assert.ok(result[4 + channel] > 240 && result[7] === 255, "Wrong crop or colour");
  }

  await choose("Add photo", await fixture("red"));
  await verify(0);
  const first = await img.getAttribute("src");
  assert.match(first, /^blob:/);
  await choose("Change photo", Buffer.from("invalid"));
  await page.getByText(/Couldn't read that image/).waitFor();
  assert.equal(await img.getAttribute("src"), first);
  await choose("Change photo", await fixture("blue"));
  await page.waitForFunction(old => document.querySelector("main > aside footer b img")?.src !== old, first);
  await verify(2);
  await page.setViewportSize({ width: 390, height: 800 });
  await verify(2);
  await select("Remove photo");
  assert.equal(await fallback.innerHTML(), original);
  assert.equal(await img.count(), 0);
}
