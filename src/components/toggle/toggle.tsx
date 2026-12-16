"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const toggleVariants = cva(
  "group/toggle inline-flex items-center justify-center gap-1 rounded-md text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:text-primary-text dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // As ghost and outline buttons; pressed takes the selected tint,
        // which hover and press deepen one step each.
        default:
          "bg-transparent text-foreground not-disabled:not-data-disabled:not-aria-disabled:hover:bg-secondary not-disabled:not-data-disabled:not-aria-disabled:hover:text-foreground not-disabled:not-data-disabled:not-aria-disabled:active:bg-secondary-hover aria-pressed:bg-selected not-disabled:not-data-disabled:not-aria-disabled:aria-pressed:hover:bg-selected-hover not-disabled:not-data-disabled:not-aria-disabled:aria-pressed:active:bg-selected-hover",
        outline:
          "border border-border bg-background text-foreground shadow-xs not-disabled:not-data-disabled:not-aria-disabled:hover:bg-surface-hover not-disabled:not-data-disabled:not-aria-disabled:active:bg-surface-active aria-pressed:border-selected-border aria-pressed:bg-selected not-disabled:not-data-disabled:not-aria-disabled:aria-pressed:hover:bg-selected-hover not-disabled:not-data-disabled:not-aria-disabled:aria-pressed:active:bg-selected-hover dark:border-input dark:bg-input/30 dark:not-disabled:not-data-disabled:not-aria-disabled:hover:bg-surface-hover dark:aria-pressed:bg-selected",
      },
      size: {
        default:
          "h-9 min-w-9 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        sm: "h-8 min-w-8 px-2.5 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
        lg: "h-10 min-w-10 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
