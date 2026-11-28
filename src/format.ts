export function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "--"
  const clamped = Math.min(100, Math.max(0, value))
  return `${Math.round(clamped)}%`
}

export function thresholdCue(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "  "
  const clamped = Math.min(100, Math.max(0, value))
  if (clamped >= 90) return "!!"
  if (clamped >= 70) return " !"
  return "  "
}
