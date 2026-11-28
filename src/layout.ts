import {
  formatBytes,
  formatRate,
  formatPercent,
  formatPercentPadded,
  formatShortPercent,
  formatCompactBytes,
  makeBar,
  formatTemp,
  tempCue,
  shortReason,
  thresholdCue,
} from "./format";
import type { Snapshot } from "./types";
import type { MetricConfig } from "./config";

export type Tone = "accent" | "muted" | "dim" | "warning" | "error";
export type Segment = { text: string; tone: Tone };

export function toneForPercent(value: number | null | undefined): Tone {
  if (value == null || !Number.isFinite(value)) return "dim";
  if (value >= 90) return "error";
  if (value >= 70) return "warning";
  return "accent";
}

export function toneForTemp(value: number | null | undefined): Tone {
  if (value == null || !Number.isFinite(value)) return "dim";
  if (value >= 95) return "error";
  if (value >= 80) return "warning";
  return "muted";
}

export function joinedLength(parts: Segment[]): number {
  let len = 0;
  for (const p of parts) len += p.text.length;
  return len;
}

function joinCells(cells: Segment[][]): Segment[] {
  const sep: Segment = { text: " · ", tone: "dim" };
  const out: Segment[] = [];
  for (let i = 0; i < cells.length; i++) {
    if (i > 0) out.push(sep);
    for (const seg of cells[i]) out.push(seg);
  }
  return out;
}

export function buildLine(
  snapshot: Snapshot | null,
  config: MetricConfig,
  width: number,
): Segment[] {
  const s = snapshot;
  const cells: Segment[][] = [];

  const cpu = s?.cpuPercent ?? null;
  cells.push([
    { text: `CPU ${formatPercent(cpu)}${thresholdCue(cpu)}`, tone: toneForPercent(cpu) },
  ]);

  const mem = s?.memPercent ?? null;
  cells.push([
    { text: `MEM ${formatPercent(mem)}${thresholdCue(mem)}`, tone: toneForPercent(mem) },
  ]);

  if (width >= 64) {
    if (s?.networkReason) {
      cells.push([{ text: `NET --(${shortReason(s.networkReason)})`, tone: "dim" }]);
    } else {
      cells.push([
        { text: `NET ↓${formatRate(s?.rxRate ?? null)} ↑${formatRate(s?.txRate ?? null)}`, tone: "accent" },
      ]);
    }

    const temp = s?.tempC ?? null;
    if (s?.tempReason) {
      cells.push([{ text: `TMP --(${shortReason(s.tempReason)})`, tone: "dim" }]);
    } else {
      cells.push([
        {
          text: `TMP ${formatTemp(temp, config.temperatureUnit)}${tempCue(temp)}`,
          tone: toneForTemp(temp),
        },
      ]);
    }
  }

  if (width >= 88) {
    const disk = s?.diskPercent ?? null;
    cells.push([
      { text: `DSK ${formatPercent(disk)}${thresholdCue(disk)}`, tone: toneForPercent(disk) },
    ]);
  }

  if (width >= 130) {
    cells.push([
      { text: `TOT ↓${formatCompactBytes(s?.rx ?? null)} ↑${formatCompactBytes(s?.tx ?? null)}`, tone: "muted" },
    ]);
    cells.push([
      {
        text: `RAM ${formatCompactBytes(s?.memUsed ?? null)}/${formatCompactBytes(s?.memTotal ?? null)}`,
        tone: "muted",
      },
    ]);
  }

  if (config.gpu && width >= 170) {
    if (s?.gpuReason && s.gpuReason !== "disabled") {
      cells.push([{ text: `GPU --(${shortReason(s.gpuReason)})`, tone: "dim" }]);
    } else {
      const gpuUtil = s?.gpuUtil ?? null;
      const gpuTemp = s?.gpuTempC ?? null;
      cells.push([
        { text: `GPU ${formatPercent(gpuUtil)}${thresholdCue(gpuUtil)}`, tone: toneForPercent(gpuUtil) },
        {
          text: ` ${formatTemp(gpuTemp, config.temperatureUnit)}${tempCue(gpuTemp)}`,
          tone: toneForTemp(gpuTemp),
        },
      ]);
      cells.push([
        {
          text: `VRAM ${formatCompactBytes(s?.gpuMemUsed ?? null)}/${formatCompactBytes(s?.gpuMemTotal ?? null)}`,
          tone: "muted",
        },
      ]);
    }
  }

  while (cells.length > 2 && joinedLength(joinCells(cells)) > width) {
    cells.pop();
  }

  return joinCells(cells);
}
