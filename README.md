# Pi System Metrics Widget

This extension shows CPU, memory, network, disk, and temperature in a native Pi widget above the editor.

## Preview

Compact view. CPU and memory only.

```text
┌─ CPU 33% · MEM 67% ─┐
```

Expanded view. All metrics. GPU rows are optional.

```text
┌──────────────────────────────────────┐
│ CPU  44%   ███░░░ 44°C               │
│ MEM  65%   ████░░ 4.9G/7.5G          │
│ NET ↓267 B/s ↑235 B/s                │
│ DSK  65%   ████░░ 152.1G/233.4G      │
└──────────────────────────────────────┘
```

## Features

- CPU package temperature with a 10-second cache.
- Opt-in GPU utilization, temperature, and VRAM. Off by default.
- Temperature cues use ! at 80 degrees Celsius and !! at 95 degrees Celsius.
- Collapsed by default. One live summary line keeps the editor tall.

## Install

```bash
pi install git:github.com/ashik-maybe/pi-system-metrics-widget
```

## Use

Open Pi. A one-line summary appears above the editor. Run `/sysmetrics` to expand the full widget. Run it again to collapse.

## Configuration

The extension reads one JSON file at session start.

```json
{
  "temperatureUnit": "celsius",
  "gpu": false,
  "collapsed": true
}
```

`temperatureUnit` accepts `celsius` or `fahrenheit`.

`gpu` is off unless true. GPU polling runs every 30 seconds. It may start a subprocess with a two-second timeout.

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
