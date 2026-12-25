function escapeCell(value) {
  if (value === null || value === undefined) return ''
  let text = String(value)
  // 防止 CSV 公式注入：以 = + - @ 开头的单元格加前导单引号。
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

/**
 * 纯前端 CSV 导出；抓拍/告警接口当前没有服务端导出接口，
 * 这里导出当前列表页已加载的数据，并自动加 UTF-8 BOM 兼容 Excel。
 */
export function exportCsv(filename, columns, rows) {
  const header = columns.map((col) => escapeCell(col.label)).join(',')
  const body = rows.map((row) => columns.map((col) => {
    const value = typeof col.value === 'function' ? col.value(row) : row[col.value]
    return escapeCell(value)
  }).join(','))
  const csv = `\uFEFF${header}\r\n${body.join('\r\n')}\r\n`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
