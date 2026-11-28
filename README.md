# Pi System Metrics Widget

This extension shows CPU and memory percentages in a native Pi widget above the editor.

![CPU and memory line above the Pi editor](assets/bottom-bar.png)

## Features

- CPU and memory percentages only.
- One right-aligned line above the editor.
- Threshold colors. Accent below 70 percent. Warning at 70. Error at 90. Text labels always stay visible.
- `/sysmetrics` hides or shows the line.

## Install

```bash
pi install git:github.com/ashik-maybe/pi-system-metrics-widget
```

## Use

Open Pi. The line appears above the editor.
Run `/sysmetrics` to hide it. Run it again to show it.

## Configuration

The extension reads one JSON file at session start.

```json
{
  "hidden": false
}
```

- `hidden` starts as false.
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
