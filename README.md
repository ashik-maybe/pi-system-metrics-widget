# Pi System Metrics Widget

This extension shows CPU, memory, and swap percentages in a native Pi widget above the editor.

![Metrics line above the Pi editor](assets/bottom-bar.png)

## Features

- CPU and memory percentages, plus swap when swap is configured. The SWP cell is hidden without swap and dropped first on narrow terminals.
- One right-aligned line above the editor.
- Threshold colors. Accent below 70 percent. Warning at 70. Error at 90. Text labels always stay visible.
- Polls every five seconds by default (configurable) and runs no timer while hidden.
- `/sysmetrics` hides or shows the line.

## Install

```bash
pi install git:github.com/ashik-maybe/pi-system-metrics-widget
```

## Use

Open Pi. The line appears above the editor.
Run `/sysmetrics` to hide it. Run it again to show it.
Polling stops while hidden and resumes when shown again.

## Configuration

The extension reads one JSON file at session start.

```json
{
  "hidden": false,
  "intervalMs": 5000
}
```

- `hidden` starts as false.
- `intervalMs` sets the poll interval in milliseconds. Default is `5000`, clamped to 1000–60000.
- Legacy `collapsed` values still load.
- The extension uses `PI_CODING_AGENT_DIR/system-metrics.json` when you set `PI_CODING_AGENT_DIR`. Otherwise, it uses `~/.pi/agent/system-metrics.json`.
- You need a fresh Pi session after config edits.

## Requirements

- Pi coding agent.
- Linux uses `/proc`. Other systems use Node OS APIs for CPU and memory.

## Development

```bash
bun test
bun scripts/smoke.ts
```

## License

MIT
