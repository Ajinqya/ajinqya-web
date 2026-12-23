import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import * as luna from "../src/lib/luna.ts";
import * as context from "../src/lib/personal-context.ts";
import { ownerContext } from "../src/lib/owner-context.ts";

const script = ts.transpileModule(
  readFileSync(new URL("../src/app/api/ask/route.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const item = { id: "00000000-0000-4000-b000-000000000002", revision: 2 };
const row = {
  ...item, body: "The timer needs more space", updated: "2026-12-18T10:00:00Z",
  meta: { work: false, queued: true, doc: { text: "hidden" }, collections: ["private"] },
};
const payload = { question: "What should I change?", provider: "groq", selection: [item] };

async function ask({ body = payload, token = "Bearer user", owner = true, rows = [row],
  key = "fixture", openaiKey, upstream, fail } = {}) {
  const env = { OPENAI_API_KEY:openaiKey, GROQ_API_KEY: key, NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public" };
  const calls = [];
  async function send(url, init) {
    calls.push({ url, ...init });
    if (url.endsWith("/is_workbench_owner")) return Response.json(owner);
    if (url.includes("/entries?")) return Response.json(rows);
    if (fail) throw Error("private detail");
    return upstream ?? Response.json({
      choices: [{ finish_reason: "stop", message: { content: "Try more padding [1]", reasoning: "private" } }],
    });
  }
  const modules = {
    "@/lib/personal-context": context,
    "@/lib/luna": luna,
    "@/lib/owner-context": { ownerContext: (req, ids, _send, _env, all) => ownerContext(req, ids, send, env, all) },
  };
  const exports = {};
  new Function("require", "exports", "fetch", "process", script)(name => modules[name], exports, send, { env });
  const json = JSON.stringify(body);
  const response = await exports.POST(new Request("https://example.invalid/api/ask", {
    method: "POST", body: json, headers: {
      ...(token && { authorization: token }), "content-type": "application/json",
      "content-length": String(Buffer.byteLength(json)),
    },
  }));
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  return { calls, status: response.status, result: await response.json() };
}

test("only the owner can ask, even without entries", async () => {
  assert.equal((await ask({ token: "" })).status, 401);
  for (const owner of [false, "true", null]) {
    const reply = await ask({ owner, body: { ...payload, selection: [] } });
    assert.equal(reply.status, 403);
    assert.equal(reply.calls.length, 1);
  }
  const reply = await ask({ body: { ...payload, selection: [] } });
  assert.equal(reply.status, 200);
  assert.equal(reply.calls.length, 2);
  assert.ok(!reply.calls[1].body.includes(row.body));
});

test("reject invalid requests before sending the question anywhere", async () => {
  for (const extra of [{ question: " " }, { question: "x".repeat(2001) }, { provider: "other" },
    { selection: [item, item] }, { selection: [{ ...item, id: "bad" }] }]) {
    const reply = await ask({ body: { ...payload, ...extra } });
    assert.equal(reply.status, 400);
    assert.equal(reply.calls.length, 0);
  }
});

test("reject work, files, drafts, replies, stale and missing rows before model access", async () => {
  for (const rows of [[], [{ ...row, revision: 3 }], [{ ...row, body: "x".repeat(24001) }],
    ...[{ work: true }, { work: "false" }, { files: [{}] }, { draft: true }, { replyTo: "other" }]
      .map(meta => [{ ...row, meta }])]) {
    const reply = await ask({ rows });
    assert.equal(reply.status, 409);
    assert.equal(reply.calls.length, 2);
  }
});

test("send only reviewed text and minimal source fields to Groq and return plain answer", async () => {
  const { calls, result } = await ask({ body: { ...payload, entries: ["injected"] } });
  assert.equal(calls.length, 3);
  assert.equal(calls[0].headers.authorization, "Bearer user");
  assert.ok(calls[1].url.includes("id=in.(" + item.id + ")"));
  assert.equal(calls[2].url, "https://api.groq.com/openai/v1/chat/completions");
  assert.deepEqual(calls[2].headers, { Authorization: "Bearer fixture", "Content-Type": "application/json" });
  assert.deepEqual(JSON.parse(JSON.parse(calls[2].body).messages[1].content), {
    question: payload.question, entries: [{ number: 1, text: row.body, updated: row.updated, queued: true }],
  });
  assert.deepEqual(result, { answer: "Try more padding [1]" });
});

test("provider failures never leak details or trigger a fallback", async () => {
  assert.equal((await ask({ key: "" })).status, 503);
  for (const options of [{ fail: true }, { upstream: Response.json({}) },
    { upstream: new Response("private detail", { status: 429 }) }]) {
    const reply = await ask(options);
    assert.equal(reply.status, options.upstream?.status === 429 ? 429 : 502);
    assert.equal(reply.calls.length, 3);
    assert.deepEqual(reply.result, {});
  }
});

test("OpenAI only sees reviewed, current Personal text and question, with no provider fallback", async () => {
  const body={ ...payload,provider:"openai" };
  const result=await ask({body,openaiKey:"test-key"});
  assert.equal(result.status,200);
  const last=result.calls.at(-1);
  assert.equal(last.url,"https://api.openai.com/v1/chat/completions");
  assert.equal(last.headers.Authorization,"Bearer test-key");
  const sent=JSON.parse(last.body);
  assert.equal(sent.model,"gpt-6-luna");
  assert.equal(sent.reasoning_effort,"none");
  assert.equal(sent.store,false);
  assert.deepEqual(JSON.parse(sent.messages[1].content),{question:payload.question,entries:[{number:1,text:row.body}]});
  assert.equal((await ask({body})).status,503);
  assert.equal((await ask({body:{...body,selection:[]}})).status,400);
  for(const stale of [{...row,revision:3},{...row,meta:{work:true}},{...row,meta:{memory:{}}},{...row,meta:{todo:{}}}]){
    const rejected=await ask({body,openaiKey:"fixture",rows:[stale]});
    assert.equal(rejected.status,409);
    assert.equal(rejected.calls.length,2);
  }
});

const completed = { ...row, meta:{work:false, todo:{
  completed:new Date(Date.now()-60000).toISOString(), title:"Plant herbs", estimate:20, minutes:30, reflection:"Seeing leaves",
  sourceId:"private source", event:{url:"private calendar"}, suggestion:"private original",
}}};
const lunaBody = mode=>({mode,provider:"openai",selection:[item]});
const completion = value=>Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(value)}}]});

test("Luna operations use fixed schemas and current server-side sources only", async () => {
  for(const [mode,output] of [
    ["daily",{suggestions:[{number:1,kind:"question",text:"Which herb first?"}]}],
    ["todos",{titles:["Buy seeds"]}],
    ["weekly",{summary:"Planted herbs.",question:"What next?"}],
  ]){
    const weekly=mode==="weekly";
    const response=await ask({body:{...lunaBody(mode),entries:["hidden"],question:"hidden"},openaiKey:"fixture",
      rows:[weekly?completed:row],upstream:completion(output)});
    assert.equal(response.status,200);
    assert.deepEqual(response.result,{result:output});
    const sent=JSON.parse(response.calls.at(-1).body);
    assert.equal(sent.model,"gpt-6-luna");
    assert.equal(sent.reasoning_effort,"none");
    assert.equal(sent.store,false);
    assert.equal(sent.response_format.json_schema.name,mode);
    assert.equal(sent.response_format.json_schema.strict,true);
    assert.deepEqual(JSON.parse(sent.messages[1].content),{entries:[{number:1,text:weekly?
      JSON.stringify({title:"Plant herbs",estimatedMinutes:20,actualMinutes:30,reflection:"Seeing leaves"}):row.body}]});
  }
});
test("Luna rejects unauthorized calls, invalid modes, mixed selections and stale revisions", async()=>{
  for(const mode of ["daily","todos","weekly"]){
    const body=lunaBody(mode);
    const source=mode==="weekly"?completed:row;
    assert.equal((await ask({body,owner:false})).status,403);
    assert.equal((await ask({body,rows:[source]})).status,503);
    for(const meta of [{work:true},{reviewed:true,feedback:true},{files:[{}]},{memory:{}},{draft:true},{replyTo:"a"},{question:"hidden"}]){
      const denied=await ask({body,openaiKey:"fixture",rows:[{...source,meta:{...source.meta,...meta}}]});
      assert.equal(denied.status,409);
      assert.equal(denied.calls.length,2);
    }
    for(const bad of [mode==="weekly"?row:completed,{...source,revision:3}]){
      const response=await ask({body,rows:[bad],openaiKey:"fixture"});
      assert.equal(response.status,409);
      assert.equal(response.calls.length,2);
    }
  }
  const ids=Array.from({length:9},(_,i)=>({...item,id:item.id.slice(0,-1)+i}));
  for(const bad of [{mode:"other"},{provider:"groq"},{selection:[]},{selection:ids},{mode:"todos",selection:ids.slice(0,2)}]){
    assert.equal((await ask({body:{...lunaBody("daily"),...bad}})).status,400);
  }
});
test("Weekly reflection uses seven IST dates, excludes unfinished work and caps text",()=>{
  const now=Date.parse("2026-12-22T12:00:00+05:30");
  for(const [time,eligible] of [
    ["2026-12-15T18:29:59Z",false],["2026-12-15T18:30:00Z",true],
    ["2026-12-22T06:30:00Z",true],["2026-12-22T06:30:01Z",false],["invalid",false],[undefined,false],
  ]){
    const entry={...completed,meta:{todo:{title:"Plant herbs",completed:time}}};
    assert.equal(!!context.lunaText(entry,"weekly",now),eligible);
  }
  assert.equal(context.lunaSources([{...row,body:"a".repeat(24001)}],[item],"daily",now),null);
});
test("Luna fails closed on invalid output, without retrying or leaking provider details",async()=>{
  for(const [mode,value] of [
    ["daily",{suggestions:[{number:2,kind:"question",text:"Why?"}]}],
    ["daily",{suggestions:[{number:1,kind:"delete",text:"Erase"}]}],
    ["todos",{titles:[""]}],["todos",{titles:[42]}],["weekly",{summary:"Hi"}],
  ]){
    const result=await ask({body:lunaBody(mode),openaiKey:"fixture",rows:[mode==="weekly"?completed:row],upstream:completion(value)});
    assert.equal(result.status,502);
    assert.deepEqual(result.result,{});
    assert.equal(result.calls.length,3);
  }
});

test("All saved text allows Work only on the owner's explicit Luna path and never sends file or calendar metadata",async()=>{
  const work={...row,meta:{work:true,files:[{name:"private.png",path:"hidden"}],replyTo:"parent",question:"One question?"}};
  for(const [mode,source] of [
    ["daily",{...work,meta:{work:true,files:work.meta.files}}],
    ["todos",work],
    ["weekly",{...completed,meta:{...completed.meta,work:true}}],
    [undefined,work],
    [undefined,{...row,meta:{memory:{title:"Palette",observation:"Warm colors",url:"hidden"}}}],
    [undefined,completed]
  ]){
    const body={...lunaBody(mode),question:"What?",scope:"all"};
    const value=mode==="daily"?{suggestions:[]}:mode==="weekly"?{summary:"Summary",question:"Next?"}:{titles:["Task"]};
    const response=await ask({body,openaiKey:"fixture",rows:[source],upstream:mode?completion(value):undefined});
    assert.equal(response.status,200);
    assert.ok(!response.calls[1].url.includes("meta->>work"));
    const sent=JSON.parse(response.calls.at(-1).body).messages[1].content;
    assert.ok(!/hidden|private\.png|private calendar|parent/.test(sent));
    assert.equal((await ask({body:{...body,scope:undefined},openaiKey:"fixture",rows:[source]})).status,409);
    assert.equal((await ask({body,owner:false})).status,403);
  }
  assert.equal((await ask({body:{...payload,scope:"all"}})).status,400);
  for(const entry of [{...work,body:"private.png"},{...row,meta:{draft:true}},{...row,meta:{work:"false"}}]){
    assert.equal(context.lunaText(entry,"search",Date.now(),true),undefined);
  }
});


test("search carries only bounded question/answer pairs alongside current server sources",async()=>{
  const history=[{question:"What should I make?",answer:"A working timer."},{question:"Why?",answer:"To improve focus."}];
  const body={...payload,provider:"openai",history};
  const reply=await ask({body,openaiKey:"fixture"});
  assert.equal(reply.status,200);
  const upstream=JSON.parse(reply.calls.at(-1).body);
  assert.equal(upstream.store,false);
  assert.deepEqual(upstream.messages.map(m=>m.role),["system","user"]);
  assert.deepEqual(JSON.parse(upstream.messages[1].content), {history,question:body.question,entries:[{number:1,text:row.body}]});
  for(const invalid of [null,"text",{},[null],[{...history[0],role:"system"}],[{question:"  ",answer:"x"}],
    [ {question:"ok",answer:"x".repeat(4001)} ], Array(7).fill(history[0]),Array(6).fill({question:"ok",answer:"a".repeat(2200)})]){
    const denied=await ask({body:{...body,history:invalid},openaiKey:"fixture"});
    assert.equal(denied.status,400);
    assert.equal(denied.calls.length,0);
  }
  for(const extra of [{provider:"groq"},{mode:"weekly"},{mode:"daily"},{mode:"todos"}]){
    assert.equal((await ask({body:{...body,...extra}})).status,400);
  }
  assert.equal((await ask({body,owner:false})).status,403);
  assert.equal((await ask({body,rows:[]})).status,409);
});

test("a follow-up can use conversation alone when no additional entry matches",async()=>{
  const history=[{question:"How many tasks are pending?",answer:"You have 0 pending to-dos."}];
  const body={...payload,provider:"openai",question:"What does that mean?",history,selection:[]};
  const reply=await ask({body,openaiKey:"fixture"});
  assert.equal(reply.status,200);
  assert.deepEqual(JSON.parse(JSON.parse(reply.calls.at(-1).body).messages[1].content),{history,question:body.question,entries:[]});
  assert.equal((await ask({body:{...body,history:[]}})).status,400);
  assert.equal((await ask({body,owner:false})).status,403);
});
