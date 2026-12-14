import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui"
import { createMetricsCollector } from "./src/metrics"
import { loadConfig, saveConfig } from "./src/config"
import { buildLine } from "./src/layout"
import { displaySignature } from "./src/format"
import type { Snapshot } from "./src/types"

export default function (pi: ExtensionAPI) {
  let timer: ReturnType<typeof setInterval> | undefined
  let snapshot: Snapshot | null = null
  let collector: ReturnType<typeof createMetricsCollector> | null = null
  let requestRender: (() => void) | undefined
  let currentConfig = loadConfig()
  let hidden = false
  let lastSignature: string | null = null

  function update() {
    if (hidden || !collector) return
    snapshot = collector.sample()
    const signature = displaySignature(snapshot)
    if (signature === lastSignature) return
    lastSignature = signature
    requestRender?.()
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

  const attachWidget = (ctx: any) => {
    ctx.ui.setWidget("system-metrics", (tui: any, theme: any) => {
      requestRender = () => tui.requestRender()
      return {
        invalidate() {},
        render(width: number) {
          const segments = buildLine(snapshot, width)
          const line = segments.map((seg: any) => theme.fg(seg.tone, seg.text)).join("")
          const pad = Math.max(0, width - visibleWidth(line))
          return [truncateToWidth(" ".repeat(pad) + line, width)]
        },
      }
    })
  }

  pi.registerCommand("sysmetrics", {
    description: "Toggle system metrics widget",
    handler: async (_args, ctx) => {
      hidden = !hidden
      currentConfig = { ...currentConfig, hidden } as typeof currentConfig
      saveConfig(currentConfig)
      if (hidden) {
        stopTimer()
        ctx.ui.setWidget("system-metrics", undefined)
      } else {
        attachWidget(ctx)
        update()
        startTimer()
      }
    },
  })

  pi.on("session_start", async (_event, ctx) => {
    if (!ctx.hasUI) return
    stopTimer()
    currentConfig = loadConfig()
    hidden = (currentConfig as { hidden?: boolean }).hidden ?? false
    collector = createMetricsCollector()
    lastSignature = null

    if (!hidden) {
      attachWidget(ctx)
      update()
      startTimer()
    }
  })

  pi.on("session_shutdown", async (_event, ctx) => {
    stopTimer()
    requestRender = undefined
    ctx.ui.setWidget("system-metrics", undefined)
  })
}
