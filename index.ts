import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { createMetricsCollector } from "./src/metrics"
import { loadConfig, saveConfig } from "./src/config"
import {
  formatBytes,
  formatRate,
  formatPercentPadded,
  thresholdCue,
  makeBar,
  formatTemp,
  tempCue,
  shortReason,
  formatShortPercent,
} from "./src/format"
import { metricColor, heatColor, muted, accent } from "./src/theme"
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
      const cpuRow = metricColor(theme, `CPU  ${formatPercentPadded(s?.cpuPercent ?? null)}${thresholdCue(s?.cpuPercent ?? null)} ${makeBar(s?.cpuPercent ?? null)}`, s?.cpuPercent ?? null)
      const cpuTemp = s?.tempReason == null
        ? heatColor(theme, `     TEMP ${formatTemp(s?.tempC ?? null, currentConfig.temperatureUnit)}${tempCue(s?.tempC)}`, s?.tempC ?? null)
        : muted(theme, `     TEMP -- (${shortReason(s?.tempReason)})`)
      const memRow = metricColor(theme, `MEM  ${formatPercentPadded(s?.memPercent ?? null)}${thresholdCue(s?.memPercent ?? null)} ${makeBar(s?.memPercent ?? null)}`, s?.memPercent ?? null)
      const memDetail = muted(theme, `     ${formatBytes(s?.memUsed ?? 0)} / ${formatBytes(s?.memTotal ?? 0)}`)
      const netRow = accent(theme, s?.networkReason ? `NET  -- (${shortReason(s?.networkReason)})` : `NET  ↓ ${formatRate(s?.rxRate ?? null)}  ↑ ${formatRate(s?.txRate ?? null)}`)
      const totRow = muted(theme, `     TOT  ↓ ${formatBytes(s?.rx ?? 0)}  ↑ ${formatBytes(s?.tx ?? 0)}`)
      const dskRow = metricColor(theme, `DSK  ${formatPercentPadded(s?.diskPercent ?? null)}${thresholdCue(s?.diskPercent ?? null)} ${makeBar(s?.diskPercent ?? null)}`, s?.diskPercent ?? null)
      const dskDetail = muted(theme, `     ${formatBytes(s?.diskUsed ?? 0)} / ${formatBytes(s?.diskTotal ?? 0)}`)
      const lines = [cpuRow, cpuTemp, memRow, memDetail, netRow, totRow, dskRow, dskDetail]
      if (currentConfig.gpu) {
        if (snapshot?.gpuReason && snapshot.gpuReason !== "disabled") {
          lines.push(muted(theme, `GPU  -- (${shortReason(snapshot.gpuReason)})`))
        } else {
          lines.push(metricColor(theme, `GPU  ${formatPercentPadded(snapshot?.gpuUtil ?? null)}${thresholdCue(snapshot?.gpuUtil ?? null)} ${makeBar(snapshot?.gpuUtil ?? null)}`, snapshot?.gpuUtil ?? null))
          lines.push(heatColor(theme, `     TEMP ${formatTemp(snapshot?.gpuTempC ?? null, currentConfig.temperatureUnit)}${tempCue(snapshot?.gpuTempC)}`, snapshot?.gpuTempC ?? null))
          lines.push(muted(theme, `     VRAM ${formatBytes(snapshot?.gpuMemUsed ?? 0)} / ${formatBytes(snapshot?.gpuMemTotal ?? 0)}`))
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
