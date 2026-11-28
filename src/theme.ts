type ThemeLike = { fg(token: string, text: string): string }

export function metricColor(theme: ThemeLike, text: string, value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return theme.fg("dim", text)
  const clamped = Math.min(100, Math.max(0, value))
  if (clamped >= 90) return theme.fg("error", text)
  if (clamped >= 70) return theme.fg("warning", text)
  return theme.fg("accent", text)
}

export function heatColor(theme: ThemeLike, text: string, celsius: number | null | undefined): string {
  if (celsius == null || !Number.isFinite(celsius)) return theme.fg("dim", text)
  if (celsius >= 95) return theme.fg("error", text)
  if (celsius >= 80) return theme.fg("warning", text)
  return theme.fg("muted", text)
}

export function muted(theme: ThemeLike, text: string): string {
  return theme.fg("muted", text)
}

export function dim(theme: ThemeLike, text: string): string {
  return theme.fg("dim", text)
}

export function accent(theme: ThemeLike, text: string): string {
  return theme.fg("accent", text)
}
