/* eslint-disable react-refresh/only-export-components */
import { useState } from 'react'

const DATE_FIELDS = ['entryDate', 'date', 'checkIn', 'issueDate', 'billingMonth', 'createdAt']
const PAGE_SIZES = [10, 25, 50, 100]

// Normalises any date-like value to a local YYYY-MM-DD key (empty string when it can't be parsed).
export function toDateKey(value) {
  const text = `${value ?? ''}`.trim()
  if (!text) return ''

  const isoDate = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(text)
  if (isoDate) return `${isoDate[1]}-${isoDate[2]}-${isoDate[3] ?? '01'}`

  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return ''

  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function getRecordDate(record) {
  for (const field of DATE_FIELDS) {
    const key = toDateKey(record[field])
    if (key) return key
  }
  return ''
}

export function formatMonth(month) {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

export function useTableControls(rows, { getDate = getRecordDate, filter, group } = {}) {
  const [search, setSearchValue] = useState('')
  const [fromDate, setFromValue] = useState('')
  const [toDate, setToValue] = useState('')
  const [month, setMonthValue] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeValue] = useState(PAGE_SIZES[0])

  const query = search.trim().toLowerCase()
  const filteredRows = rows.filter((row) => {
    const date = getDate(row)

    return (
      (!query || Object.values(row).join(' ').toLowerCase().includes(query)) &&
      (!fromDate || (date && date >= fromDate)) &&
      (!toDate || (date && date <= toDate)) &&
      (!month || (date && date.startsWith(month))) &&
      (!filter || filter(row))
    )
  })
  const months = [...new Set(rows.map(getDate).filter(Boolean).map((date) => date.slice(0, 7)))].sort(
    (first, second) => second.localeCompare(first),
  )

  // Paging applies to groups when the table shows grouped rows (e.g. receipt folders).
  const items = group ? group(filteredRows) : filteredRows
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * pageSize
  const pagedItems = items.slice(pageStart, pageStart + pageSize)

  const withPageReset = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  return {
    search,
    setSearch: withPageReset(setSearchValue),
    fromDate,
    setFromDate: withPageReset(setFromValue),
    toDate,
    setToDate: withPageReset(setToValue),
    month,
    setMonth: withPageReset(setMonthValue),
    months,
    pageSize,
    setPageSize: withPageReset(setPageSizeValue),
    page: currentPage,
    setPage,
    pageCount,
    pageStart,
    isGrouped: Boolean(group),
    totalCount: rows.length,
    filteredRows,
    pagedItems,
    clear() {
      setSearchValue('')
      setFromValue('')
      setToValue('')
      setMonthValue('')
      setPage(1)
    },
  }
}

export function TableFilters({ controls, noun, searchPlaceholder, onRefresh, onClear, children }) {
  const filteredCount = controls.filteredRows.length
  const rangeEnd = controls.pageStart + controls.pagedItems.length

  return (
    <div className="dash-table-filters">
      <p className="dash-table-summary">
        Showing{' '}
        <strong>
          {controls.isGrouped ? filteredCount : `${filteredCount ? controls.pageStart + 1 : 0}-${rangeEnd}`}
        </strong>{' '}
        of {controls.isGrouped ? controls.totalCount : filteredCount} {noun}
        {!controls.isGrouped && filteredCount !== controls.totalCount && ` (${controls.totalCount} total)`}
      </p>
      <input
        type="search"
        className="dash-filter-search"
        placeholder={searchPlaceholder}
        value={controls.search}
        onChange={(event) => controls.setSearch(event.target.value)}
      />
      <label className="dash-filter-field">
        <span>From</span>
        <input type="date" value={controls.fromDate} onChange={(event) => controls.setFromDate(event.target.value)} />
      </label>
      <label className="dash-filter-field">
        <span>To</span>
        <input type="date" value={controls.toDate} onChange={(event) => controls.setToDate(event.target.value)} />
      </label>
      <label className="dash-filter-field">
        <span>Month</span>
        <select value={controls.month} onChange={(event) => controls.setMonth(event.target.value)}>
          <option value="">All months</option>
          {controls.months.map((month) => (
            <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
        </select>
      </label>
      {children}
      <button
        type="button"
        className="dash-filter-btn"
        onClick={() => {
          controls.clear()
          onClear?.()
        }}
      >
        Clear
      </button>
      {onRefresh && (
        <button type="button" className="dash-filter-btn primary" onClick={onRefresh}>
          Refresh
        </button>
      )}
    </div>
  )
}

export function TablePagination({ controls }) {
  if (controls.pagedItems.length === 0 && controls.page === 1) return null

  return (
    <div className="dash-pagination">
      <label className="dash-pagination-size">
        <span>Rows per page</span>
        <select value={controls.pageSize} onChange={(event) => controls.setPageSize(Number(event.target.value))}>
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <span className="dash-pagination-info">
        Page {controls.page} of {controls.pageCount}
      </span>
      <div className="dash-pagination-buttons">
        <button type="button" className="dash-filter-btn" disabled={controls.page === 1} onClick={() => controls.setPage(1)}>
          First
        </button>
        <button
          type="button"
          className="dash-filter-btn"
          disabled={controls.page === 1}
          onClick={() => controls.setPage(controls.page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="dash-filter-btn"
          disabled={controls.page === controls.pageCount}
          onClick={() => controls.setPage(controls.page + 1)}
        >
          Next
        </button>
        <button
          type="button"
          className="dash-filter-btn"
          disabled={controls.page === controls.pageCount}
          onClick={() => controls.setPage(controls.pageCount)}
        >
          Last
        </button>
      </div>
    </div>
  )
}
