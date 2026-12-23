import { captureStyles } from "./styles.mjs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import sharp from "sharp";
import { gridPortrait, starter } from "../src/lib/grid-avatar.ts";

export async function buildChrome(folder, local = false) {
  await mkdir(folder, { recursive: true });
  const read = (file) => readFile(new URL(file, import.meta.url), "utf8");
  const manifest = JSON.parse(await read("manifest.json"));
  let worker = await read("worker.js");
  if (local) {
    manifest.name += " (local preview)";
    manifest.host_permissions = ["http://127.0.0.1/*"];
    manifest.description = "Save to your local Workbench Stream on 127.0.0.1:3187.";
    worker = worker.replace("https://ajinqya.com", "http://127.0.0.1:3187");
  }
  await writeFile(new URL("manifest.json", folder), JSON.stringify(manifest, null, 2));
  await writeFile(new URL("worker.js", folder), worker);
  for (const file of ["receiver.html", "receiver.js"])
    await writeFile(new URL(file, folder), await read(file));
  const source = await readFile(new URL("../src/lib/social-post.ts", import.meta.url), "utf8");
  const parser = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  await writeFile(new URL("social-post.js", folder), parser.outputText);
  // Manifest content scripts are classic scripts. Share the same parser in a private scope.
  const fonts = new URL("../public/fonts/study/overused-grotesk/", import.meta.url);
  await copyFile(new URL("LICENSE.txt", fonts), new URL("FONT-LICENSE.txt", folder));
  const font = await readFile(new URL("variable.woff2", fonts), "base64");
  const content = (await read("content.js"))
    .replace('"__WORKBENCH_CSS__"', () => JSON.stringify(captureStyles()))
    .replace("__WORKBENCH_FONT__", font);
  const code = parser.outputText.replace(/^export /gm, "");
  await writeFile(new URL("content.js", folder), "(() => {\n" + code + content + "\n})();");
  for (const size of [16, 32, 48, 128]) {
    await sharp(Buffer.from(gridPortrait(starter)))
      .resize(size, size)
      .png()
      .toFile(fileURLToPath(new URL("icon" + size + ".png", folder)));
  }
}
if (import.meta.main) {
  const local = process.argv.includes("--local");
  const folder = new URL("../out/save-to-workbench" + (local ? "-local/" : "/"), import.meta.url);
  await buildChrome(folder, local);
  console.log("Load unpacked in Chrome from " + fileURLToPath(folder));
}
