export type CpuSample = {
  total: number
  idle: number
}

export type MemorySample = {
  total: number
  used: number
}

export type Snapshot = {
  at: number
  cpuPercent: number | null
  memPercent: number | null
}
