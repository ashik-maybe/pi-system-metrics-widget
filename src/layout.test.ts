import { describe, expect, test } from "bun:test";
import { buildLine, type Segment } from "./layout";
import type { Snapshot } from "./types";
import type { MetricConfig } from "./config";

function makeSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    at: Date.now(),
    cpuPercent: 42,
    memUsed: 8 * 1024 ** 3,
    memTotal: 16 * 1024 ** 3,
    memPercent: 50,
    rx: 1024 ** 3,
    tx: 512 * 1024 ** 2,
    rxRate: 1024 * 120,
    txRate: 1024 * 40,
    networkReason: null,
    diskUsed: 200 * 1024 ** 3,
    diskTotal: 500 * 1024 ** 3,
    diskPercent: 40,
    diskPath: "/",
    tempC: 55,
    tempSource: "test",
    tempReason: null,
    gpuName: "Test GPU",
    gpuUtil: 30,
    gpuTempC: 60,
    gpuMemUsed: 2 * 1024 ** 3,
    gpuMemTotal: 8 * 1024 ** 3,
    gpuReason: null,
    ...overrides,
  };
}

function makeConfig(overrides: Partial<MetricConfig> = {}): MetricConfig {
  return { temperatureUnit: "celsius", gpu: false, hidden: false, ...overrides } as MetricConfig;
}

function joined(parts: Segment[]): string {
  return parts.map((p) => p.text).join("");
}

describe("buildLine", () => {
  test("width 40 contains CPU and MEM", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), 40));
    expect(text).toContain("CPU");
    expect(text).toContain("MEM");
  });

  test("width 80 contains NET and TMP", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), 80));
    expect(text).toContain("NET");
    expect(text).toContain("TMP");
  });

  test("width 120 contains DSK", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), 120));
    expect(text).toContain("DSK");
  });

  test("width 200 contains TOT and RAM", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), 200));
    expect(text).toContain("TOT");
    expect(text).toContain("RAM");
  });

  test("width 200 with gpu: true contains GPU and VRAM", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig({ gpu: true }), 200));
    expect(text).toContain("GPU");
    expect(text).toContain("VRAM");
  });

  test("joined text length is at most width for widths 40, 64, 80, 120, 170, 200", () => {
    const snap = makeSnapshot();
    const cfg = makeConfig();
    for (const width of [40, 64, 80, 120, 170, 200]) {
      const text = joined(buildLine(snap, cfg, width));
      expect(text.length).toBeLessThanOrEqual(width);
    }
  });

  test("CPU segment tone is error at 95 and warning at 75", () => {
    const errorLine = buildLine(makeSnapshot({ cpuPercent: 95 }), makeConfig(), 200);
    const warnLine = buildLine(makeSnapshot({ cpuPercent: 75 }), makeConfig(), 200);
    const errorCpu = errorLine.find((s) => s.text.includes("CPU"));
    const warnCpu = warnLine.find((s) => s.text.includes("CPU"));
    expect(errorCpu?.tone).toBe("error");
    expect(warnCpu?.tone).toBe("warning");
  });

  test("buildBox is not imported or tested", () => {
    expect(typeof buildLine).toBe("function");
  });
});
