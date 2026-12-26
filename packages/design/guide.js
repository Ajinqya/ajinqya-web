#!/usr/bin/env node
import usage from "./usage.json" with { type: "json" };

const query = process.argv.slice(2).join(" ").trim().toLowerCase();
const names = Object.keys(usage);
if (!query) {
  console.log(names.map(name => name + " · " + usage[name].use + " [" + usage[name].status + "]").join("\n"));
} else {
  const exact = names.find(name => name.toLowerCase() === query);
  const matches = exact ? [exact, usage[exact].instead] : names.filter(name => {
    const { use, variants, example } = usage[name];
    const text = [name, use, example, ...Object.entries(variants ?? {}).flat()].join(" ").toLowerCase();
    return query.split(/\s+/).every(term => text.includes(term));
  });
  if (!matches.length) {
    console.error("No matching guidance. Run design-guide to list components.");
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify(Object.fromEntries(matches.map(name => [name, usage[name]])), null, 2));
  }
}
