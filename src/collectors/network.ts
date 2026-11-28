import { readFileSync } from "node:fs"
import type { NetworkSample } from "../types"

const SKIP_IFACE = /^(veth|docker|br-|virbr|tun|tap|sit|vxlan)/

export function computeRate(
  current: number,
  previous: number,
  elapsedSeconds: number,
): number | null {
  if (elapsedSeconds <= 0 || current < previous) return null
  return (current - previous) / elapsedSeconds
}

export function parseNetDev(text: string): { rx: number; tx: number } | null {
  const lines = text.split(/\r?\n/)
  let rx = 0
  let tx = 0
  let found = false

  for (let i = 2; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const fields = line.split(/\s+/)
    if (fields.length < 10) continue

    const name = fields[0].replace(/:$/, "")
    if (name === "lo" || SKIP_IFACE.test(name)) continue

    const rxBytes = Number(fields[1])
    const txBytes = Number(fields[9])
    if (!Number.isFinite(rxBytes) || rxBytes < 0) continue
    if (!Number.isFinite(txBytes) || txBytes < 0) continue

    rx += rxBytes
    tx += txBytes
    found = true
  }

  return found ? { rx, tx } : null
}

export function createNetworkReader(): { read(): NetworkSample } {
  let prevRx: number | null = null
  let prevTx: number | null = null
  let prevAt: number | null = null

  return {
    read(): NetworkSample {
      if (process.platform !== "linux") {
        return { rx: 0, tx: 0, rxRate: null, txRate: null, reason: "linux only" }
      }

      let text: string
      try {
        text = readFileSync("/proc/net/dev", "utf8")
      } catch {
        return { rx: 0, tx: 0, rxRate: null, txRate: null, reason: "unavailable" }
      }

      const parsed = parseNetDev(text)
      if (!parsed) {
        return { rx: 0, tx: 0, rxRate: null, txRate: null, reason: "unavailable" }
      }

      const now = Date.now()
      const { rx, tx } = parsed

      if (prevRx === null || prevTx === null || prevAt === null) {
        prevRx = rx
        prevTx = tx
        prevAt = now
        return { rx, tx, rxRate: null, txRate: null, reason: null }
      }

      const elapsedSeconds = (now - prevAt) / 1000
      const rxRate = computeRate(rx, prevRx, elapsedSeconds)
      const txRate = computeRate(tx, prevTx, elapsedSeconds)

      prevRx = rx
      prevTx = tx
      prevAt = now

      return { rx, tx, rxRate, txRate, reason: null }
    },
  }
}
