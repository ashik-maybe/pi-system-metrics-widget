import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"

export default function (pi: ExtensionAPI) {
  pi.on("session_start", async (_event, ctx) => {
    if (!ctx.hasUI) return
    ctx.ui.setWidget("system-metrics", ["▼ System"], {
      placement: "belowEditor",
    })
  })

  pi.on("session_shutdown", async (_event, ctx) => {
    ctx.ui.setWidget("system-metrics", undefined)
  })
}
