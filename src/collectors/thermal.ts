import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

export type ThermalReading = {
  celsius: number | null
  source: string | null
  reason: string | null
}

export function parseThermalMilli(text: string): number | null {
  const raw = Number(text.trim())
  if (!Number.isFinite(raw) || raw <= 0) return null
  const celsius = Math.round(raw / 1000)
  if (celsius > 110) return null
  return celsius
}

export function findThermalSource(): { path: string; source: string } | null {
  if (process.platform !== "linux") return null

  // 1. x86_pkg_temp thermal zone
  try {
    const base = "/sys/class/thermal"
    for (const entry of readdirSync(base)) {
      if (!entry.startsWith("thermal_zone")) continue
      try {
        const type = readFileSync(join(base, entry, "type"), "utf8").trim()
        if (type === "x86_pkg_temp") {
          return { path: join(base, entry, "temp"), source: "pkg" }
        }
      } catch {
        // Skip unreadable zone.
      }
    }
  } catch {
    // Thermal class unavailable.
  }

  // 2. coretemp hwmon
  try {
    const base = "/sys/class/hwmon"
    for (const entry of readdirSync(base)) {
      if (!entry.startsWith("hwmon")) continue
      try {
        const name = readFileSync(join(base, entry, "name"), "utf8").trim()
        if (name === "coretemp") {
          return { path: join(base, entry, "temp1_input"), source: "pkg" }
        }
      } catch {
        // Skip unreadable hwmon.
      }
    }
  } catch {
    // Hwmon class unavailable.
  }

  // 3. Any thermal zone with sane value
  try {
    const base = "/sys/class/thermal"
    for (const entry of readdirSync(base)) {
      if (!entry.startsWith("thermal_zone")) continue
      try {
        const path = join(base, entry, "temp")
        const value = parseThermalMilli(readFileSync(path, "utf8"))
        if (value !== null) {
          return { path, source: "zone" }
        }
      } catch {
        // Skip unreadable zone.
      }
    }
  } catch {
    // Thermal class unavailable.
  }

  return null
}

export function createThermalReader(): { read(): ThermalReading } {
  const found = findThermalSource()
  let cached: ThermalReading | null = null
  let cachedAt = 0

  if (!found) {
    const reason = process.platform !== "linux" ? "linux only" : "unavailable"
    return {
      read(): ThermalReading {
        return { celsius: null, source: null, reason }
      },
    }
  }

  return {
    read(): ThermalReading {
      const now = Date.now()
      if (cached && now - cachedAt < 10_000) {
        return cached
      }

      try {
        const celsius = parseThermalMilli(readFileSync(found.path, "utf8"))
        if (celsius === null) {
          return { celsius: null, source: null, reason: "unavailable" }
        }
        cached = { celsius, source: found.source, reason: null }
        cachedAt = now
        return cached
      } catch {
        return { celsius: null, source: null, reason: "unavailable" }
      }
    },
  }
}
