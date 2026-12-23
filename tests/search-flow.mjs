import assert from "node:assert/strict";

// Call from a fresh, mocked owner workspace with all saved text enabled.
// Both queries must match distinct fixtures. No request goes to a live provider.
export async function checkAutomaticAsk(page, personal, work) {
  const sent = [];
  const endpoint = "**/api/ask";
  const intercept = async (route) => {
    const payload = route.request().postDataJSON();
    if (payload.mode) return route.fulfill({ json: {} });
    sent.push(payload);
    return route.fulfill({ json: { answer: "Result " + sent.length + " [1]." } });
  };
  await page.route(endpoint, intercept);
  const dialog = page.getByRole("dialog", { name: "Search thoughts" });
  const input = dialog.getByRole("textbox");
  try {
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await input.fill(personal.query);
    await dialog.getByText(personal.title, { exact: true }).waitFor();
    assert.equal(sent.length, 0);
    await dialog.getByRole("button", { name: "Ask OpenAI" }).click();
    await dialog.locator("article").first().waitFor();
    assert.equal(sent.length, 1);
    assert.equal(sent[0].scope, "all");
    assert.ok(sent[0].selection.some((source) => source.id === personal.id));
    assert.ok(!sent[0].selection.some((source) => source.id === work.id));
    await input.fill(work.query);
    assert.equal(sent.length, 1);
    await input.press("Enter");
    await dialog.locator("article").nth(1).waitFor();
    assert.equal(sent.length, 2);
    assert.ok(sent[1].selection.some((source) => source.id === work.id));
    assert.deepEqual(sent[1].history, [{ question: personal.query, answer: "Result 1." }]);
    assert.equal(await dialog.locator("article summary").count(), 2);
    await input.press("Escape");
  } finally {
    await page.unroute(endpoint, intercept);
  }
}
