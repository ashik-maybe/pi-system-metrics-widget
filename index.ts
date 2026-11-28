import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui"
import { createMetricsCollector } from "./src/metrics"
import { loadConfig, saveConfig } from "./src/config"
import { buildLine } from "./src/layout"
import type { Snapshot } from "./src/types"

let requestRender: (() => void) | undefined
let currentConfig = loadConfig()
let hidden = false

export default function (pi: ExtensionAPI) {
  let timer: ReturnType<typeof setInterval> | undefined
  let snapshot: Snapshot | null = null

  const attachWidget = (ctx: any) => {
    ctx.ui.setWidget("system-metrics", (tui: any, theme: any) => {
      requestRender = () => tui.requestRender()
      return {
        invalidate() {},
        render(width: number) {
          const segments = buildLine(snapshot, currentConfig, width)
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
        ctx.ui.setWidget("system-metrics", undefined)
      } else {
        attachWidget(ctx)
        requestRender?.()
      }
    },
  })

  pi.on("session_start", async (_event, ctx) => {
    if (!ctx.hasUI) return
    currentConfig = loadConfig()
    hidden = (currentConfig as { hidden?: boolean }).hidden ?? false
    const collector = createMetricsCollector(process.cwd(), currentConfig)

    if (!hidden) {
      attachWidget(ctx)
    }

    const update = () => {
      snapshot = collector.sample()
      requestRender?.()
    }

    update()
    timer = setInterval(update, 2000)
  })

  pi.on("session_shutdown", async (_event, ctx) => {
    if (timer) clearInterval(timer)
    timer = undefined
    requestRender = undefined
    ctx.ui.setWidget("system-metrics", undefined)
  })
}
