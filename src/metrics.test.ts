import { describe, expect, it } from "bun:test"
import { createMetricsCollector } from "./metrics"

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

  it("snapshot has exactly the keys at, cpuPercent, and memPercent", () => {
    const snapshot = createMetricsCollector().sample()
    expect(Object.keys(snapshot).sort()).toEqual(["at", "cpuPercent", "memPercent"])
  })
})
