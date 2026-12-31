#!/bin/bash
# Builds the files that go inside the desktop app, into ./out
set -e; cd "$(dirname "$0")/.."
trap '[ -f .config.keep ] && mv .config.keep next.config.js || rm -f next.config.js; rm -rf .hold && true' EXIT
[ -f next.config.js ] && mv next.config.js .config.keep
echo 'module.exports = { output: "export", trailingSlash: true };' > next.config.js
rm -rf out .next; npm run build
