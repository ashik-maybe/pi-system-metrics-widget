import { describe, expect, it } from "bun:test"

import { displaySignature, formatPercent, thresholdCue } from "./format"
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
})

function makeSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    at: 0,
    cpuPercent: 10,
    memPercent: 20,
    swapTotal: 0,
    swapPercent: null,
    ...overrides,
  }
}

describe("displaySignature", () => {
  it("matches when percents differ below display resolution", () => {
    const a = makeSnapshot({ cpuPercent: 10.2, memPercent: 20.3 })
    const b = makeSnapshot({ cpuPercent: 10.4, memPercent: 20.4 })
    expect(displaySignature(b)).toBe(displaySignature(a))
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
