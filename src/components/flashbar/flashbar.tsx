import * as React from "react"
import { cva } from "class-variance-authority"
import { cn } from "cn"
import { ChevronDownIcon, CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon, XIcon } from "lucide-react"

import { useUiLabels } from "../../lib/labels.js"
import { Button } from "../button/button.js"

/*
 * Page notifications, after the flashbar of cloud consoles: the outcome of an
 * operation shows at the top of the content, above the page it changed, not in
 * a corner. Pages call `flash.success(...)` and friends; one <Flashbar /> in
 * the app shell renders them.
 *
 * A notification is one line: icon, title, then its description, wrapping
 * only when it must. A long one, such as a raw server error, is cut after
 * two lines; a button opens the rest, which scrolls within a limited height
 * so it never pushes the page out of view. Several stack into one: the
 * newest shows, and a count beside its close button opens the rest, about
 * five at a time before the list scrolls.
 *
 * A success closes itself after a few seconds; a warning or an error stays
 * until it is closed, as it may ask for something to be done. A timer runs in
 * the store, so a notification folded under the newest still closes on time,
 * and stops while the pointer or focus is on the flashbar. The same
 * notification raised again replaces the one showing rather than stacking a
 * copy.
 */

type FlashType = "success" | "info" | "warning" | "error"

interface FlashAction {
  label: React.ReactNode
  onClick: () => void
}

interface FlashOptions {
  /** Replaces the notification with this id, if one is showing. */
  id?: string
  description?: React.ReactNode
  action?: FlashAction
  /** Milliseconds before it closes; Infinity keeps it. Success and info: 5000, others: Infinity. */
  duration?: number
}

interface FlashItem extends FlashOptions {
  id: string
  type: FlashType
  title: React.ReactNode
  /** Changes when the item is raised again. */
  raised: number
}

const defaultDuration: Record<FlashType, number> = {
  success: 5000,
  info: 5000,
  warning: Infinity,
  error: Infinity,
}

let items: FlashItem[] = []
let raised = 0
let held = false
const listeners = new Set<() => void>()
const timers = new Map<string, { remaining: number; started: number; handle?: number }>()

function emit(next: FlashItem[]) {
  items = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function startTimer(id: string) {
  const timer = timers.get(id)
  if (!timer || held || timer.handle !== undefined) return
  timer.started = Date.now()
  timer.handle = window.setTimeout(() => remove(id), timer.remaining)
}

function stopTimer(id: string) {
  const timer = timers.get(id)
  if (!timer || timer.handle === undefined) return
  window.clearTimeout(timer.handle)
  timer.handle = undefined
  timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.started))
}

function remove(id: string) {
  stopTimer(id)
  timers.delete(id)
  emit(items.filter((item) => item.id !== id))
}

function textOf(node: React.ReactNode): string | undefined {
  return typeof node === "string" || typeof node === "number" ? String(node) : undefined
}

function show(type: FlashType, title: React.ReactNode, options: FlashOptions = {}): string {
  const titleText = textOf(title)
  const description = options.description === undefined ? "" : textOf(options.description)
  raised += 1
  // Plain-text notifications are their own key, so a repeat replaces the first.
  const id =
    options.id ??
    (titleText !== undefined && description !== undefined
      ? `${type}\u0000${titleText}\u0000${description}`
      : `flash-${raised}`)
  stopTimer(id)
  timers.delete(id)
  const duration = options.duration ?? defaultDuration[type]
  if (Number.isFinite(duration)) {
    timers.set(id, { remaining: duration, started: 0 })
    startTimer(id)
  }
  emit([{ ...options, id, type, title, raised }, ...items.filter((item) => item.id !== id)])
  return id
}

/** Stops every timer while the reader is on the flashbar, and starts them again after. */
function hold(next: boolean) {
  if (held === next) return
  held = next
  for (const id of timers.keys()) (next ? stopTimer : startTimer)(id)
}

const flash = {
  success: (title: React.ReactNode, options?: FlashOptions) => show("success", title, options),
  info: (title: React.ReactNode, options?: FlashOptions) => show("info", title, options),
  warning: (title: React.ReactNode, options?: FlashOptions) => show("warning", title, options),
  error: (title: React.ReactNode, options?: FlashOptions) => show("error", title, options),
  /** Closes one notification, or all of them without an id. */
  dismiss(id?: string) {
    if (id !== undefined) return remove(id)
    for (const key of [...timers.keys()]) stopTimer(key)
    timers.clear()
    emit([])
  },
}

function useFlashes(): FlashItem[] {
  return React.useSyncExternalStore(subscribe, () => items, () => items)
}

// The tints of the alert of the same state, laid on the page colour: the bar
// floats over content as the page scrolls, and a bare tint would let it show.
const flashVariants = cva(
  "flex items-start gap-2.5 rounded-lg border bg-background bg-[linear-gradient(var(--flash-tint),var(--flash-tint))] py-1 pr-1 pl-3 text-sm shadow-xs animate-in fade-in-0 slide-in-from-top-1",
  {
    variants: {
      type: {
        success: "border-success/30 text-success [--flash-tint:var(--success-subtle)]",
        info: "border-primary-text/25 text-primary-text [--flash-tint:var(--selected)]",
        warning: "border-warning/30 text-warning-text [--flash-tint:var(--warning-subtle)]",
        error: "border-destructive/25 text-destructive [--flash-tint:var(--destructive-subtle)]",
      },
    },
  }
)

const icons: Record<FlashType, typeof InfoIcon> = {
  success: CircleCheckIcon,
  info: InfoIcon,
  warning: TriangleAlertIcon,
  error: OctagonXIcon,
}

/** The text of a notification, cut after two lines with a button to open the rest. */
function FlashMessage({ item }: { item: FlashItem }) {
  const labels = useUiLabels()
  const textRef = React.useRef<HTMLParagraphElement>(null)
  const textId = React.useId()
  const [open, setOpen] = React.useState(false)
  const [overflows, setOverflows] = React.useState(false)

  // Only the cut text can tell whether it overflows; once open, keep the button.
  React.useLayoutEffect(() => {
    const text = textRef.current
    if (!text || open) return
    const measure = () => setOverflows(text.scrollHeight > text.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(text)
    return () => observer.disconnect()
  }, [open, item.title, item.description])

  return (
    <div className="min-w-0 flex-1 py-1.5 leading-5">
      <p
        ref={textRef}
        id={textId}
        // Open, it may scroll: let the keyboard reach it.
        tabIndex={open ? 0 : undefined}
        className={cn(
          "wrap-anywhere",
          open
            ? // Seven lines and a half: the cut line shows that there is more to scroll.
              "max-h-37.5 overflow-y-auto overscroll-contain rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-current/40"
            : "line-clamp-2"
        )}
      >
        <span data-slot="flash-title" className="font-medium">
          {item.title}
        </span>
        {item.description ? (
          <span data-slot="flash-description" className="ms-2 text-foreground/80">
            {item.description}
          </span>
        ) : null}
      </p>
      {overflows ? (
        <Button
          variant="ghost"
          size="xs"
          className="mt-1 -ml-2 text-current"
          aria-expanded={open}
          aria-controls={textId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? labels.showLess : labels.showMore}
        </Button>
      ) : null}
    </div>
  )
}

function Flash({ item, toggle }: { item: FlashItem; toggle?: React.ReactNode }) {
  const labels = useUiLabels()
  const Icon = icons[item.type]
  const urgent = item.type === "warning" || item.type === "error"
  return (
    <div data-slot="flash" data-type={item.type} role={urgent ? "alert" : "status"} className={flashVariants({ type: item.type })}>
      <Icon aria-hidden="true" className="mt-2 size-4 shrink-0" />
      <FlashMessage item={item} />
      <div className="flex shrink-0 items-center gap-0.5">
        {item.action ? (
          <Button
            variant="outline"
            size="xs"
            className="me-1"
            onClick={() => {
              item.action?.onClick()
              remove(item.id)
            }}
          >
            {item.action.label}
          </Button>
        ) : null}
        {toggle}
        <Button variant="ghost" size="icon-sm" className="text-current" aria-label={labels.close} onClick={() => remove(item.id)}>
          <XIcon />
        </Button>
      </div>
    </div>
  )
}

/** Renders the notifications raised with `flash`; mount one where page content starts. */
function Flashbar({ className, ...props }: React.ComponentProps<"section">) {
  const labels = useUiLabels()
  const current = useFlashes()
  const [expanded, setExpanded] = React.useState(false)
  const stacked = current.length > 1
  const listId = React.useId()

  React.useEffect(() => {
    if (!stacked) setExpanded(false)
  }, [stacked])
  React.useEffect(() => () => hold(false), [])

  const toggle = stacked ? (
    <Button
      variant="ghost"
      size="xs"
      className="gap-0.5 px-1.5 text-current tabular-nums"
      aria-expanded={expanded}
      aria-controls={listId}
      aria-label={expanded ? labels.notificationsCollapse : labels.notificationsExpand(current.length)}
      onClick={() => setExpanded((value) => !value)}
    >
      +{current.length - 1}
      <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
    </Button>
  ) : undefined

  const [newest, ...rest] = current
  if (!newest) return null
  return (
    <section
      data-slot="flashbar"
      aria-label={labels.notifications}
      className={cn("flex flex-col", className)}
      onPointerEnter={() => hold(true)}
      onPointerLeave={() => hold(false)}
      onFocus={() => hold(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hold(false)
      }}
      {...props}
    >
      <Flash key={`${newest.id}:${newest.raised}`} item={newest} toggle={toggle} />
      <div id={listId} hidden={!expanded} className="mt-1.5 flex max-h-64 flex-col gap-1.5 overflow-y-auto *:shrink-0">
        {expanded ? rest.map((item) => <Flash key={`${item.id}:${item.raised}`} item={item} />) : null}
      </div>
    </section>
  )
}

export { Flashbar, flash, useFlashes }
export type { FlashAction, FlashItem, FlashOptions, FlashType }
