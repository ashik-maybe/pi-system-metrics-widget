# Pi System Metrics Widget

This extension shows CPU, memory, network, disk, and temperature in a native Pi widget above the editor.

## Features

- CPU package temperature with a 10-second cache.
- Opt-in GPU utilization, temperature, and VRAM. Off by default.
- Temperature cues use ! at 80 degrees Celsius and !! at 95 degrees Celsius.
- One responsive line above the editor.

## Install

```bash
pi install git:github.com/ashik-maybe/pi-system-metrics-widget
```

## Use

Open Pi. One metrics line appears above the editor. Run /sysmetrics to hide it. Run it again to show it.

## Configuration

The extension reads one JSON file at session start.

```json
{
  "temperatureUnit": "celsius",
  "gpu": false,
  "hidden": false
}
```

`temperatureUnit` accepts `celsius` or `fahrenheit`.

`gpu` is off unless true. GPU polling runs every 30 seconds. It may start a subprocess with a two-second timeout.

- `hidden` starts as false. Legacy collapsed values still load.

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
