import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Serve the runtime that matches the lockfile. This route never accepts note text.
export async function GET() {
  const binary = await readFile(
    join(
      process.cwd(),
      "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm",
    ),
  );
  return new Response(new Uint8Array(binary), {
    headers: {
      "Content-Type": "application/wasm",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
