import * as React from "react"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react"
import { cn } from "cn"

import { useUiLabels } from "../../lib/labels.js"
import { Skeleton } from "../skeleton/skeleton.js"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "../table/table.js"

/*
 * A bordered table with sortable headers, in two ways of use:
 *
 *   Rows from items: pass `items` and give each column a `render`. The table
 *   renders the rows, the empty state and (with `onRowClick`) clickable rows.
 *
 *     <DataTable label="证书" columns={columns} items={items} sort={sort} onSortChange={setSort} />
 *
 *   Rows by hand: leave `items` out and write the body, for rows that need
 *   more than one cell per column (an expanded detail row, a row of actions).
 *
 *     <DataTable label="账户" columns={columns}>
 *       <DataTable.Body items={items} emptyState="…">
 *         {(item) => (
 *           <DataTable.Row key={item.id}>
 *             {(column) => <DataTable.Cell key={column.id}>{column.render?.(item)}</DataTable.Cell>}
 *           </DataTable.Row>
 *         )}
 *       </DataTable.Body>
 *     </DataTable>
 *
 * Both share the header, sorting, the loading skeleton and the empty state.
 */

export interface DataTableColumn<T = never> {
  id: string
  label: React.ReactNode
  /** The column that names the row (announced as its header by screen readers). */
  primary?: boolean
  /** Clicking the header sorts by this column. */
  sortable?: boolean
  /** What `sort.column` holds for this column, when it differs from `id` (e.g. a server order field). */
  sortKey?: string
  headClassName?: string
  className?: string
  /** The cell of an item. Needed when the table renders its rows from `items`. */
  render?: (item: T) => React.ReactNode
}

export interface DataTableSort {
  column: string
  direction: "ascending" | "descending"
}

interface DataTableProps<T> {
  /** Accessible name of the table. */
  label: string
  columns: readonly DataTableColumn<T>[]
  /** Rows from items: each cell is its column's `render`. Leave out to write the body by hand. */
  items?: readonly T[]
  /** The body, when `items` is left out. */
  children?: React.ReactNode
  /** Opens a row's own page when the row is clicked; clicks on a control in the row, or selecting text, do not. */
  onRowClick?: (item: T) => void
  sort?: DataTableSort
  onSortChange?: (sort: DataTableSort | undefined) => void
  /**
   * Headers cycle ascending → descending → unsorted (`onSortChange(undefined)`),
   * back to the default order. Without it they toggle ascending ↔ descending.
   */
  clearableSort?: boolean
  /** First load: skeleton rows, the columns keeping the widths they had. */
  loading?: boolean
  loadingRows?: number
  /** Announced while loading; overrides the `tableLoading` label of `UiLabelsProvider`. */
  loadingLabel?: string
  /** The next page or order is loading: the rows shown stay, dimmed. */
  busy?: boolean
  /** Shown in place of the rows when there are none; overrides the `tableEmpty` label. */
  emptyState?: React.ReactNode
  density?: "comfortable" | "compact"
  /** Let cells wrap instead of keeping to one line. */
  wrap?: boolean
  minWidth?: React.CSSProperties["minWidth"]
  /** Scrolls the body under a sticky header past this height. */
  maxHeight?: React.CSSProperties["maxHeight"]
  className?: string
}

interface TableContextValue {
  columns: readonly DataTableColumn<never>[]
  emptyState?: React.ReactNode
}

const TableContext = React.createContext<TableContextValue>({ columns: [] })
/** The next page or order is loading: DataTable.Body dims its rows. */
const BusyContext = React.createContext(false)

const cellDensity =
  "group-data-[density=compact]/data-table:px-2 group-data-[density=compact]/data-table:py-1.5 group-data-[wrap]/data-table:whitespace-normal"

interface Measured {
  tableWidth?: number
  bodyHeight?: number
  columnWidths: Record<string, number>
}

function sameMeasured(a: Measured, b: Measured) {
  if (a.tableWidth !== b.tableWidth || a.bodyHeight !== b.bodyHeight) return false
  const keys = Object.keys(b.columnWidths)
  return (
    keys.length === Object.keys(a.columnWidths).length &&
    keys.every((key) => a.columnWidths[key] === b.columnWidths[key])
  )
}

/**
 * Widths of the table, its body and each column while rows are shown, so the
 * skeleton that replaces them keeps the same layout instead of jumping.
 */
function useMeasuredLayout(table: React.RefObject<HTMLTableElement | null>, loading: boolean, columnCount: number) {
  const [measured, setMeasured] = React.useState<Measured>({ columnWidths: {} })
  React.useEffect(() => {
    const element = table.current
    if (loading || !element) return
    const measure = () => {
      const columnWidths: Record<string, number> = {}
      for (const head of element.querySelectorAll<HTMLElement>("thead th[data-column]")) {
        columnWidths[head.dataset.column!] = head.getBoundingClientRect().width
      }
      setMeasured((previous) => {
        const next: Measured = {
          tableWidth: element.getBoundingClientRect().width || previous.tableWidth,
          bodyHeight: element.querySelector("tbody")?.getBoundingClientRect().height || previous.bodyHeight,
          columnWidths,
        }
        return sameMeasured(previous, next) ? previous : next
      })
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [table, loading, columnCount])
  return measured
}

/** A plain click on the row itself: not on a control in it or a dialog it opened, nor selecting text. */
function isRowClick(event: React.MouseEvent<HTMLElement>) {
  const target = event.target as Element
  return (
    event.currentTarget.contains(target) &&
    !target.closest("a, button, input, select, textarea, label, [role=switch], [role=checkbox], [role=combobox]") &&
    !window.getSelection()?.toString()
  )
}

function DataTableRoot<T extends { id: string | number }>({
  label,
  columns,
  items,
  children,
  onRowClick,
  sort,
  onSortChange,
  clearableSort = false,
  loading = false,
  loadingRows = 5,
  loadingLabel,
  busy = false,
  emptyState,
  density = "comfortable",
  wrap = false,
  minWidth,
  maxHeight,
  className,
}: DataTableProps<T>) {
  const labels = useUiLabels()
  const table = React.useRef<HTMLTableElement>(null)
  const measured = useMeasuredLayout(table, loading, columns.length)
  const bounded = maxHeight !== undefined

  const sortKey = (column: DataTableColumn<T>) => column.sortKey ?? column.id

  function toggleSort(key: string) {
    if (!onSortChange || loading) return
    if (sort?.column !== key) onSortChange({ column: key, direction: "ascending" })
    else if (sort.direction === "ascending") onSortChange({ column: key, direction: "descending" })
    else onSortChange(clearableSort ? undefined : { column: key, direction: "ascending" })
  }

  const context = React.useMemo<TableContextValue>(
    () => ({ columns: columns as readonly DataTableColumn<never>[], emptyState }),
    [columns, emptyState]
  )

  let body: React.ReactNode
  if (loading) {
    body = (
      <TableBody style={measured.bodyHeight ? { height: measured.bodyHeight } : undefined}>
        {Array.from({ length: Math.max(1, loadingRows) }, (_, index) => (
          <TableRow key={index} className="hover:bg-transparent">
            {columns.map((column, columnIndex) => (
              <TableCell key={column.id} className={cellDensity}>
                {index === 0 && columnIndex === 0 && (
                  <span role="status" className="sr-only">
                    {loadingLabel ?? labels.tableLoading}
                  </span>
                )}
                <Skeleton className="h-5 w-full" aria-hidden />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    )
  } else if (items) {
    body = (
      <DataTableBody items={items}>
        {(item: T) => (
          <DataTableRow
            key={item.id}
            // group/row: content can react to the row being hovered (e.g. a title link underlines).
            className={onRowClick && "group/row cursor-pointer"}
            onClick={onRowClick && ((event) => isRowClick(event) && onRowClick(item))}
          >
            {(column: DataTableColumn<T>) => (
              <DataTableCell key={column.id} className={column.className}>
                {column.render?.(item)}
              </DataTableCell>
            )}
          </DataTableRow>
        )}
      </DataTableBody>
    )
  } else {
    body = children
  }

  return (
    <TableContext.Provider value={context}>
      <div
        role="region"
        aria-label={label}
        aria-busy={loading || busy || undefined}
        // Focusable so a table wider or taller than its box can be scrolled with the keyboard.
        tabIndex={0}
        data-slot="data-table"
        className={cn(
          "relative w-full overflow-auto rounded-lg border bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          className
        )}
        style={{ maxHeight }}
      >
        <table
          ref={table}
          aria-label={label}
          data-slot="table"
          data-density={density}
          data-wrap={wrap || undefined}
          className="group/data-table w-full caption-bottom text-sm"
          style={{
            minWidth,
            width: loading ? measured.tableWidth : undefined,
            tableLayout: loading ? "fixed" : undefined,
          }}
        >
          {/* Sticky, the row's bottom border would scroll away with the body (borders of a
              collapsed table belong to the table): an inset shadow draws the line instead. */}
          <TableHeader className={cn(bounded && "sticky top-0 z-10 bg-muted shadow-[inset_0_-1px_0_var(--border)]")}>
            <TableRow className="hover:bg-transparent">
              {columns.map((column) => {
                const key = sortKey(column)
                const active = !!column.sortable && sort?.column === key
                const ascending = active && sort?.direction === "ascending"
                const Icon = active ? (ascending ? ArrowUpIcon : ArrowDownIcon) : ArrowUpDownIcon
                return (
                  <TableHead
                    key={column.id}
                    scope="col"
                    data-column={column.id}
                    aria-sort={active ? (ascending ? "ascending" : "descending") : undefined}
                    className={cn(cellDensity, column.headClassName)}
                    style={loading ? { width: measured.columnWidths[column.id] } : undefined}
                  >
                    {column.sortable && onSortChange ? (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => toggleSort(key)}
                        title={typeof column.label === "string" ? labels.sortBy(column.label) : undefined}
                        className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 text-start outline-none not-disabled:hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                      >
                        {column.label}
                        <Icon className="size-3.5" aria-hidden />
                      </button>
                    ) : (
                      column.label
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          </TableHeader>
          <BusyContext.Provider value={busy && !loading}>{body}</BusyContext.Provider>
        </table>
      </div>
    </TableContext.Provider>
  )
}


/**
 * The body. Given `items` and a function as children, it renders one row per
 * item; with no rows it shows the empty state (its own, else the table's).
 */
function DataTableBody<T>({
  items,
  children,
  emptyState,
  className,
}: {
  items?: readonly T[]
  children?: React.ReactNode | ((item: T, index: number) => React.ReactNode)
  emptyState?: React.ReactNode
  className?: string
}) {
  const labels = useUiLabels()
  const { columns, emptyState: tableEmptyState } = React.useContext(TableContext)
  const busy = React.useContext(BusyContext)
  const rows =
    items && typeof children === "function"
      ? items.map((item, index) => children(item, index))
      : React.Children.toArray(children as React.ReactNode)
  return (
    <TableBody className={cn("transition-opacity", busy && "opacity-60", className)}>
      {rows.length > 0 ? (
        rows
      ) : (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={Math.max(1, columns.length)} className="py-10 text-center whitespace-normal text-muted-foreground">
            {emptyState ?? tableEmptyState ?? labels.tableEmpty}
          </TableCell>
        </TableRow>
      )}
    </TableBody>
  )
}

/**
 * A row. Its children are cells, or a function from column to cell, called
 * for each of the table's columns. The cell of the primary column becomes the
 * row header.
 */
function DataTableRow<T = never>({
  children,
  className,
  expanded = false,
  ...props
}: Omit<React.ComponentProps<"tr">, "children"> & {
  /** Followed by a DataTable.ExpandedRow showing its detail. */
  expanded?: boolean
  children?: React.ReactNode | ((column: DataTableColumn<T>) => React.ReactNode)
}) {
  const { columns } = React.useContext(TableContext)
  const cells =
    typeof children === "function"
      ? columns.map((column) => (children as (column: DataTableColumn<T>) => React.ReactNode)(column as DataTableColumn<T>))
      : React.Children.toArray(children)
  const primaryIndex = columns.findIndex((column) => column.primary)
  return (
    <TableRow
      data-expanded={expanded || undefined}
      className={cn(expanded && "border-b-0 bg-muted/30", className)}
      {...props}
    >
      {cells.map((cell, index) =>
        index === primaryIndex && React.isValidElement<{ rowHeader?: boolean }>(cell)
          ? React.cloneElement(cell, { rowHeader: true })
          : cell
      )}
    </TableRow>
  )
}

/** The detail under an expanded row, across all columns. */
function DataTableExpandedRow({ children, className, ...props }: React.ComponentProps<"tr">) {
  const { columns } = React.useContext(TableContext)
  return (
    <TableRow data-slot="data-table-expanded-row" className={cn("bg-muted/20 hover:bg-muted/20", className)} {...props}>
      <TableCell colSpan={Math.max(1, columns.length)} className="p-0 whitespace-normal">
        {children}
      </TableCell>
    </TableRow>
  )
}

function DataTableCell({
  className,
  rowHeader = false,
  ...props
}: React.ComponentProps<"td"> & {
  /** Set by DataTable.Row on the primary column's cell. */
  rowHeader?: boolean
}) {
  return <TableCell role={rowHeader ? "rowheader" : undefined} className={cn(cellDensity, className)} {...props} />
}

export const DataTable = Object.assign(DataTableRoot, {
  Body: DataTableBody,
  Row: DataTableRow,
  ExpandedRow: DataTableExpandedRow,
  Cell: DataTableCell,
})
