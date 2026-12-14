import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export type MetricConfig = {
  hidden: boolean;
  intervalMs: number;
};

export const DEFAULT_CONFIG: MetricConfig = {
  hidden: false,
  intervalMs: 5000,
};

export function configPath(): string {
  const dir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent");
  return join(dir, "system-metrics.json");
}

function parseIntervalMs(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_CONFIG.intervalMs;
  return Math.min(60_000, Math.max(1000, Math.round(value)));
}

export function parseConfig(text: string): MetricConfig {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const hidden =
      typeof parsed.hidden === "boolean"
        ? parsed.hidden
        : typeof parsed.collapsed === "boolean"
          ? parsed.collapsed
          : DEFAULT_CONFIG.hidden;
    return { hidden, intervalMs: parseIntervalMs(parsed.intervalMs) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function loadConfig(): MetricConfig {
  try {
    return parseConfig(readFileSync(configPath(), "utf8"));
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(config: MetricConfig): void {
  try {
    const path = configPath();
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(config, null, 2) + "\n", "utf8");
  } catch {
    // Ignore errors.
  }
}
