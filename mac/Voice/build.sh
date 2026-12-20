#!/bin/bash
set -eu
cd "$(dirname "$0")"
app=".build/Workbench Voice.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
mkdir "$temp/Voice.iconset"
swift -swift-version 6 Tools/AppIcon.swift "$temp/Voice.iconset"
iconutil -c icns "$temp/Voice.iconset" -o "$app/Contents/Resources/Voice.icns"
node export.mjs "$app/Contents/Resources/Workbench.json"
cp transcribe.mjs "$app/Contents/Resources/"
mkdir -p "$app/Contents/Resources/tuner"
cp ../../public/tuner/* "$app/Contents/Resources/tuner/"
cp Info.plist "$app/Contents/"
swiftc -swift-version 6 -parse-as-library -O ./*.swift -o "$app/Contents/MacOS/Voice"
codesign --force --sign - --identifier com.ajinqya.workbench.voice "$app"
codesign --verify --strict "$app"
echo "$PWD/$app"
