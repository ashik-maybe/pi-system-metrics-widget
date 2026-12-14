import { describe, expect, test } from "bun:test";
import { buildLine, type Segment } from "./layout";
import type { Snapshot } from "./types";

function makeSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    at: Date.now(),
    cpuPercent: 42,
    memPercent: 50,
    memUsed: 0,
    memTotal: 0,
    swapTotal: 0,
    swapUsed: 0,
    swapPercent: null,
    ...overrides,
  };
}

function joined(parts: Segment[]): string {
  return parts.map((p) => p.text).join("");
}

describe("buildLine", () => {
  test("contains CPU and MEM", () => {
    const text = joined(buildLine(makeSnapshot(), 80));
    expect(text).toContain("CPU");
    expect(text).toContain("MEM");
  });

  test("contains % for both", () => {
    const text = joined(buildLine(makeSnapshot(), 80));
    const matches = text.match(/%/g) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  test("contains SWP only when swap exists", () => {
    const withSwap = joined(buildLine(makeSnapshot({ swapTotal: 8000, swapPercent: 0 }), 80));
    expect(withSwap).toContain("SWP");
    expect(withSwap).toContain("0%");

    const noSwap = joined(buildLine(makeSnapshot(), 80));
    expect(noSwap).not.toContain("SWP");
  });

  test("narrow widths drop SWP first, then MEM, keeping CPU whole", () => {
    const snap = makeSnapshot({ swapTotal: 8000, swapPercent: 0 });

    const medium = joined(buildLine(snap, 40));
    expect(medium).toContain("CPU");
    expect(medium).toContain("MEM");
    expect(medium).not.toContain("SWP");

    const narrow = joined(buildLine(snap, 12));
    expect(narrow).toContain("CPU");
    expect(narrow).toContain("42%");
    expect(narrow).not.toContain("MEM");
    expect(narrow).not.toContain("SWP");
  });

  test("shows full used/total bytes for MEM and SWP", () => {
    const snap = makeSnapshot({
      memUsed: 2 * 1024 ** 3,
      memTotal: 4 * 1024 ** 3,
      swapTotal: 8 * 1024 ** 3,
      swapUsed: 16 * 1024 ** 2,
      swapPercent: 0,
    });
    const text = joined(buildLine(snap, 200));
    expect(text).toContain("MEM 50%");
    expect(text).toContain("2.0 GB / 4.0 GB");
    expect(text).toContain("SWP 0%");
    expect(text).toContain("16.0 MB / 8.0 GB");
  });

  test("joined length fits widths 20, 40, 80, 160", () => {
    for (const width of [20, 40, 80, 160]) {
      const text = joined(buildLine(makeSnapshot(), width));
      expect(text.length).toBeLessThanOrEqual(width);
    }
  });

  test("error tone at 95 and warning tone at 75", () => {
    const errorLine = buildLine(makeSnapshot({ cpuPercent: 95, memPercent: 95 }), 80);
    const warnLine = buildLine(makeSnapshot({ cpuPercent: 75, memPercent: 75 }), 80);

    const errorCpu = errorLine.find((s) => s.text.includes("CPU"));
    const errorMem = errorLine.find((s) => s.text.includes("MEM"));
    const warnCpu = warnLine.find((s) => s.text.includes("CPU"));
    const warnMem = warnLine.find((s) => s.text.includes("MEM"));

    expect(errorCpu?.tone).toBe("error");
    expect(errorMem?.tone).toBe("error");
    expect(warnCpu?.tone).toBe("warning");
    expect(warnMem?.tone).toBe("warning");
  });
});
