import { describe, expect, it } from "bun:test"
import { parseThermalMilli, createThermalReader } from "./collectors/thermal"

describe("parseThermalMilli", () => {
  it("parseThermalMilli(\"49000\") returns 49", () => {
    expect(parseThermalMilli("49000")).toBe(49)
  })

  it("parseThermalMilli(\"0\") returns null", () => {
    expect(parseThermalMilli("0")).toBeNull()
  })

  it("parseThermalMilli(\"127000\") returns null", () => {
    expect(parseThermalMilli("127000")).toBeNull()
  })
})

describe("createThermalReader", () => {
  it("createThermalReader().read() returns valid reason and celsius", () => {
    const reading = createThermalReader().read()
    expect([null, "linux only", "unavailable"]).toContain(reading.reason)
    expect(reading.celsius === null || Number.isFinite(reading.celsius)).toBe(true)
  })
})
