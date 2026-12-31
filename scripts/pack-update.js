// Packs the exported app (folder given as the first argument) into one .musi update file.
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = process.argv[2], to = process.argv[3], files = {};
(function walk(dir) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else files[path.relative(root, p).split(path.sep).join("/")] = fs.readFileSync(p).toString("base64"); } })(root);
const { version, build } = JSON.parse(fs.readFileSync(path.join(root, "version.json"), "utf8"));
fs.writeFileSync(to, zlib.gzipSync(JSON.stringify({ app: "musi", version, build, files }), { level: 9 }));
