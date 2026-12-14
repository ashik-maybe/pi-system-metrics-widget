import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { createMetricsCollector } from "./src/metrics"
import { loadConfig, saveConfig } from "./src/config"
import { buildLine } from "./src/layout"
import { displaySignature } from "./src/format"
import type { Snapshot } from "./src/types"

const STATUS_KEY = "system-metrics"

export default function (pi: ExtensionAPI) {
  let timer: ReturnType<typeof setInterval> | undefined
  let snapshot: Snapshot | null = null
  let collector: ReturnType<typeof createMetricsCollector> | null = null
  let ui: any | undefined
  let currentConfig = loadConfig()
  let hidden = false
  let lastSignature: string | null = null

  function update() {
    if (hidden || !collector || !ui) return
    snapshot = collector.sample()
    const signature = displaySignature(snapshot)
    if (signature === lastSignature) return
    lastSignature = signature
    const segments = buildLine(snapshot, 10_000)
    const line = segments.map((seg: any) => ui.theme.fg(seg.tone, seg.text)).join("")
    ui.setStatus(STATUS_KEY, line)
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer)
      timer = undefined
    }
  }

  function startTimer() {
    stopTimer()
    timer = setInterval(update, currentConfig.intervalMs)
  }

  pi.registerCommand("sysmetrics", {
    description: "Toggle system metrics in the footer",
    handler: async (_args, ctx) => {
      hidden = !hidden
      currentConfig = { ...currentConfig, hidden } as typeof currentConfig
      saveConfig(currentConfig)
      if (hidden) {
        stopTimer()
        ctx.ui.setStatus(STATUS_KEY, undefined)
      } else {
        ui = ctx.ui
        update()
        startTimer()
      }
    },
  })

  pi.on("session_start", async (_event, ctx) => {
    if (!ctx.hasUI) return
    stopTimer()
    ui = ctx.ui
    currentConfig = loadConfig()
    hidden = (currentConfig as { hidden?: boolean }).hidden ?? false
    collector = createMetricsCollector()
    lastSignature = null

    if (!hidden) {
      update()
      startTimer()
    }
  })

  pi.on("session_shutdown", async (_event, ctx) => {
    stopTimer()
    ctx.ui.setStatus(STATUS_KEY, undefined)
    ui = undefined
  })
}
