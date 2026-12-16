// Puts src/components in the layout this package ships, and is safe to run
// any time (it is a no-op on a tidy tree). Run it after `shadcn add`, which
// writes src/components/<name>.tsx with "@/…" imports:
//   - moves each flat src/components/<name>.tsx to <name>/<name>.tsx with an
//     index.ts, one directory per component: Tailwind can then generate the
//     classes of only the components an app uses (see README, "Smaller CSS");
//   - turns "@/components/…", "@/lib/…" and "@/hooks/…" imports into relative
//     ones with a ".js" extension (strict ESM resolvers such as webpack need it).
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs"

const src = new URL("../src/", import.meta.url)
const components = new URL("components/", src)

for (const entry of readdirSync(components)) {
  const match = /^([\w-]+)\.tsx$/.exec(entry)
  if (!match) continue
  const name = match[1]
  mkdirSync(new URL(`${name}/`, components), { recursive: true })
  renameSync(new URL(entry, components), new URL(`${name}/${name}.tsx`, components))
  console.log(`moved components/${entry} -> components/${name}/${name}.tsx`)
}

const componentNames = readdirSync(components).filter((n) => statSync(new URL(n, components)).isDirectory())
for (const name of componentNames) {
  const index = new URL(`${name}/index.ts`, components)
  if (!existsSync(index)) writeFileSync(index, `export * from "./${name}.js"\n`)
}

/** Rewrites the imports of one file; `inComponent`: the file is src/components/<name>/<file>. */
function rewrite(file, inComponent) {
  const up = inComponent ? "../../" : "../"
  const here = new URL(".", file)
  const before = readFileSync(file, "utf8")
  const after = before
    .replace(/(["'])@\/lib\/utils\1/g, '"cn"')
    .replace(/(["'])@\/components(?:\/ui)?\/([\w-]+)\1/g, (_, _q, mod) =>
      JSON.stringify(inComponent ? `../${mod}/${mod}.js` : `${up}components/${mod}/${mod}.js`))
    .replace(/(["'])@\/(hooks|lib)\/([\w-]+)\1/g, (_, _q, kind, mod) => JSON.stringify(`${up}${kind}/${mod}.js`))
    // "./x": a file next to this one, or (before the move) a sibling component.
    .replace(/(from\s+)(["'])\.\/([\w-]+?)(?:\.js)?\2/g, (_, from, q, mod) => {
      const local = existsSync(new URL(`${mod}.tsx`, here)) || existsSync(new URL(`${mod}.ts`, here))
      const target = local || !inComponent ? `./${mod}.js` : `../${mod}/${mod}.js`
      return `${from}${q}${target}${q}`
    })
    // "../hooks/x" or "../lib/x" written for the flat layout.
    .replace(/(from\s+)(["'])\.\.\/(hooks|lib)\/([\w-]+?)(?:\.js)?\2/g, (_, from, q, kind, mod) =>
      `${from}${q}${up}${kind}/${mod}.js${q}`)
  if (after !== before) {
    writeFileSync(file, after)
    console.log(`fixed imports in ${file.pathname.slice(src.pathname.length)}`)
  }
}

for (const name of componentNames) {
  for (const f of readdirSync(new URL(`${name}/`, components))) {
    if (/\.tsx?$/.test(f) && f !== "index.ts") rewrite(new URL(`${name}/${f}`, components), true)
  }
}
for (const dir of ["hooks", "lib"]) {
  for (const f of readdirSync(new URL(`${dir}/`, src))) {
    if (/\.tsx?$/.test(f)) rewrite(new URL(`${dir}/${f}`, src), false)
  }
}
