import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";

const script = ts.transpileModule(
  readFileSync(new URL("../src/app/workbench/answer.tsx", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  },
).outputText;
const components = {};
new Function("require", "exports", script)(
  (name) => (name === "react/jsx-runtime" ? jsx : { default: {} }),
  components,
);
function render(text) {
  return renderToStaticMarkup(
    jsx.jsx(components.Answer, { text, titles: ["Research", "Prototype"], visit() {} }),
  );
}

test("search answers render emphasis, paragraphs and only reviewed citation numbers", () => {
  const html = render("Start with **a working prototype** [2].\n\nThen revisit the research [1]. See [3].");
  assert.match(html, /<strong>a working prototype<\/strong>/);
  assert.match(html, /<\/p><p>Then/);
  assert.match(html, /Open source 2, Prototype/);
  assert.match(html, /Open source 1, Research/);
  assert.equal(html.match(/<button/g).length, 2);
  assert.match(html, /See \[3\]/);
});

test("group lists and escape model HTML and links as text", () => {
  const html = render(
    "## Plan\n1. **Build**\n2. Test\n\n- One\n- Two\n<img src='bad'> [link](https://example.org)",
  );
  assert.match(html, /<h4>Plan<\/h4><ol><li><strong>Build<\/strong><\/li><li>Test<\/li><\/ol>/);
  assert.match(html, /<ul><li>One<\/li><li>Two<\/li><\/ul>/);
  assert.doesNotMatch(html, /<img|<a |<button/);
  assert.match(html, /&lt;img/);
});
