// Refreshes src/styles/shadcn.css from the installed shadcn package (a dev
// dependency), so consumers of this library do not need the shadcn CLI.
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const { version } = require("shadcn/package.json")
const css = readFileSync(require.resolve("shadcn/tailwind.css"), "utf8")
writeFileSync(
  new URL("../src/styles/shadcn.css", import.meta.url),
  `/* Vendored from shadcn/tailwind.css (${version}) by scripts/sync-shadcn-css.mjs: do not edit.\n   Consumers then need no dependency on the shadcn CLI package. */\n${css}`
)
console.log(`src/styles/shadcn.css <- shadcn ${version}`)
