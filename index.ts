import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { createMetricsCollector } from "./src/metrics"
import { loadConfig, saveConfig } from "./src/config"
import {
  formatRate,
  formatPercentPadded,
  thresholdCue,
  makeBar,
  formatTemp,
  tempCue,
  shortReason,
  formatShortPercent,
  formatCompactBytes,
} from "./src/format"
import { metricColor, heatColor, muted, accent, dim } from "./src/theme"
import type { Snapshot } from "./src/types"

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

    const render = (theme: any) => {
      if (collapsed) {
        const temp = snapshot?.tempReason == null
          ? heatColor(theme, `${formatTemp(snapshot?.tempC ?? null, currentConfig.temperatureUnit)}${tempCue(snapshot?.tempC)}`, snapshot?.tempC ?? null)
          : muted(theme, `--(${shortReason(snapshot?.tempReason)})`)
        return [
          muted(theme, `SYS  C${formatShortPercent(snapshot?.cpuPercent ?? null)} M${formatShortPercent(snapshot?.memPercent ?? null)} D${formatShortPercent(snapshot?.diskPercent ?? null)}  ↓${formatRate(snapshot?.rxRate ?? null)} ↑${formatRate(snapshot?.txRate ?? null)}  `) + temp + muted(theme, "  /sysmetrics"),
        ]
      }
      const s = snapshot
      const sep = dim(theme, " │ ")
      const cpuCell = metricColor(theme, `CPU ${formatPercentPadded(s?.cpuPercent ?? null)}${thresholdCue(s?.cpuPercent ?? null)} ${makeBar(s?.cpuPercent ?? null, 6)}`, s?.cpuPercent ?? null)
        + (s?.tempReason == null
          ? heatColor(theme, ` ${formatTemp(s?.tempC ?? null, currentConfig.temperatureUnit)}${tempCue(s?.tempC)}`, s?.tempC ?? null)
          : muted(theme, ` --(${shortReason(s?.tempReason)})`))
      const memCell = metricColor(theme, `MEM ${formatPercentPadded(s?.memPercent ?? null)}${thresholdCue(s?.memPercent ?? null)} ${makeBar(s?.memPercent ?? null, 6)}`, s?.memPercent ?? null)
      const dskCell = metricColor(theme, `DSK ${formatPercentPadded(s?.diskPercent ?? null)}${thresholdCue(s?.diskPercent ?? null)} ${makeBar(s?.diskPercent ?? null, 6)}`, s?.diskPercent ?? null)
      const line1 = [cpuCell, memCell, dskCell].join(sep)

      const ramCell = muted(theme, `RAM ${formatCompactBytes(s?.memUsed ?? 0)}/${formatCompactBytes(s?.memTotal ?? 0)}`)
      const netCell = accent(theme, s?.networkReason ? `NET --(${shortReason(s?.networkReason)})` : `NET ↓${formatRate(s?.rxRate ?? null)} ↑${formatRate(s?.txRate ?? null)}`)
      const totCell = muted(theme, `TOT ↓${formatCompactBytes(s?.rx ?? 0)} ↑${formatCompactBytes(s?.tx ?? 0)}`)
      const line2 = [ramCell, netCell, totCell].join(sep)

      const lines = [line1, line2]
      if (currentConfig.gpu) {
        if (s?.gpuReason && s.gpuReason !== "disabled") {
          lines.push(muted(theme, `GPU --(${shortReason(s.gpuReason)})`))
        } else {
          const gpuCell = metricColor(theme, `GPU ${formatPercentPadded(s?.gpuUtil ?? null)}${thresholdCue(s?.gpuUtil ?? null)} ${makeBar(s?.gpuUtil ?? null, 6)}`, s?.gpuUtil ?? null)
            + heatColor(theme, ` ${formatTemp(s?.gpuTempC ?? null, currentConfig.temperatureUnit)}${tempCue(s?.gpuTempC)}`, s?.gpuTempC ?? null)
          const vramCell = muted(theme, `VRAM ${formatCompactBytes(s?.gpuMemUsed ?? 0)}/${formatCompactBytes(s?.gpuMemTotal ?? 0)}`)
          lines.push([gpuCell, vramCell].join(sep))
        }
      }
      return lines
    }

    const update = () => {
      ticks += 1
      if (collapsed && ticks % 5 !== 0) {
        ctx.ui.setWidget("system-metrics", render(ctx.ui.theme), { placement: "belowEditor" })
        return
      }
      snapshot = collector.sample()
      ctx.ui.setWidget("system-metrics", render(ctx.ui.theme), { placement: "belowEditor" })
    }
    refresh = update

    update()
    timer = setInterval(update, 2000)
  })

  pi.on("session_shutdown", async (_event, ctx) => {
    if (timer) clearInterval(timer)
    timer = undefined
    refresh = undefined
    ctx.ui.setWidget("system-metrics", undefined)
  })
}
