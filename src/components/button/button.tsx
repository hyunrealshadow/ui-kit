import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { Spinner } from "../spinner/spinner.js"

/*
 * Every variant has the same states, each one step of its scale (see the
 * token notes in styles/tokens.css), after Primer and Radix Themes:
 *   rest → hover → pressed (active) ; open = hover, kept while a popup the
 *   button opened is showing ; focus-visible ring ; disabled at half
 *   opacity with a not-allowed cursor ; loading: a spinner in place of the
 *   leading icon, clicks blocked, full opacity, a progress cursor, unless the
 *   caller disabled the button as well, which keeps the disabled look. The
 *   leading icon is the svg the button starts with, before any text, or one
 *   marked data-icon="inline-start"; callers need not mark or swap it.
 *
 * Hover, pressed and open are guarded with not-disabled / not-data-disabled /
 * not-aria-disabled: a disabled button keeps receiving the pointer (so the
 * not-allowed cursor shows) and must not light up under it. Base UI marks a
 * disabled button with any of the three, depending on the element rendered.
 *
 * Pages pick a variant and size and never restyle a state.
 */
const buttonRecipe = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-loading:not-data-[loading=disabled]:cursor-progress data-loading:not-data-[loading=disabled]:disabled:opacity-100 data-loading:not-data-[loading=disabled]:data-disabled:opacity-100 data-loading:not-data-[loading=disabled]:aria-disabled:opacity-100 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-loading:[&>svg[data-button-leading]]:hidden data-loading:[&_[data-icon=inline-start]]:hidden",
  {
    variants: {
      variant: {
        // Filled variants, and ghost once hovered or open, draw their fill under the
        // transparent border (bg-clip-border):
        // clipped to the padding box it would be 2px smaller than an outline button,
        // and painting the border the same color leaves an antialiasing seam.
        // The primary fill decides by token (--primary-edge, --primary-clip): a
        // near-white one on dark looks larger than it is, so there it takes the
        // outline button's border and keeps inside it.
        default:
          "border-primary-edge bg-primary clip-primary text-primary-foreground not-disabled:not-data-disabled:not-aria-disabled:hover:bg-primary-hover not-disabled:not-data-disabled:not-aria-disabled:active:bg-primary-active not-disabled:not-data-disabled:not-aria-disabled:open:bg-primary-hover",
        secondary:
          "bg-secondary bg-clip-border text-secondary-foreground not-disabled:not-data-disabled:not-aria-disabled:hover:bg-secondary-hover not-disabled:not-data-disabled:not-aria-disabled:active:bg-secondary-active not-disabled:not-data-disabled:not-aria-disabled:open:bg-secondary-hover",
        outline:
          "border-border bg-background bg-clip-padding text-foreground shadow-xs not-disabled:not-data-disabled:not-aria-disabled:hover:bg-surface-hover not-disabled:not-data-disabled:not-aria-disabled:active:bg-surface-active not-disabled:not-data-disabled:not-aria-disabled:open:bg-surface-hover dark:border-input dark:bg-input/30 dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-surface-hover dark:not-disabled:not-data-disabled:not-aria-disabled:active:bg-surface-active dark:not-disabled:not-data-disabled:not-aria-disabled:open:bg-surface-hover",
        ghost:
          "bg-clip-border text-foreground not-disabled:not-data-disabled:not-aria-disabled:hover:bg-secondary not-disabled:not-data-disabled:not-aria-disabled:active:bg-secondary-hover not-disabled:not-data-disabled:not-aria-disabled:open:bg-secondary",
        destructive:
          "bg-destructive-subtle bg-clip-border text-destructive not-disabled:not-data-disabled:not-aria-disabled:hover:bg-destructive-subtle-hover not-disabled:not-data-disabled:not-aria-disabled:active:bg-destructive-subtle-active not-disabled:not-data-disabled:not-aria-disabled:open:bg-destructive-subtle-hover focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        link: "text-link link-underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
        lg: "h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-9",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md",
        "icon-lg": "size-10",
      },
    },
    compoundVariants: [
      // A link sits in running text: no box of its own, whatever the size.
      // It flows as text, so its words keep the line's baseline and an icon
      // sits on that line as a glyph would. A border or ring would press on
      // the neighbouring characters, so focus lays the ghost button's hover
      // tint behind the link instead and draws its underline at full
      // strength; the tint's padding is taken back by a negative margin, so
      // the line does not move. Invalid turns the text red, the tint too.
      // The icon's margin is its only gap, so a caller that makes the link
      // flex (e.g. to centre it) gets the same spacing, not margin plus gap.
      {
        variant: "link",
        className:
          "-mx-1 -my-0.5 inline-block h-auto gap-0 rounded-sm px-1 py-0.5 has-data-[icon]:px-1 has-data-[icon=inline-end]:px-1 has-data-[icon=inline-start]:px-1 [&>svg]:inline-block [&>svg]:me-1 [&>svg]:align-[-3px] [&>svg:not(:first-child)]:ms-1 [&>svg:not(:first-child)]:me-0 focus-visible:border-transparent focus-visible:bg-secondary focus-visible:ring-0 focus-visible:decoration-current aria-invalid:border-transparent aria-invalid:ring-0 aria-invalid:text-destructive dark:aria-invalid:border-transparent dark:aria-invalid:ring-0 focus-visible:aria-invalid:bg-destructive-subtle",
      },
      // An icon button shows only the spinner while loading.
      {
        size: ["icon", "icon-xs", "icon-sm", "icon-lg"],
        className: "data-loading:[&>svg:not([data-slot=button-spinner])]:hidden",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

type LeadingProps = { "data-button-leading"?: string }

/**
 * Marks the element a button starts with, so loading can put the spinner in
 * its place. Only an svg is hidden: text first means no leading icon, and a
 * trailing icon is never the first child. A leading fragment is searched too.
 */
function markLeading(children: ReactNode): ReactNode {
  const items = Children.toArray(children)
  const [first, ...rest] = items
  if (!isValidElement<{ children?: ReactNode }>(first)) return items
  const marked =
    first.type === Fragment
      ? cloneElement(first, undefined, markLeading(first.props.children))
      : cloneElement(first as ReactElement<LeadingProps>, { "data-button-leading": "" })
  return [marked, ...rest]
}

// Merged here so links styled as buttons resolve conflicting utilities
// (e.g. border-transparent vs border-border) exactly as Button does.
function buttonVariants(props?: Parameters<typeof buttonRecipe>[0]) {
  return cn(buttonRecipe(props))
}

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonRecipe> & {
    /** Work started by this button is running: shows a spinner and blocks clicks. */
    loading?: boolean
  }

function Button({
  className,
  variant = "default",
  size = "default",
  disabled = false,
  loading = false,
  "aria-busy": ariaBusy,
  children,
  ...props
}: ButtonProps) {
  // A caller may mark the button busy itself; that blocks it like `loading`.
  const isBusy = loading || ariaBusy === true || ariaBusy === "true"
  return (
    <ButtonPrimitive
      data-slot="button"
      // "disabled" when the caller disabled it too: it keeps the disabled look.
      data-loading={isBusy ? (disabled ? "disabled" : "") : undefined}
      aria-busy={ariaBusy ?? (loading || undefined)}
      disabled={disabled || isBusy}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {isBusy && <Spinner data-slot="button-spinner" role="presentation" aria-hidden aria-label={undefined} />}
      {markLeading(children)}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
export type { ButtonProps }
