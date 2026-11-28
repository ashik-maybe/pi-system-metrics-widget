import {
  formatBytes,
  formatRate,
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

function toneForPercent(value: number | null | undefined): Tone {
  if (value == null || !Number.isFinite(value)) return "dim";
  if (value >= 90) return "error";
  if (value >= 70) return "warning";
  return "accent";
}

function toneForTemp(value: number | null | undefined): Tone {
  if (value == null || !Number.isFinite(value)) return "dim";
  if (value >= 95) return "error";
  if (value >= 80) return "warning";
  return "muted";
}

function joinedLength(parts: Segment[]): number {
  let len = 0;
  for (const p of parts) len += p.text.length;
  return len;
}

// Drop trailing segments until text fits width.
function fit(parts: Segment[], width: number, compact: boolean): Segment[] {
  const out = [...parts];
  const minKeep = compact ? 3 : 1;
  while (out.length > minKeep && joinedLength(out) > width) {
    out.pop();
  }
  return out;
}

export function buildLine(
  snapshot: Snapshot | null,
  config: MetricConfig,
  expanded: boolean,
  width: number,
): Segment[] {
  const s = snapshot;
  const parts: Segment[] = [];

  if (expanded === false || width < 120) {
    parts.push({ text: `C${formatShortPercent(s?.cpuPercent ?? null)}`, tone: "muted" });
    parts.push({ text: ` M${formatShortPercent(s?.memPercent ?? null)}`, tone: "muted" });
    parts.push({ text: ` D${formatShortPercent(s?.diskPercent ?? null)}`, tone: "muted" });
    parts.push({ text: ` ↓${formatRate(s?.rxRate ?? null)}`, tone: "muted" });
    parts.push({ text: ` ↑${formatRate(s?.txRate ?? null)}`, tone: "muted" });
    parts.push({
      text: ` ${formatTemp(s?.tempC ?? null, config.temperatureUnit)}${tempCue(s?.tempC)}`,
      tone: "muted",
    });
    return fit(parts, width, true);
  }

  const sep: Segment = { text: " │ ", tone: "dim" };
  const cells: Segment[][] = [];

  const cpu = s?.cpuPercent ?? null;
  const cpuCell: Segment[] = [
    { text: `CPU ${formatPercentPadded(cpu)}${thresholdCue(cpu)} ${makeBar(cpu, 6)}`, tone: toneForPercent(cpu) },
  ];
  const temp = s?.tempC ?? null;
  if (s?.tempReason) {
    cpuCell.push({ text: ` --(${shortReason(s.tempReason)})`, tone: "dim" });
  } else {
    cpuCell.push({ text: ` ${formatTemp(temp, config.temperatureUnit)}${tempCue(temp)}`, tone: toneForTemp(temp) });
  }
  cells.push(cpuCell);

  const mem = s?.memPercent ?? null;
  cells.push([
    { text: `MEM ${formatPercentPadded(mem)}${thresholdCue(mem)} ${makeBar(mem, 6)}`, tone: toneForPercent(mem) },
  ]);

  const disk = s?.diskPercent ?? null;
  cells.push([
    { text: `DSK ${formatPercentPadded(disk)}${thresholdCue(disk)} ${makeBar(disk, 6)}`, tone: toneForPercent(disk) },
  ]);

  if (s?.networkReason) {
    cells.push([{ text: `NET --(${shortReason(s.networkReason)})`, tone: "dim" }]);
  } else {
    cells.push([
      { text: `NET ↓${formatRate(s?.rxRate ?? null)} ↑${formatRate(s?.txRate ?? null)}`, tone: "accent" },
    ]);
  }

  if (width >= 180) {
    cells.push([
      { text: `TOT ↓${formatCompactBytes(s?.rx ?? null)} ↑${formatCompactBytes(s?.tx ?? null)}`, tone: "muted" },
    ]);
    cells.push([
      { text: `RAM ${formatCompactBytes(s?.memUsed ?? null)}/${formatCompactBytes(s?.memTotal ?? null)}`, tone: "muted" },
    ]);
  }

  if (config.gpu && width >= 180) {
    if (s?.gpuReason && s.gpuReason !== "disabled") {
      cells.push([{ text: `GPU --(${shortReason(s.gpuReason)})`, tone: "dim" }]);
    } else if (!s?.gpuReason) {
      const gpu = s?.gpuUtil ?? null;
      cells.push([
        { text: `GPU ${formatPercentPadded(gpu)}${thresholdCue(gpu)} ${makeBar(gpu, 6)}`, tone: toneForPercent(gpu) },
      ]);
      cells.push([
        {
          text: `VRAM ${formatCompactBytes(s?.gpuMemUsed ?? null)}/${formatCompactBytes(s?.gpuMemTotal ?? null)}`,
          tone: "muted",
        },
      ]);
    }
  }

  for (let i = 0; i < cells.length; i++) {
    if (i > 0) parts.push(sep);
    for (const seg of cells[i]) parts.push(seg);
  }

  return fit(parts, width, false);
}

export function buildBox(snapshot: Snapshot | null, config: MetricConfig): Segment[][] {
  const INNER = 38;
  const s = snapshot;
  const unit = config.temperatureUnit;
  const top: Segment[] = [{ text: "╭" + "─".repeat(INNER) + "╮", tone: "dim" }];
  const bottom: Segment[] = [{ text: "╰" + "─".repeat(INNER) + "╯", tone: "dim" }];
  const rows: Segment[][] = [];

  const cpu = s?.cpuPercent ?? null;
  const temp = s?.tempC ?? null;
  const cpuRow: Segment[] = [
    { text: `CPU ${formatPercentPadded(cpu)}${thresholdCue(cpu)} ${makeBar(cpu, 6)}`, tone: toneForPercent(cpu) },
  ];
  if (s?.tempReason) {
    cpuRow.push({ text: ` --(${shortReason(s.tempReason)})`, tone: "dim" });
  } else {
    cpuRow.push({ text: ` ${formatTemp(temp, unit)}${tempCue(temp)}`, tone: toneForTemp(temp) });
  }
  rows.push(cpuRow);

  const mem = s?.memPercent ?? null;
  rows.push([
    { text: `MEM ${formatPercentPadded(mem)}${thresholdCue(mem)} ${makeBar(mem, 6)}`, tone: toneForPercent(mem) },
    { text: ` ${formatCompactBytes(s?.memUsed ?? null)}/${formatCompactBytes(s?.memTotal ?? null)}`, tone: "muted" },
  ]);

  if (s?.networkReason) {
    rows.push([{ text: `NET --(${shortReason(s.networkReason)})`, tone: "dim" }]);
  } else {
    rows.push([
      { text: `NET ↓${formatRate(s?.rxRate ?? null)} ↑${formatRate(s?.txRate ?? null)}`, tone: "accent" },
    ]);
  }

  const disk = s?.diskPercent ?? null;
  rows.push([
    { text: `DSK ${formatPercentPadded(disk)}${thresholdCue(disk)} ${makeBar(disk, 6)}`, tone: toneForPercent(disk) },
    { text: ` ${formatCompactBytes(s?.diskUsed ?? null)}/${formatCompactBytes(s?.diskTotal ?? null)}`, tone: "muted" },
  ]);

  if (config.gpu) {
    if (s?.gpuReason && s.gpuReason !== "disabled") {
      rows.push([{ text: `GPU --(${shortReason(s.gpuReason)})`, tone: "dim" }]);
    } else {
      const gpu = s?.gpuUtil ?? null;
      const gpuTemp = s?.gpuTempC ?? null;
      rows.push([
        { text: `GPU ${formatPercentPadded(gpu)}${thresholdCue(gpu)} ${makeBar(gpu, 6)}`, tone: toneForPercent(gpu) },
        { text: ` ${formatTemp(gpuTemp, unit)}${tempCue(gpuTemp)}`, tone: toneForTemp(gpuTemp) },
      ]);
    }
    rows.push([
      { text: `VRAM ${formatCompactBytes(s?.gpuMemUsed ?? null)}/${formatCompactBytes(s?.gpuMemTotal ?? null)}`, tone: "muted" },
    ]);
  }

  const wrap = (content: Segment[]): Segment[] => {
    const contentLen = joinedLength(content);
    const pad = INNER + 2 - 2 - contentLen - 2;
    return [
      { text: "│ ", tone: "dim" },
      ...content,
      { text: " " + " ".repeat(Math.max(0, pad)) + "│", tone: "dim" },
    ];
  };

  return [top, ...rows.map(wrap), bottom];
}
