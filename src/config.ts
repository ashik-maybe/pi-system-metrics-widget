import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export type MetricConfig = {
  temperatureUnit: "celsius" | "fahrenheit";
  gpu: boolean;
  hidden: boolean;
};

export const DEFAULT_CONFIG: MetricConfig = {
  temperatureUnit: "celsius",
  gpu: false,
  hidden: false,
};

export function configPath(): string {
  const dir = process.env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent");
  return join(dir, "system-metrics.json");
}

export function parseConfig(text: string): MetricConfig {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const temperatureUnit = parsed.temperatureUnit === "fahrenheit" ? "fahrenheit" : DEFAULT_CONFIG.temperatureUnit;
    const gpu = typeof parsed.gpu === "boolean" ? parsed.gpu : DEFAULT_CONFIG.gpu;
    const hidden =
      typeof parsed.hidden === "boolean"
        ? parsed.hidden
        : typeof parsed.collapsed === "boolean"
          ? parsed.collapsed
          : DEFAULT_CONFIG.hidden;
    return { temperatureUnit, gpu, hidden };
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
