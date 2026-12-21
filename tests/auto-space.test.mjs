import assert from "node:assert/strict";
import test from "node:test";
import {classifyCapture} from "../src/app/workbench/auto-space.ts";

test("Direct signals work even before a model download",async()=>{
  const offline = async()=>{throw Error("offline")};
  for(const text of ["CLUESO guidelines","https://app.clueso.io/demo","talent_desk.pdf","client feedback","https://linear.app/a"]) assert.equal(await classifyCapture(text,[],offline),true);
  for(const text of ["Plan my trip","ajinqya.com","https://instagram.com/reel/abc","Workbench roadmap"]) assert.equal(await classifyCapture(text,[],offline),false);
  assert.equal(await classifyCapture("Brief note",[],()=>new Promise(()=>{}),10),false);
});
test("Meaning and corrected examples inform routing without reinforcing guesses",async()=>{
  const embed=async s=>s.startsWith("Team sprint")||s==="Plan our iteration"||s.includes("Atlas")?[1,0,0]:[0,1,0];
  assert.equal(await classifyCapture("Plan our iteration",[],embed),true);
  assert.equal(await classifyCapture("Water the plants",[],embed),false);
  const custom=async s=>s.includes("Atlas")?[0,0,1]:embed(s);
  const example={body:"Project Atlas editing workflow",meta:{work:true}};
  assert.equal(await classifyCapture("Atlas", [example],custom),true);
  for (const field of ["autoSpace","draft","replyTo"]) assert.equal(await classifyCapture("Atlas", [{...example,meta:{work:true,[field]:true}}],custom),false);
});
