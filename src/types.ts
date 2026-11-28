export type CpuSample = {
  total: number
  idle: number
}

export type MemorySample = {
  total: number
  used: number
}

export type DiskSample = {
  total: number
  used: number
  percent: number
}

export type NetworkSample = {
  rx: number
  tx: number
  rxRate: number | null
  txRate: number | null
  reason: string | null
}

export type Snapshot = {
  at: number
  cpuPercent: number | null
  memUsed: number
  memTotal: number
  memPercent: number | null
  rx: number
  tx: number
  rxRate: number | null
  txRate: number | null
  networkReason: string | null
  diskUsed: number
  diskTotal: number
  diskPercent: number | null
  diskPath: string
  tempC: number | null
  tempSource: string | null
  tempReason: string | null
  gpuName: string | null
  gpuUtil: number | null
  gpuTempC: number | null
  gpuMemUsed: number | null
  gpuMemTotal: number | null
  gpuReason: string | null
}

export type MetricColor = any

export type MetricTheme = {
  text: {
    base: MetricColor
    muted: MetricColor
    faint: MetricColor
    feedback: {
      warning: { base: MetricColor }
      error: { base: MetricColor }
    }
  }
  hue: {
    accent: Record<number, MetricColor>
  }
}

export type MetricState = {
  collapsed: () => boolean
  toggle: () => void
}
