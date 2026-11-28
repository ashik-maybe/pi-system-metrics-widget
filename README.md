# Pi System Metrics Widget

This extension shows CPU and memory percentages in a native Pi widget above the editor.

## Install

```bash
pi install git:github.com/ashik-maybe/pi-system-metrics-widget
```

## Use

Open Pi. One metrics line appears above the editor. Run `/sysmetrics` to hide it. Run it again to show it.

## Configuration

The extension reads one JSON file at session start.

```json
{
  "hidden": false
}
```

- `hidden` starts as false. Legacy `collapsed` values still load.

Use `PI_CODING_AGENT_DIR/system-metrics.json` when you set `PI_CODING_AGENT_DIR`. Otherwise, use `~/.pi/agent/system-metrics.json`.

You need a fresh Pi session after config edits.

## Requirements

- Pi coding agent.
- Linux for full metrics. Other systems show `--`.

## Development

```bash
bun test
bun scripts/smoke.ts
```

## License

MIT
