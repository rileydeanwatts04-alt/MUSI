// Runs before every build. The site and the installed apps compare these to know when something newer is live.
const fs = require("fs"), build = Date.now();
const version = fs.readFileSync("lib/patches.ts", "utf8").match(/version: "([^"]+)"/)[1];
fs.writeFileSync("public/version.json", JSON.stringify({ app: "musi", version, build }));
fs.writeFileSync("lib/build.ts", `// Written by scripts/version.js\nexport const BUILD = ${build};\n`);
