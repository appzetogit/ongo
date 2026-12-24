import { useEffect } from "react"
import "./tableCards.css"

const MIN_COLUMNS = 3
// Columns that need the whole card width, and row numbers that need none.
const WIDE = /\b(actions?|items?|info|information|address|message|comment|reason|description|documents?|order status)\b/i
const SERIAL = /^(s\.?\s?no\.?|s\.?\s?[lin]\.?(\s?no\.?)?|sr\.?(\s?no\.?)?|#)$/i

function headingsOf(table) {
  const rows = table.tHead?.rows
  if (!rows || rows.length !== 1) return null
  const headings = []
  for (const cell of rows[0].cells) {
    const text = cell.textContent.replace(/\s+/g, " ").trim()
    for (let i = 0; i < (cell.colSpan || 1); i += 1) headings.push(text)
  }
  return headings
}

function setAttribute(el, name, value) {
  if (value) {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value)
  } else if (el.hasAttribute(name)) {
    el.removeAttribute(name)
  }
}

/** Copies each column heading onto its cells so CSS can show rows as cards. */
export function labelTables(root) {
  for (const table of root.querySelectorAll("table")) {
    const headings = headingsOf(table)
    if (!headings || headings.length < MIN_COLUMNS) {
      setAttribute(table, "data-cards", "")
      continue
    }
    setAttribute(table, "data-cards", "true")
    for (const body of table.tBodies) {
      for (const row of body.rows) {
        let column = 0
        for (const cell of row.cells) {
          const heading = cell.colSpan > 1 ? "" : headings[column] || ""
          setAttribute(cell, "data-label", heading)
          setAttribute(cell, "data-wide", WIDE.test(heading) ? "true" : "")
          setAttribute(cell, "data-serial", SERIAL.test(heading) ? "true" : "")
          column += cell.colSpan || 1
        }
      }
    }
  }
}

/** Keeps every table inside `ref` labelled as pages load and rows change. */
export function useTableCards(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return undefined
    let frame = 0
    const run = () => {
      frame = 0
      labelTables(root)
    }
    const schedule = () => {
      if (!frame) frame = setTimeout(run, 30)
    }
    run()
    const observer = new MutationObserver(schedule)
    observer.observe(root, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      clearTimeout(frame)
    }
  }, [ref])
}
