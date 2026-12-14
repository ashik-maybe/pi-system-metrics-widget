import { readFileSync } from "node:fs"
import { cpus } from "node:os"
import type { CpuSample } from "../types"

export function parseCpuStat(text: string): CpuSample | null {
  let start = text.startsWith("cpu ") ? 0 : text.indexOf("\ncpu ")
  if (start === -1) return null
  if (start > 0) start += 1
  const end = text.indexOf("\n", start)
  const line = text.slice(start, end === -1 ? text.length : end)

  const fields = line.trim().split(/\s+/).slice(1).map(Number)
  if (fields.length < 5) return null
  if (fields.some((v) => !Number.isFinite(v))) return null

  const total = fields.reduce((sum, v) => sum + v, 0)
  const idle = fields[3] + fields[4]
  return { total, idle }
}

export function computeCpuPercent(current: CpuSample, previous: CpuSample): number | null {
  const totalDelta = current.total - previous.total
  const idleDelta = current.idle - previous.idle
  if (totalDelta <= 0) return null
  const percent = ((totalDelta - idleDelta) / totalDelta) * 100
  return Math.min(100, Math.max(0, percent))
}

export function readOsCpus(): CpuSample | null {
  const list = cpus()
  if (list.length === 0) return null

  let total = 0
  let idle = 0
  for (const cpu of list) {
    const { user, nice, sys, idle: cpuIdle, irq } = cpu.times
    total += user + nice + sys + cpuIdle + irq
    idle += cpuIdle
  }

  if (!Number.isFinite(total) || !Number.isFinite(idle)) return null
  return { total, idle }
}

export function createCpuReader(): { read(): number | null } {
  let prev: CpuSample | null = null

  return {
    read(): number | null {
      try {
        let sample: CpuSample | null = null
        if (process.platform === "linux") {
          try {
            sample = parseCpuStat(readFileSync("/proc/stat", "utf8"))
          } catch {
            sample = null
          }
          if (!sample) sample = readOsCpus()
        } else {
          sample = readOsCpus()
        }

        if (!sample) return null
        if (!prev) {
          prev = sample
          return null
        }

        const percent = computeCpuPercent(sample, prev)
        prev = sample
        return percent
      } catch {
        return null
      }
    },
  }
}
