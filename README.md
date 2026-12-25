# @unrealshadow/ui-kit

shadcn/ui (base-vega, Base UI) components shared by identity, acme-manager and
later projects. Merged from both: identity's cursor and disabled-state fixes,
acme-manager's state colour system (hover / pressed / selected / subtle fills).

## Install

```sh
pnpm add @unrealshadow/ui-kit @base-ui/react date-fns @date-fns/tz
```

Install `date-fns` and `@date-fns/tz` in the app even if it does not use
them: they are optional peers of `@base-ui/react`, and this library has
them. Without them in the app, pnpm makes two copies of `@base-ui/react`
(one for the app, one for the library), whose React contexts do not meet:
an app's `Combobox` around a library `ComboboxTrigger` then fails with
"ComboboxRootContext is missing".

## Use

```css
/* app.css */
@import "@unrealshadow/ui-kit/styles.css";
```

```tsx
import { Button } from "@unrealshadow/ui-kit/components/button"
import { UiLabelsProvider } from "@unrealshadow/ui-kit/lib/labels"

// Once, near the root: the text the components show on their own.
<UiLabelsProvider labels={{ close: t("common.close"), loading: t("common.loading") }}>
```

Dark mode follows a `.dark` class on `<html>`.

## Text and i18n

The library has no i18n dependency. The few texts the components show or
announce on their own (close buttons, loading, empty table, sort tooltip,
sidebar) default to English and are overridden at two levels:

1. For the whole app, by `UiLabelsProvider`, filled from the app's own i18n
   (`UiLabels` in `src/lib/labels.tsx` lists every key):

   ```tsx
   // react-i18next
   const { t } = useTranslation()
   const labels = useMemo(() => ({
     close: t("common.close"),
     tableEmpty: t("table.empty"),
     sortBy: (column: string) => t("table.sortBy", { column }),
   }), [t])

   // react-intl
   const intl = useIntl()
   const labels = useMemo(() => ({
     close: intl.formatMessage({ id: "close" }),
     sortBy: (column: string) => intl.formatMessage({ id: "sortBy" }, { column }),
   }), [intl])

   <UiLabelsProvider labels={labels}>…</UiLabelsProvider>
   ```

   Keys left out keep their default; providers can nest, an inner one
   overriding only the keys it gives.

2. For one component, by a prop: `closeLabel` (Dialog, DialogFooter, Sheet),
   `emptyState` and `loadingLabel` (DataTable), `aria-label` (Spinner,
   Breadcrumb).

Peer dependencies: `react`, `react-dom`, `@base-ui/react`, `lucide-react`,
`sonner`, `tailwindcss` (v4).

## Theming

The library ships no brand colour: by default everything is neutral. An app
sets its theme in its own CSS, after the import:

```css
:root {
  --primary: oklch(0.488 0.243 264.376);
  --primary-foreground: oklch(0.97 0.014 254.604);
}
.dark {
  --primary: oklch(0.546 0.245 262.881);
  --primary-text: oklch(0.707 0.165 254.624); /* brand as text, lighter on dark */
  --primary-edge: transparent; /* the border below is for a near-white primary */
  --primary-clip: border-box;
}
```

Setting `--primary` is enough: hover, pressed, selected, list-highlight, focus
ring and sidebar colours are derived from it. Links are the exception: `--link`
is blue whatever the brand, so they stand out in a neutral theme. A coloured
brand can take them over with `--link: var(--primary-text)`. Any derived token
can still be overridden on its own. `src/styles/tokens.css` lists all tokens,
which ones are inputs and which are derived. The library declares them on
`:where(:root)`, so a plain `:root` / `.dark` rule in the app always wins. Set
them on `<html>`, not on a nested element: derived tokens are computed there.

On dark, the neutral primary is near-white, and a light shape on a dark ground
looks larger than it is. Its button therefore wears the outline button's border
(`--primary-edge`) with the fill kept inside it (`--primary-clip`), so the two
look the same size side by side. A coloured primary does not need this; turn it
off as above.

Further up, in order of reach:

- `className` on any component (merged with `cn`, so it replaces conflicting
  utilities);
- `buttonVariants(...)` and the other exported `cva` variants, to style a
  link or another element like a component;
- `tokens.css` alone for pages that are not React (e.g. a server-rendered
  error page): `@import "@unrealshadow/ui-kit/styles/tokens.css"`.

## Smaller CSS

`styles.css` generates the classes of every component (about 20 kB gzip). To
generate only those an app uses, import the core and one sources file per
component used. Each sources file also covers the components it uses (Dialog
brings Button and ScrollArea):

```css
@import "@unrealshadow/ui-kit/styles/core.css";
@import "@unrealshadow/ui-kit/sources/button.css";
@import "@unrealshadow/ui-kit/sources/dialog.css";
```

A component left out renders unstyled, so add its sources line together with
its first import. JavaScript needs nothing: one module per component and
`sideEffects` limited to CSS, so the bundler drops what is not imported.

## Rules the components follow

- **Disabled controls stay under the pointer**, show `cursor: not-allowed`,
  and guard their hover / pressed / open styles with
  `not-disabled:not-data-disabled:not-aria-disabled:`. Do not use
  `pointer-events-none` for disabled (the cursor would not show). Exception:
  sidebar links, where an `<a aria-disabled>` must not navigate.
- **Loading** (`loading` or `aria-busy` on Button): spinner in place of the
  leading icon, clicks blocked, full opacity, `cursor: progress`. Loading and
  `disabled` together keep the disabled look (half opacity, not-allowed). The button
  finds the leading icon itself (the `svg` it starts with); callers do not
  hide or swap it.
- **Cursors** for ARIA widgets, labels of choice controls and native inputs
  are set in `src/styles/base.css`, in the base layer so a utility can
  override them.
- **Links** take the link colour (`--link`), through `Link`. On its own (table
  cell, detail field, chip) a link is underlined on hover only; within a
  sentence (`variant="inline"`) always, as colour alone does not set it apart
  for everyone. Breadcrumbs, sidebar and tabs do not use the link colour:
  their place already says they can be clicked. A badge states a status or
  category and is not a link: show the link as plain text, with an icon if its
  kind needs telling.
  A focused link button gets the ghost hover tint behind it instead of a
  ring, which would press on the neighbouring characters.
- **Notifications** of an operation's outcome go through `flash` and one
  `<Flashbar />` at the top of the content, not a corner toast. One line
  each; several fold under the newest. A success closes after 5 s, a warning
  or an error stays until closed. A long message is cut after two lines
  and opens on demand.
- **States** use the derived tokens (`bg-selected`, `hover:bg-surface-hover`,
  `bg-destructive-subtle`…), never an ad-hoc opacity of `--primary`.

## Develop

```sh
pnpm install
pnpm typecheck
pnpm build            # dist/: JS + .d.ts per module, styles, sources/*.css
```

Adding a shadcn component:

```sh
pnpm dlx shadcn@latest add <name>   # writes src/components/<name>.tsx
pnpm fix-imports                    # moves it to <name>/, fixes its imports
```

Then apply the rules above to it (disabled cursor, tokens, labels instead of
hard-coded text). `pnpm sync:shadcn-css` refreshes the vendored
`src/styles/shadcn.css` after upgrading the `shadcn` dev dependency.

## Release

Published to npm from your machine (`npm login` first):

```sh
pnpm version patch          # or minor / major: bumps package.json, commits, tags v…
pnpm publish                # builds (prepublishOnly) and publishes
git push --follow-tags
```

CI (`.github/workflows/ci.yml`) typechecks and builds every push and pull
request; it does not publish.
