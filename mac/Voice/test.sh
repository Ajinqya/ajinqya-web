#!/bin/bash
set -eu
cd "$(dirname "$0")"
node --test Tests/*.test.mjs
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
node export.mjs "$temp/Workbench.json"
printf '%s\n' 'import { readFileSync } from "node:fs";
const bytes = readFileSync(0);
const at = bytes.indexOf(10);
const opts = JSON.parse(bytes.subarray(0, at));
if (opts.words !== "Clueso" || opts.cleanup !== "smart" || bytes.toString("ascii", at + 1, at + 5) !== "RIFF") process.exit(1);
process.stdout.write(JSON.stringify({text:"Mock transcript"}));' > "$temp/fake.mjs"
swiftc -DVOICE_TESTS -swift-version 6 -parse-as-library ./*.swift Tests/Checks.swift -o "$temp/checks"
"$temp/checks"
