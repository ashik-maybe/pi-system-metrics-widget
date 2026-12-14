import { createCpuReader } from "./collectors/cpu"
import { readMemory } from "./collectors/memory"
import type { Snapshot } from "./types"

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

export function createMetricsCollector(): { sample(): Snapshot } {
  const cpu = createCpuReader()

  return {
    sample(): Snapshot {
      const memory = readMemory()
      const cpuPercent = cpu.read()
      const memPercent =
        memory && memory.total > 0
          ? clampPercent((memory.used / memory.total) * 100)
          : null

      const swapPercent =
        memory && memory.swapTotal > 0
          ? clampPercent((memory.swapUsed / memory.swapTotal) * 100)
          : null

      return {
        at: Date.now(),
        cpuPercent: cpuPercent === null ? null : clampPercent(cpuPercent),
        memPercent,
        memUsed: memory?.used ?? 0,
        memTotal: memory?.total ?? 0,
        swapTotal: memory?.swapTotal ?? 0,
        swapUsed: memory?.swapUsed ?? 0,
        swapPercent,
      }
    },
  }
}
