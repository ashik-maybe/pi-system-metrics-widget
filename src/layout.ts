import { formatBytes, formatPercent, thresholdCue } from "./format";
import type { Snapshot } from "./types";

export type Tone = "accent" | "muted" | "dim" | "warning" | "error";
export type Segment = { text: string; tone: Tone };

function toneForPercent(value: number | null | undefined): Tone {
  if (value == null || !Number.isFinite(value)) return "dim";
  if (value >= 90) return "error";
  if (value >= 70) return "warning";
  return "accent";
}

function joinedLength(parts: Segment[]): number {
  let len = 0;
  for (const p of parts) len += p.text.length;
  return len;
}

export function buildLine(snapshot: Snapshot | null, width: number): Segment[] {
  const cpu = snapshot?.cpuPercent ?? null;
  const mem = snapshot?.memPercent ?? null;
  const memUsed = snapshot?.memUsed ?? 0;
  const memTotal = snapshot?.memTotal ?? 0;
  const swapTotal = snapshot?.swapTotal ?? 0;
  const swapUsed = snapshot?.swapUsed ?? 0;
  const swap = snapshot?.swapPercent ?? null;

  const cells: Segment[][] = [
    [{ text: `CPU ${formatPercent(cpu)}${thresholdCue(cpu)}`, tone: toneForPercent(cpu) }],
    [
      { text: `MEM ${formatPercent(mem)}${thresholdCue(mem)}`, tone: toneForPercent(mem) },
      { text: ` ${formatBytes(memUsed)} / ${formatBytes(memTotal)}`, tone: "dim" },
    ],
  ];
  if (swapTotal > 0) {
    cells.push([
      { text: `SWP ${formatPercent(swap)}${thresholdCue(swap)}`, tone: toneForPercent(swap) },
      { text: ` ${formatBytes(swapUsed)} / ${formatBytes(swapTotal)}`, tone: "dim" },
    ]);
  }

  const sep: Segment = { text: " · ", tone: "dim" };
  const renderCells = (): Segment[] => {
    const joined: Segment[] = [];
    for (let i = 0; i < cells.length; i++) {
      if (i > 0) joined.push(sep);
      for (const seg of cells[i]) joined.push(seg);
    }
    return joined;
  };

  // Drop whole cells from the end (lowest priority) until the line fits.
  while (cells.length > 1 && joinedLength(renderCells()) > width) {
    cells.pop();
  }

  const out: Segment[] = renderCells();

  // Last resort when even the CPU cell alone is too wide: truncate its text.
  if (joinedLength(out) > width) {
    let over = joinedLength(out) - width;
    for (let i = out.length - 1; i >= 0 && over > 0; i--) {
      const seg = out[i];
      if (seg.text.length <= over) {
        over -= seg.text.length;
        seg.text = "";
      } else {
        seg.text = seg.text.slice(0, seg.text.length - over);
        over = 0;
      }
    }
  }

  return out.filter((s) => s.text.length > 0);
}
