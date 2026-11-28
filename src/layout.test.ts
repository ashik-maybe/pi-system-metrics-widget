import { describe, expect, test } from "bun:test";
import { buildBox, buildLine, type Segment } from "./layout";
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
  return { temperatureUnit: "celsius", gpu: false, collapsed: true, ...overrides };
}

function joined(parts: Segment[]): string {
  return parts.map((p) => p.text).join("");
}

describe("buildLine", () => {
  test("compact line has box frame and cpu/mem segments", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), false, 60));
    expect(text.startsWith("┌─")).toBe(true);
    expect(text.endsWith("─┐")).toBe(true);
    expect(text).toContain("CPU 42%");
    expect(text).toContain("MEM 50%");
    expect(text).not.toContain("D");
    expect(text).not.toContain("NET");
    expect(text).not.toContain("°");
    expect(text.length).toBeLessThanOrEqual(60);
  });

  test("compact cpu segment tone reflects percent thresholds", () => {
    const errorLine = buildLine(makeSnapshot({ cpuPercent: 95 }), makeConfig(), false, 60);
    const warnLine = buildLine(makeSnapshot({ cpuPercent: 75 }), makeConfig(), false, 60);
    const errorCpu = errorLine.find((s) => s.text.includes("CPU "));
    const warnCpu = warnLine.find((s) => s.text.includes("CPU "));
    expect(errorCpu?.tone).toBe("error");
    expect(warnCpu?.tone).toBe("warning");
  });

  test("extended 140 contains CPU, MEM, DSK, NET but not TOT", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), true, 140));
    expect(text).toContain("CPU");
    expect(text).toContain("MEM");
    expect(text).toContain("DSK");
    expect(text).toContain("NET");
    expect(text).not.toContain("TOT");
  });

  test("extended 200 contains TOT and RAM", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig(), true, 200));
    expect(text).toContain("TOT");
    expect(text).toContain("RAM");
  });

  test("extended 200 with gpu contains GPU and VRAM", () => {
    const text = joined(buildLine(makeSnapshot(), makeConfig({ gpu: true }), true, 200));
    expect(text).toContain("GPU");
    expect(text).toContain("VRAM");
  });

  test("joined text length is at most width for multiple widths", () => {
    const snap = makeSnapshot();
    const cfg = makeConfig();
    for (const width of [60, 100, 140, 200]) {
      const text = joined(buildLine(snap, cfg, true, width));
      expect(text.length).toBeLessThanOrEqual(width);
    }
  });

  test("toneForPercent is reflected in segment tones", () => {
    const errorSnap = makeSnapshot({ cpuPercent: 95 });
    const warnSnap = makeSnapshot({ cpuPercent: 75 });
    const errorLine = buildLine(errorSnap, makeConfig(), true, 200);
    const warnLine = buildLine(warnSnap, makeConfig(), true, 200);
    const errorCpu = errorLine.find((s) => s.text.includes("CPU"));
    const warnCpu = warnLine.find((s) => s.text.includes("CPU"));
    expect(errorCpu?.tone).toBe("error");
    expect(warnCpu?.tone).toBe("warning");
  });
});

describe("buildBox", () => {
  test("buildBox(snapshot, config) has 6 lines when gpu is false", () => {
    const lines = buildBox(makeSnapshot(), makeConfig());
    expect(lines.length).toBe(6);
  });

  test("buildBox(snapshot, { ...config, gpu: true }) has 8 lines when gpu is true", () => {
    const lines = buildBox(makeSnapshot(), makeConfig({ gpu: true }));
    expect(lines.length).toBe(8);
  });

  test("first line starts with ┌ and last line starts with └", () => {
    const lines = buildBox(makeSnapshot(), makeConfig());
    expect(joined(lines[0]).startsWith("┌")).toBe(true);
    expect(joined(lines[lines.length - 1]).startsWith("└")).toBe(true);
  });

  test("every line joined plain text has length 40", () => {
    const lines = buildBox(makeSnapshot(), makeConfig({ gpu: true }));
    for (const line of lines) {
      expect(joined(line).length).toBe(40);
    }
  });
});
