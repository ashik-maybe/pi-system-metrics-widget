import { readFileSync, readdirSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { join } from "node:path"
import type { MetricConfig } from "../config"

export type GpuReading = {
  name: string | null
  util: number | null
  tempC: number | null
  memUsed: number | null
  memTotal: number | null
  reason: string | null
}

const MIB = 1048576
const CACHE_MS = 30_000

function disabled(): GpuReading {
  return { name: null, util: null, tempC: null, memUsed: null, memTotal: null, reason: "disabled" }
}

function unavailable(): GpuReading {
  return { name: null, util: null, tempC: null, memUsed: null, memTotal: null, reason: "unavailable" }
}

export function parseNvidiaSmi(text: string): GpuReading | null {
  try {
    const line = text.split("\n").find((l) => l.trim().length > 0)
    if (!line) return null

    const parts = line.split(",").map((p) => p.trim())
    if (parts.length < 5) return null

    const tail = parts.slice(-4)
    const name = parts.slice(0, -4).join(",").trim()
    if (!name) return null

    const nums = tail.map((v) => Number(v))
    if (nums.some((v) => !Number.isFinite(v))) return null

    const [tempC, util, memUsedMib, memTotalMib] = nums
    return {
      name,
      util,
      tempC,
      memUsed: memUsedMib * MIB,
      memTotal: memTotalMib * MIB,
      reason: null,
    }
  } catch {
    return null
  }
}

export function parseRocmSmi(text: string): GpuReading | null {
  try {
    const cleaned = text.replace(/\([^)]*\)/g, "")
    const temp = cleaned.match(/Temperature[^0-9]*(\d+(?:\.\d+)?)/i)
    const util = cleaned.match(/GPU use[^0-9]*(\d+(?:\.\d+)?)/i)
    const used = cleaned.match(/VRAM Used Memory[^0-9]*(\d+(?:\.\d+)?)/i)
    const total = cleaned.match(/VRAM Total Memory[^0-9]*(\d+(?:\.\d+)?)/i)

    if (!temp && !util && !used && !total) return null

    const toNum = (m: RegExpMatchArray | null): number | null => {
      if (!m) return null
      const v = Number(m[1])
      return Number.isFinite(v) ? v : null
    }

    const memUsedMib = toNum(used)
    const memTotalMib = toNum(total)

    return {
      name: null,
      util: toNum(util),
      tempC: toNum(temp),
      memUsed: memUsedMib === null ? null : memUsedMib * MIB,
      memTotal: memTotalMib === null ? null : memTotalMib * MIB,
      reason: null,
    }
  } catch {
    return null
  }
}

export function parseSysfsNumber(text: string): number | null {
  const v = Number(text.trim())
  if (!Number.isFinite(v) || v < 0) return null
  return v
}

type SysfsSource = {
  kind: "sysfs"
  device: string
  tempPath: string | null
}

type CmdSource = {
  kind: "nvidia-smi" | "rocm-smi"
}

type Source = SysfsSource | CmdSource

function findSysfsTemp(device: string): string | null {
  try {
    const hwmonBase = join(device, "hwmon")
    const hwmons = readdirSync(hwmonBase)
      .filter((e) => e.startsWith("hwmon"))
      .sort()
    for (const hwmon of hwmons) {
      try {
        const dir = join(hwmonBase, hwmon)
        const entries = readdirSync(dir)
          .filter((e) => e.startsWith("temp") && e.endsWith("_input"))
          .sort()
        if (entries.length > 0) return join(dir, entries[0])
      } catch {
        // Skip unreadable hwmon.
      }
    }
  } catch {
    // Hwmon unavailable.
  }
  return null
}

function detectSysfs(): SysfsSource | null {
  try {
    const base = "/sys/class/drm"
    const cards = readdirSync(base)
      .filter((e) => /^card\d+$/.test(e))
      .sort()
    for (const card of cards) {
      const device = join(base, card, "device")
      try {
        const entries = readdirSync(device)
        const hasMetric =
          entries.includes("gpu_busy_percent") ||
          entries.includes("mem_info_vram_used") ||
          entries.includes("mem_info_vram_total")
        if (!hasMetric) continue
        return { kind: "sysfs", device, tempPath: findSysfsTemp(device) }
      } catch {
        // Skip unreadable device.
      }
    }
  } catch {
    // DRM class unavailable.
  }
  return null
}

function readSysfsFile(path: string): number | null {
  try {
    return parseSysfsNumber(readFileSync(path, "utf8"))
  } catch {
    return null
  }
}

function readSysfs(source: SysfsSource): GpuReading | null {
  try {
    const util = readSysfsFile(join(source.device, "gpu_busy_percent"))
    const memUsed = readSysfsFile(join(source.device, "mem_info_vram_used"))
    const memTotal = readSysfsFile(join(source.device, "mem_info_vram_total"))
    const tempRaw = source.tempPath ? readSysfsFile(source.tempPath) : null
    const tempC = tempRaw === null ? null : Math.round(tempRaw / 1000)

    if (util === null && memUsed === null && memTotal === null && tempC === null) return null

    return {
      name: null,
      util,
      tempC,
      memUsed,
      memTotal,
      reason: null,
    }
  } catch {
    return null
  }
}

const EXEC_OPTS = {
  timeout: 2000,
  encoding: "utf8" as const,
  maxBuffer: 65536,
  stdio: ["ignore", "pipe", "ignore"] as ["ignore", "pipe", "ignore"],
}

function tryNvidiaSmi(): GpuReading | null {
  try {
    const text = execFileSync(
      "nvidia-smi",
      [
        "--query-gpu=name,temperature.gpu,utilization.gpu,memory.used,memory.total",
        "--format=csv,noheader,nounits",
      ],
      EXEC_OPTS,
    )
    return parseNvidiaSmi(text)
  } catch {
    return null
  }
}

function tryRocmSmi(): GpuReading | null {
  try {
    const text = execFileSync("rocm-smi", ["--showtemp", "--showuse", "--showmeminfo", "vram"], EXEC_OPTS)
    return parseRocmSmi(text)
  } catch {
    return null
  }
}

function detectSource(): { source: Source | null; reading: GpuReading | null } {
  const sysfs = detectSysfs()
  if (sysfs) return { source: sysfs, reading: null }

  const nvidia = tryNvidiaSmi()
  if (nvidia) return { source: { kind: "nvidia-smi" }, reading: nvidia }

  const rocm = tryRocmSmi()
  if (rocm) return { source: { kind: "rocm-smi" }, reading: rocm }

  return { source: null, reading: null }
}

export function createGpuReader(config: MetricConfig): { read(): GpuReading } {
  if (config.gpu !== true) {
    return {
      read(): GpuReading {
        return disabled()
      },
    }
  }

  let source: Source | null | undefined
  let cached: GpuReading | null = null
  let cachedAt = 0

  return {
    read(): GpuReading {
      const now = Date.now()
      if (cached && now - cachedAt < CACHE_MS) return cached

      try {
        if (source === undefined) {
          const detected = detectSource()
          source = detected.source
          if (detected.reading) {
            cached = detected.reading
            cachedAt = now
            return cached
          }
        }

        let reading: GpuReading | null = null
        if (!source) {
          reading = null
        } else if (source.kind === "sysfs") {
          reading = readSysfs(source)
        } else if (source.kind === "nvidia-smi") {
          reading = tryNvidiaSmi()
        } else {
          reading = tryRocmSmi()
        }

        if (!reading) {
          cached = unavailable()
          cachedAt = now
          return cached
        }

        cached = reading
        cachedAt = now
        return cached
      } catch {
        cached = unavailable()
        cachedAt = now
        return cached
      }
    },
  }
}
