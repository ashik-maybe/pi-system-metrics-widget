import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui"
import { createMetricsCollector } from "./src/metrics"
import { loadConfig, saveConfig } from "./src/config"
import { buildLine, buildBox } from "./src/layout"
import type { Snapshot } from "./src/types"

let requestRender: (() => void) | undefined
let refresh: (() => void) | undefined
let collapsed = false
let currentConfig = loadConfig()
let ticks = 0

export default function (pi: ExtensionAPI) {
  let timer: ReturnType<typeof setInterval> | undefined
  let snapshot: Snapshot | null = null

  pi.registerCommand("sysmetrics", {
    description: "Toggle system metrics widget",
    handler: async () => {
      collapsed = !collapsed
      currentConfig = { ...currentConfig, collapsed }
      saveConfig(currentConfig)
      refresh?.()
    },
  })

  pi.on("session_start", async (_event, ctx) => {
    if (!ctx.hasUI) return
    currentConfig = loadConfig()
    collapsed = currentConfig.collapsed
    const collector = createMetricsCollector(process.cwd(), currentConfig)

    ctx.ui.setWidget("system-metrics", (tui, theme) => {
      requestRender = () => tui.requestRender()
      return {
        invalidate() {},
        render(width: number): string[] {
          if (collapsed || width < 42) {
            const segments = buildLine(snapshot, currentConfig, false, width)
            const line = segments.map((seg) => theme.fg(seg.tone, seg.text)).join("")
            return [truncateToWidth(line, width)]
          }

          const rows = buildBox(snapshot, currentConfig)
          return rows.map((segments) => {
            const joined = segments.map((seg) => theme.fg(seg.tone, seg.text)).join("")
            const pad = Math.max(0, width - visibleWidth(joined))
            return truncateToWidth(" ".repeat(pad) + joined, width)
          })
        },
      }
    })

    const update = () => {
      ticks += 1
      if (collapsed && ticks % 5 !== 0) {
        requestRender?.()
        return
      }
      snapshot = collector.sample()
      requestRender?.()
    }
    refresh = update

    update()
    timer = setInterval(update, 2000)
  })

  pi.on("session_shutdown", async (_event, ctx) => {
    if (timer) clearInterval(timer)
    timer = undefined
    refresh = undefined
    requestRender = undefined
    ctx.ui.setWidget("system-metrics", undefined)
  })
}
