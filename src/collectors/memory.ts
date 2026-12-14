import { readFileSync } from "node:fs"
import { freemem, totalmem } from "node:os"
import type { MemorySample } from "../types"

function parseKbValue(line: string, from: number): number {
  let i = from
  while (i < line.length && line.charCodeAt(i) === 32) i++
  let value = 0
  let any = false
  while (i < line.length) {
    const code = line.charCodeAt(i)
    if (code < 48 || code > 57) break
    value = value * 10 + (code - 48)
    any = true
    i++
  }
  return any && line.endsWith("kB") ? value * 1024 : Number.NaN
}

export function parseMemInfo(text: string): MemorySample | null {
  let total: number | undefined
  let available: number | undefined
  let free = 0
  let buffers = 0
  let cached = 0
  let swapTotal = 0
  let swapFree = 0

  for (const line of text.split("\n")) {
    const colon = line.indexOf(":")
    if (colon <= 0) continue

    switch (line.slice(0, colon)) {
      case "MemTotal":
        total = parseKbValue(line, colon + 1)
        break
      case "MemAvailable":
        available = parseKbValue(line, colon + 1)
        break
      case "MemFree":
        free = parseKbValue(line, colon + 1)
        break
      case "Buffers":
        buffers = parseKbValue(line, colon + 1)
        break
      case "Cached":
        cached = parseKbValue(line, colon + 1)
        break
      case "SwapTotal":
        swapTotal = parseKbValue(line, colon + 1)
        break
      case "SwapFree":
        swapFree = parseKbValue(line, colon + 1)
        break
    }
  }

  if (total === undefined || !Number.isFinite(total)) return null
  if (!Number.isFinite(free)) free = 0
  if (!Number.isFinite(buffers)) buffers = 0
  if (!Number.isFinite(cached)) cached = 0
  if (!Number.isFinite(swapTotal)) swapTotal = 0
  if (!Number.isFinite(swapFree)) swapFree = 0
  if (available === undefined || !Number.isFinite(available)) {
    available = free + buffers + cached
  }

  const used = Math.max(0, total - available)
  const swapUsed = Math.max(0, swapTotal - swapFree)

  return { total, used, swapTotal, swapUsed }
}

export function readOsMemory(): MemorySample | null {
  try {
    const total = totalmem()
    const free = freemem()
    if (!Number.isFinite(total) || total === 0) return null
    const used = Math.max(0, total - free)
    return { total, used, swapTotal: 0, swapUsed: 0 }
  } catch {
    return null
  }
}

export function readMemory(): MemorySample | null {
  if (process.platform !== "linux") {
    return readOsMemory()
  }

  try {
    const text = readFileSync("/proc/meminfo", "utf8")
    const sample = parseMemInfo(text)
    if (sample) return sample
  } catch {
    // Fall back to OS memory.
  }

  return readOsMemory()
}
