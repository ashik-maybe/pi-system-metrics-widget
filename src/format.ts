import type { Snapshot } from "./types";

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || !Number.isFinite(bytes)) return "--";
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }

  if (unit === 0) return `${Math.round(value)} B`;
  return `${value.toFixed(1)} ${units[unit]}`;
}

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

function percentPart(value: number | null | undefined): string {
  return `${formatPercent(value)}${thresholdCue(value)}`;
}

/**
 * Signature of everything the widget line displays. Raw percents that format
 * to the same text and cue (e.g. 10.2 vs 10.4) produce the same signature;
 * cues are included because tones change at 70%/90% even when the rounded
 * percent does not. Formatted used/total bytes are included for MEM/SWP.
 * The SWP cell only exists when swapTotal > 0.
 */
export function displaySignature(s: Snapshot): string {
  return [
    percentPart(s.cpuPercent),
    `${percentPart(s.memPercent)} ${formatBytes(s.memUsed)} / ${formatBytes(s.memTotal)}`,
    s.swapTotal > 0
      ? `${percentPart(s.swapPercent)} ${formatBytes(s.swapUsed)} / ${formatBytes(s.swapTotal)}`
      : "noswap",
  ].join("|");
}
