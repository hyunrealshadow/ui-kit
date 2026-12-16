"use client"

import type { ReactNode } from "react"
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cn } from "cn"

/*
 * Tabs switch between sections of a page, after Primer's UnderlineNav and
 * Radix Themes' Tabs: plain text on a rule across the content, the current
 * one in full-strength text over a 2px brand line. To filter a list, use
 * FilterSelect instead. Pages never restyle a tab.
 */
function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    />
  )
}

/**
 * The row of tabs, ruled across the content. `actions` sit at its right end:
 * what can be done in the current tab, such as adding to its list.
 */
function TabsList({
  className,
  actions,
  ...props
}: TabsPrimitive.List.Props & { actions?: ReactNode }) {
  return (
    <div data-slot="tabs-bar" className="flex min-h-11 items-end gap-3 border-b">
      <TabsPrimitive.List
        data-slot="tabs-list"
        className={cn("-mb-px flex min-w-0 items-end gap-6 overflow-x-auto", className)}
        {...props}
      />
      {actions && <div className="ml-auto flex shrink-0 items-center gap-2 pb-2">{actions}</div>}
    </div>
  )
}

function TabsTrigger({
  className,
  count,
  children,
  ...props
}: TabsPrimitive.Tab.Props & {
  /** How many items the tab holds; shown after its label. */
  count?: number
}) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 border-transparent text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none",
        "not-disabled:not-data-disabled:not-aria-disabled:hover:text-foreground not-disabled:not-data-disabled:not-aria-disabled:hover:border-border",
        "data-active:border-primary-text data-active:text-foreground not-disabled:not-data-disabled:not-aria-disabled:data-active:hover:border-primary-text",
        "focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50",
        "disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      {count != null && count > 0 && (
        <span className="rounded-full bg-secondary px-1.5 text-xs leading-5 font-medium text-muted-foreground tabular-nums">
          {count}
        </span>
      )}
    </TabsPrimitive.Tab>
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
