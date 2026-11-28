import { describe, expect, it } from "bun:test"
import { DEFAULT_CONFIG } from "../config"
import { createGpuReader, parseNvidiaSmi, parseRocmSmi, parseSysfsNumber } from "./gpu"

describe("gpu", () => {
  it('parseNvidiaSmi("RTX 3080, 49, 47, 4300, 12288") returns parsed values', () => {
    expect(parseNvidiaSmi("RTX 3080, 49, 47, 4300, 12288")).toEqual({
      name: "RTX 3080",
      tempC: 49,
      util: 47,
      memUsed: 4300 * 1048576,
      memTotal: 12288 * 1048576,
      reason: null,
    })
  })

  it('parseNvidiaSmi("bad") returns null', () => {
    expect(parseNvidiaSmi("bad")).toBeNull()
  })

  it("parseRocmSmi returns parsed values", () => {
    expect(
      parseRocmSmi(
        "Temperature (GPU0): 55.0 C\nGPU use: 62%\nVRAM Total Memory (B): 12288\nVRAM Used Memory (B): 4300",
      ),
    ).toEqual({
      name: null,
      tempC: 55,
      util: 62,
      memUsed: 4300 * 1048576,
      memTotal: 12288 * 1048576,
      reason: null,
    })
  })

  it('parseRocmSmi("nothing here") returns null', () => {
    expect(parseRocmSmi("nothing here")).toBeNull()
  })

  it('parseSysfsNumber("47000") returns 47000', () => {
    expect(parseSysfsNumber("47000")).toBe(47000)
  })

  it('parseSysfsNumber("bad") returns null', () => {
    expect(parseSysfsNumber("bad")).toBeNull()
  })

  it("createGpuReader(DEFAULT_CONFIG).read() returns disabled", () => {
    expect(createGpuReader(DEFAULT_CONFIG).read()).toEqual({
      name: null,
      tempC: null,
      util: null,
      memUsed: null,
      memTotal: null,
      reason: "disabled",
    })
  })
})
