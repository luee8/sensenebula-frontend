export function formatDateTime(value) {
  if (!value) return '--'
  const text = String(value).replace('T', ' ')
  return text.length > 19 ? text.slice(0, 19) : text
}

export function formatDate(value) {
  if (!value) return '--'
  return String(value).slice(0, 10)
}

export function formatTime(value) {
  if (!value) return '--'
  const text = String(value).replace('T', ' ')
  return text.length > 11 ? text.slice(11, 19) : text
}

export function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || value === '') return '--'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return digits === 0 ? String(Math.round(num)) : num.toFixed(digits)
}

export function formatPercent(value) {
  if (value === null || value === undefined || value === '') return '--'
  return `${formatNumber(value, 1)}%`
}

export function booleanText(value) {
  if (value === null || value === undefined) return '--'
  return Number(value) === 1 ? '是' : '否'
}

export function todayString() {
  return dateString(new Date())
}

export function dateString(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function rangeDays(days) {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - (days - 1))
  return [dateString(start), dateString(end)]
}
