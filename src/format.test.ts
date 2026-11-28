import { describe, expect, it } from "bun:test"

import { formatPercent, thresholdCue } from "./format"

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
