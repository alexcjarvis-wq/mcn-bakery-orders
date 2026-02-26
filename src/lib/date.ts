function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function toISODate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function nextThursday(from = new Date()) {
  const d = new Date(from)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay() // 0 Sun ... 4 Thu
  const diff = (4 - day + 7) % 7
  if (diff === 0) {
    return d
  }
  d.setDate(d.getDate() + diff)
  return d
}

export function cutoffForThursday(thursday: Date) {
  const w = new Date(thursday)
  w.setDate(w.getDate() - 1)
  w.setHours(14, 0, 0, 0)
  return w
}

export function isCutoffPassed(now: Date, thursday: Date) {
  return now.getTime() > cutoffForThursday(thursday).getTime()
}
