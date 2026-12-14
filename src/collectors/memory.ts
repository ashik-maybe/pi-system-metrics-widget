import { readFileSync } from "node:fs"
import { freemem, totalmem } from "node:os"
import type { MemorySample } from "../types"

export function parseMemInfo(text: string): MemorySample | null {
  const values = new Map<string, number>()

  for (const line of text.split("\n")) {
    const match = line.match(/^(\S+):\s+(\d+)\s+kB$/)
    if (!match) continue
    values.set(match[1], Number(match[2]) * 1024)
  }

  const total = values.get("MemTotal")
  if (total === undefined || !Number.isFinite(total)) return null

  let available = values.get("MemAvailable")
  if (available === undefined) {
    const free = values.get("MemFree") ?? 0
    const buffers = values.get("Buffers") ?? 0
    const cached = values.get("Cached") ?? 0
    available = free + buffers + cached
  }

  const used = Math.max(0, total - available)

  const swapTotal = values.get("SwapTotal") ?? 0
  const swapFree = values.get("SwapFree") ?? 0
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
