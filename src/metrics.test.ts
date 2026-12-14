import { describe, expect, it } from "bun:test"
import { createMetricsCollector } from "./metrics"
import { parseMemInfo, readOsMemory } from "./collectors/memory"
import { parseCpuStat } from "./collectors/cpu"

describe("createMetricsCollector", () => {
  it("sample() has numeric at", () => {
    const snapshot = createMetricsCollector().sample()
    expect(typeof snapshot.at).toBe("number")
  })

  it("cpuPercent is null on first sample, then finite after a gap", async () => {
    const collector = createMetricsCollector()
    const first = collector.sample()
    await new Promise((resolve) => setTimeout(resolve, 100))
    const second = collector.sample()
    expect(first.cpuPercent).toBeNull()
    expect(Number.isFinite(second.cpuPercent)).toBe(true)
  })

  it("memPercent is between 0 and 100", () => {
    const snapshot = createMetricsCollector().sample()
    expect(snapshot.memPercent).toBeGreaterThanOrEqual(0)
    expect(snapshot.memPercent).toBeLessThanOrEqual(100)
  })

  it("parseMemInfo parses, zeroes, and clamps swap", () => {
    const withSwap = ["MemTotal: 1000 kB", "MemAvailable: 400 kB", "SwapTotal: 500 kB", "SwapFree: 200 kB"].join("\n")
    expect(parseMemInfo(withSwap)).toEqual({ total: 1024000, used: 614400, swapTotal: 512000, swapUsed: 307200 })

    const noSwap = ["MemTotal: 1000 kB", "MemAvailable: 400 kB"].join("\n")
    expect(parseMemInfo(noSwap)?.swapTotal).toBe(0)
    expect(parseMemInfo(noSwap)?.swapUsed).toBe(0)

    const inverted = ["MemTotal: 1000 kB", "MemAvailable: 400 kB", "SwapTotal: 100 kB", "SwapFree: 200 kB"].join("\n")
    expect(parseMemInfo(inverted)?.swapUsed).toBe(0)

    expect(readOsMemory()?.swapTotal).toBe(0)
    expect(readOsMemory()?.swapUsed).toBe(0)

    const noAvailable = ["MemTotal: 1000 kB", "MemFree: 100 kB", "Buffers: 50 kB", "Cached: 200 kB"].join("\n")
    expect(parseMemInfo(noAvailable)).toEqual({ total: 1024000, used: 665600, swapTotal: 0, swapUsed: 0 })
  })

  it("parseCpuStat finds the aggregate cpu line with or without preamble", () => {
    expect(parseCpuStat("cpu  100 0 50 850 0 0 0\ncpu0 1 1 1 1 0 0 0\n")).toEqual({ total: 1000, idle: 850 })
    expect(parseCpuStat("intr 0\ncpu  100 0 50 850 0 0 0\n")).toEqual({ total: 1000, idle: 850 })
    expect(parseCpuStat("intr 0\nctxt 0\n")).toBeNull()
  })

  it("snapshot has exactly the snapshot keys including byte fields", () => {
    const snapshot = createMetricsCollector().sample()
    expect(Object.keys(snapshot).sort()).toEqual([
      "at",
      "cpuPercent",
      "memPercent",
      "memTotal",
      "memUsed",
      "swapPercent",
      "swapTotal",
      "swapUsed",
    ])
    expect(snapshot.memUsed).toBeGreaterThanOrEqual(0)
    expect(snapshot.memTotal).toBeGreaterThan(0)
    expect(snapshot.memUsed).toBeLessThanOrEqual(snapshot.memTotal)
    expect(snapshot.swapUsed).toBeGreaterThanOrEqual(0)
    expect(snapshot.swapUsed).toBeLessThanOrEqual(snapshot.swapTotal)
  })

  it("swap fields are consistent: percent null without swap, 0-100 with swap", () => {
    const snapshot = createMetricsCollector().sample()
    expect(snapshot.swapTotal).toBeGreaterThanOrEqual(0)
    if (snapshot.swapTotal > 0) {
      expect(snapshot.swapPercent).not.toBeNull()
      expect(snapshot.swapPercent!).toBeGreaterThanOrEqual(0)
      expect(snapshot.swapPercent!).toBeLessThanOrEqual(100)
    } else {
      expect(snapshot.swapPercent).toBeNull()
    }
  })
})
