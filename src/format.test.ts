import { describe, expect, it } from "bun:test"

import { displaySignature, formatBytes, formatPercent, thresholdCue } from "./format"
import type { Snapshot } from "./types"

describe("format", () => {
  it("formatPercent(null)", () => {
    expect(formatPercent(null)).toBe("--")
  })

  it("formatPercent(150)", () => {
    expect(formatPercent(150)).toBe("100%")
  })

  it("formatPercent(50)", () => {
    expect(formatPercent(50)).toBe("50%")
  })

  it("thresholdCue(null)", () => {
    expect(thresholdCue(null)).toBe("  ")
  })

  it("thresholdCue(69)", () => {
    expect(thresholdCue(69)).toBe("  ")
  })

  it("thresholdCue(70)", () => {
    expect(thresholdCue(70)).toBe(" !")
  })

  it("thresholdCue(90)", () => {
    expect(thresholdCue(90)).toBe("!!")
  })

  it("formatBytes(0)", () => {
    expect(formatBytes(0)).toBe("0 B")
  })

  it("formatBytes(1024)", () => {
    expect(formatBytes(1024)).toBe("1.0 KB")
  })

  it("formatBytes(null)", () => {
    expect(formatBytes(null)).toBe("--")
  })
})

function makeSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    at: 0,
    cpuPercent: 10,
    memPercent: 20,
    memUsed: 1_000_000,
    memTotal: 8_000_000,
    swapTotal: 0,
    swapUsed: 0,
    swapPercent: null,
    ...overrides,
  }
}

describe("displaySignature", () => {
  it("matches when percents and bytes differ below display resolution", () => {
    const a = makeSnapshot({ cpuPercent: 10.2, memPercent: 20.3, memUsed: 1_000_000 })
    const b = makeSnapshot({ cpuPercent: 10.4, memPercent: 20.4, memUsed: 1_000_010 })
    expect(displaySignature(b)).toBe(displaySignature(a))
  })

  it("differs when formatted bytes change at the same percent", () => {
    const a = makeSnapshot({ memUsed: 1_000_000 })
    const b = makeSnapshot({ memUsed: 9_000_000 })
    expect(displaySignature(b)).not.toBe(displaySignature(a))
  })

  it("differs when a threshold cue flips at the same rounded percent", () => {
    const below = makeSnapshot({ cpuPercent: 69.9 })
    const above = makeSnapshot({ cpuPercent: 70.1 })
    expect(formatPercent(below.cpuPercent)).toBe(formatPercent(above.cpuPercent))
    expect(displaySignature(above)).not.toBe(displaySignature(below))
  })

  it("differs when swap appears", () => {
    const noSwap = makeSnapshot()
    const withSwap = makeSnapshot({ swapTotal: 8000, swapPercent: 0 })
    expect(displaySignature(withSwap)).not.toBe(displaySignature(noSwap))
  })
})
