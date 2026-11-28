# Pi System Metrics Widget

This extension shows CPU, memory, network, disk, and temperature in a native Pi widget below the editor.

## Install

```bash
pi install git:github.com/ashik-maybe/pi-system-metrics-widget
```

## Use

Open Pi. The widget appears below the editor. Run `/sysmetrics` to toggle it.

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
