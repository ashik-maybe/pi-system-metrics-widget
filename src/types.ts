export type CpuSample = {
  total: number
  idle: number
}

export type MemorySample = {
  total: number
  used: number
  swapTotal: number
  swapUsed: number
}

export type Snapshot = {
  at: number
  cpuPercent: number | null
  memPercent: number | null
  memUsed: number
  memTotal: number
  swapTotal: number
  swapUsed: number
  swapPercent: number | null
}
