import { describe, expect, test } from "bun:test";
import { configPath, parseConfig } from "./config.ts";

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
});
