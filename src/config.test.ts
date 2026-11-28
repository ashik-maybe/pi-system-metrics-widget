import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configPath, loadConfig, parseConfig, saveConfig } from "./config.ts";

describe("config", () => {
  test("parses valid config values", () => {
    expect(parseConfig('{"temperatureUnit":"fahrenheit","gpu":true,"collapsed":true}')).toEqual({
      temperatureUnit: "fahrenheit",
      gpu: true,
      collapsed: true,
    });
  });

  test("returns defaults for invalid json", () => {
    expect(parseConfig("not json")).toEqual({
      temperatureUnit: "celsius",
      gpu: false,
      collapsed: false,
    });
  });

  test("returns defaults for empty object", () => {
    expect(parseConfig("{}")).toEqual({
      temperatureUnit: "celsius",
      gpu: false,
      collapsed: false,
    });
  });

  test("configPath ends with system-metrics.json", () => {
    expect(configPath().endsWith("system-metrics.json")).toBe(true);
  });

  test("saveConfig writes config and loadConfig reads it", () => {
    const temp = mkdtempSync(join(tmpdir(), "pi-metrics-"));
    const prev = process.env.PI_CODING_AGENT_DIR;
    try {
      process.env.PI_CODING_AGENT_DIR = temp;
      saveConfig({ temperatureUnit: "fahrenheit", gpu: true, collapsed: true });
      expect(loadConfig()).toEqual({
        temperatureUnit: "fahrenheit",
        gpu: true,
        collapsed: true,
      });
    } finally {
      if (prev === undefined) {
        delete process.env.PI_CODING_AGENT_DIR;
      } else {
        process.env.PI_CODING_AGENT_DIR = prev;
      }
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
