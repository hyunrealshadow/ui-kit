import * as React from "react"

/**
 * Text the components show or announce on their own. The library has no i18n
 * dependency: an app passes its translations once through `<UiLabelsProvider>`,
 * and any single component can still take its own label through a prop.
 */
export interface UiLabels {
  /** Close button of a dialog or sheet (screen-reader text and footer button). */
  close: string
  /** Accessible name of a spinner. */
  loading: string
  /** Accessible name of the region that lists page notifications. */
  notifications: string
  /** The count that opens the notifications folded under the newest. */
  notificationsExpand: (count: number) => string
  /** The same button once they are open. */
  notificationsCollapse: string
  /** The button that opens the rest of a long notification, and the same button once open. */
  showMore: string
  showLess: string
  /** Accessible name of a breadcrumb trail. */
  breadcrumb: string
  /** Title and description of the sidebar when it opens as a sheet on mobile. */
  sidebarTitle: string
  sidebarDescription: string
  /** The button that shows or hides the sidebar. */
  sidebarToggle: string
  /** A data table with no rows. */
  tableEmpty: string
  /** Announced while a data table loads its first rows. */
  tableLoading: string
  /** Tooltip of a sortable column header. */
  sortBy: (column: string) => string
}

const defaultLabels: UiLabels = {
  close: "Close",
  loading: "Loading",
  notifications: "Notifications",
  notificationsExpand: (count) => `Show all ${count} notifications`,
  notificationsCollapse: "Show only the latest notification",
  showMore: "Show more",
  showLess: "Show less",
  breadcrumb: "Breadcrumb",
  sidebarTitle: "Sidebar",
  sidebarDescription: "Displays the mobile sidebar.",
  sidebarToggle: "Toggle sidebar",
  tableEmpty: "No results.",
  tableLoading: "Loading…",
  sortBy: (column) => `Sort by ${column}`,
}

const UiLabelsContext = React.createContext<UiLabels>(defaultLabels)

function UiLabelsProvider({
  labels,
  children,
}: {
  labels: Partial<UiLabels>
  children: React.ReactNode
}) {
  const parent = React.useContext(UiLabelsContext)
  const value = React.useMemo(() => ({ ...parent, ...labels }), [parent, labels])
  return <UiLabelsContext.Provider value={value}>{children}</UiLabelsContext.Provider>
}

function useUiLabels(): UiLabels {
  return React.useContext(UiLabelsContext)
}

export { UiLabelsProvider, useUiLabels, defaultLabels }
