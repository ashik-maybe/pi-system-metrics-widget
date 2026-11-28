import { createCpuReader } from "./collectors/cpu"
import { readDisk } from "./collectors/disk"
import { createGpuReader } from "./collectors/gpu"
import { readMemory } from "./collectors/memory"
import { createNetworkReader } from "./collectors/network"
import { createThermalReader } from "./collectors/thermal"
import { DEFAULT_CONFIG, type MetricConfig } from "./config"
import type { Snapshot } from "./types"

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

export function createMetricsCollector(path: string, config: MetricConfig = DEFAULT_CONFIG): { sample(): Snapshot } {
  const cpu = createCpuReader()
  const network = createNetworkReader()
  const thermal = createThermalReader()
  const gpu = createGpuReader(config)

  return {
    sample(): Snapshot {
      const memory = readMemory()
      const disk = readDisk(path)
      const cpuPercent = cpu.read()
      const net = network.read()
      const temp = thermal.read()
      const g = gpu.read()

      const memPercent =
        memory && memory.total > 0
          ? clampPercent((memory.used / memory.total) * 100)
          : null

      return {
        at: Date.now(),
        cpuPercent: cpuPercent === null ? null : clampPercent(cpuPercent),
        memUsed: memory?.used ?? 0,
        memTotal: memory?.total ?? 0,
        memPercent,
        rx: net.rx,
        tx: net.tx,
        rxRate: net.rxRate,
        txRate: net.txRate,
        networkReason: net.reason,
        diskUsed: disk?.used ?? 0,
        diskTotal: disk?.total ?? 0,
        diskPercent: disk ? clampPercent(disk.percent) : null,
        diskPath: path,
        tempC: temp.celsius,
        tempSource: temp.source,
        tempReason: temp.reason,
        gpuName: g.name,
        gpuUtil: g.util,
        gpuTempC: g.tempC,
        gpuMemUsed: g.memUsed,
        gpuMemTotal: g.memTotal,
        gpuReason: g.reason,
      }
    },
  }
}
