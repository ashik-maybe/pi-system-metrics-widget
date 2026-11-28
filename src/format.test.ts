import { describe, expect, it } from "bun:test"

import { formatBytes, formatCompactBytes, formatPercent, formatPercentPadded, formatRate, formatShortPercent, formatTemp, makeBar, shortReason, tempCue, thresholdCue } from "./format"
describe("format", () => {
  it("formatBytes(0) returns \"0 B\"", () => {
    expect(formatBytes(0)).toBe("0 B")
  })

  it("formatBytes(1024) returns \"1.0 KB\"", () => {
    expect(formatBytes(1024)).toBe("1.0 KB")
  })

  it("formatBytes(1536) returns \"1.5 KB\"", () => {
    expect(formatBytes(1536)).toBe("1.5 KB")
  })

  it("formatBytes(1048576) returns \"1.0 MB\"", () => {
    expect(formatBytes(1048576)).toBe("1.0 MB")
  })

  it("formatBytes(null) returns \"--\"", () => {
    expect(formatBytes(null)).toBe("--")
  })

  it("formatRate(2048) returns \"2.0 KB/s\"", () => {
    expect(formatRate(2048)).toBe("2.0 KB/s")
  })

  it("formatRate(null) returns \"--\"", () => {
    expect(formatRate(null)).toBe("--")
  })

  it("formatPercent(50) returns \"50%\"", () => {
    expect(formatPercent(50)).toBe("50%")
  })

  it("formatPercent(150) returns \"100%\"", () => {
    expect(formatPercent(150)).toBe("100%")
  })

  it("formatPercent(null) returns \"--\"", () => {
    expect(formatPercent(null)).toBe("--")
  })

  it("makeBar(50) contains six \"█\" and six \"░\"", () => {
    const bar = makeBar(50)
    expect(bar.split("█").length - 1).toBe(6)
    expect(bar.split("░").length - 1).toBe(6)
  })

  it("makeBar(null) contains zero \"█\" and twelve \"░\"", () => {
    const bar = makeBar(null)
    expect(bar.split("█").length - 1).toBe(0)
    expect(bar.split("░").length - 1).toBe(12)
  })

  it("makeBar(100, 4) returns \"████\"", () => {
    expect(makeBar(100, 4)).toBe("████")
  })

  it("formatPercentPadded(9) returns \"  9%\"", () => {
    expect(formatPercentPadded(9)).toBe("  9%")
  })

  it("formatPercentPadded(47) returns \" 47%\"", () => {
    expect(formatPercentPadded(47)).toBe(" 47%")
  })

  it("formatPercentPadded(100) returns \"100%\"", () => {
    expect(formatPercentPadded(100)).toBe("100%")
  })

  it("formatPercentPadded(null) returns \"  --\"", () => {
    expect(formatPercentPadded(null)).toBe("  --")
  })

  it("thresholdCue(69) returns \"  \"", () => {
    expect(thresholdCue(69)).toBe("  ")
  })

  it("thresholdCue(70) returns \" !\"", () => {
    expect(thresholdCue(70)).toBe(" !")
  })

  it("thresholdCue(90) returns \"!!\"", () => {
    expect(thresholdCue(90)).toBe("!!")
  })

  it("formatShortPercent(47) returns \"47\"", () => {
    expect(formatShortPercent(47)).toBe("47")
  })

  it("formatShortPercent(null) returns \"--\"", () => {
    expect(formatShortPercent(null)).toBe("--")
  })

  it("formatTemp(49, \"celsius\") returns \"49°C\"", () => {
    expect(formatTemp(49, "celsius")).toBe("49°C")
  })

  it("formatTemp(49, \"fahrenheit\") returns \"120°F\"", () => {
    expect(formatTemp(49, "fahrenheit")).toBe("120°F")
  })

  it("formatTemp(null) returns \"--\"", () => {
    expect(formatTemp(null)).toBe("--")
  })

  it("tempCue(null) returns \"  \"", () => {
    expect(tempCue(null)).toBe("  ")
  })

  it("tempCue(79) returns \"  \"", () => {
    expect(tempCue(79)).toBe("  ")
  })

  it("tempCue(80) returns \" !\"", () => {
    expect(tempCue(80)).toBe(" !")
  })

  it("tempCue(95) returns \"!!\"", () => {
    expect(tempCue(95)).toBe("!!")
  })

  it("shortReason(\"linux only\") returns \"linux\"", () => {
    expect(shortReason("linux only")).toBe("linux")
  })

  it("shortReason(null) returns \"\"", () => {
    expect(shortReason(null)).toBe("")
  })

  it("formatCompactBytes(0) returns \"0B\"", () => {
    expect(formatCompactBytes(0)).toBe("0B")
  })

  it("formatCompactBytes(1024) returns \"1.0K\"", () => {
    expect(formatCompactBytes(1024)).toBe("1.0K")
  })

  it("formatCompactBytes(1024 * 1024 * 1024 * 4.6) returns \"4.6G\"", () => {
    expect(formatCompactBytes(1024 * 1024 * 1024 * 4.6)).toBe("4.6G")
  })

  it("formatCompactBytes(null) returns \"--\"", () => {
    expect(formatCompactBytes(null)).toBe("--")
  })
})
