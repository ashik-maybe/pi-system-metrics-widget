export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || !Number.isFinite(bytes)) return "--"
  if (bytes === 0) return "0 B"

  const units = ["B", "KB", "MB", "GB", "TB"]
  let value = bytes
  let unit = 0

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }

  if (unit === 0) return `${Math.round(value)} B`
  return `${value.toFixed(1)} ${units[unit]}`
}

export function formatRate(bytesPerSecond: number | null | undefined): string {
  if (bytesPerSecond == null || !Number.isFinite(bytesPerSecond)) return "--"
  return `${formatBytes(bytesPerSecond)}/s`
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "--"
  const clamped = Math.min(100, Math.max(0, value))
  return `${Math.round(clamped)}%`
}

export function makeBar(value: number | null | undefined, width = 12): string {
  const safe = value == null || !Number.isFinite(value) ? 0 : value
  const clamped = Math.min(100, Math.max(0, safe))
  const filled = Math.round((clamped / 100) * width)
  return "█".repeat(filled) + "░".repeat(width - filled)
}

export function formatPercentPadded(value: number | null | undefined): string {
  return formatPercent(value).padStart(4, " ")
}

export function thresholdCue(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "  "
  const clamped = Math.min(100, Math.max(0, value))
  if (clamped >= 90) return "!!"
  if (clamped >= 70) return " !"
  return "  "
}

export function formatShortPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "--"
  const clamped = Math.min(100, Math.max(0, value))
  return String(Math.round(clamped))
}

export function formatTemp(celsius: number | null | undefined, unit: "celsius" | "fahrenheit" = "celsius"): string {
  if (celsius == null || !Number.isFinite(celsius)) return "--"
  if (unit === "fahrenheit") return `${Math.round(celsius * 9 / 5 + 32)}°F`
  return `${Math.round(celsius)}°C`
}

export function tempCue(celsius: number | null | undefined): string {
  if (celsius == null || !Number.isFinite(celsius)) return "  "
  if (celsius >= 95) return "!!"
  if (celsius >= 80) return " !"
  return "  "
}

export function shortReason(reason: string | null | undefined): string {
  if (reason == null || reason === "") return ""
  return reason.replace(" only", "")
}

export function formatCompactBytes(bytes: number | null | undefined): string {
  if (bytes == null || !Number.isFinite(bytes)) return "--"
  const units = ["B", "K", "M", "G", "T"]
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  if (unit === 0) return `${Math.round(value)}B`
  return `${value.toFixed(1)}${units[unit]}`
}
