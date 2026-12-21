import { Tokenizer } from "@huggingface/tokenizers";
import { env, InferenceSession, Tensor } from "onnxruntime-web/wasm";

const base =
  "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/751bff37182d3f1213fa05d7196b954e230abad9/";
async function asset(file: string) {
  const response = await fetch(base + file, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "force-cache",
  });
  if (!response.ok) throw Error("Model unavailable");
  return response;
}
async function load() {
  env.wasm.numThreads = 1;
  env.wasm.wasmPaths = {
    wasm: new URL("/workbench-runtime.wasm", location.origin).href,
  };
  const [tokens, config, weights] = await Promise.all([
    asset("tokenizer.json").then((r) => r.json()),
    asset("tokenizer_config.json").then((r) => r.json()),
    asset("onnx/model_quantized.onnx").then((r) => r.arrayBuffer()),
  ]);
  const tokenizer = new Tokenizer(tokens, config);
  const session = await InferenceSession.create(weights, {
    executionProviders: ["wasm"],
  });
  return { tokenizer, session };
}
let model: ReturnType<typeof load> | undefined;
export function prepareModel() {
  model ??= load().catch((error) => {
    model = undefined;
    throw error;
  });
  return model;
}

export async function embed(text: string) {
  const { session, tokenizer } = await prepareModel();
  const ids = tokenizer.encode(text).ids.slice(0, 256);
  const tensor = (values: number[]) =>
    new Tensor("int64", BigInt64Array.from(values, BigInt), [1, values.length]);
  const result = await session.run({
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  });
  // All tokens are unpadded. Normalizing the sum gives the normalized mean.
  const hidden = result.last_hidden_state;
  const vector = new Float32Array(hidden.dims[2]);
  const data = hidden.data as Float32Array;
  for (let i = 0; i < data.length; i++) vector[i % vector.length] += data[i];
  const norm = Math.hypot(...vector) || 1;
  return vector.map((x) => x / norm);
}
