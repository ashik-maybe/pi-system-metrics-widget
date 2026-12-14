import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig, parseConfig, saveConfig } from "./config";

describe("config", () => {
  test("parses hidden", () => {
    expect(parseConfig('{"hidden":true}')).toEqual({ hidden: true, intervalMs: 5000 });
  });

  test("parses legacy collapsed", () => {
    expect(parseConfig('{"collapsed":true}')).toEqual({ hidden: true, intervalMs: 5000 });
  });

  test("empty object defaults", () => {
    expect(parseConfig("{}")).toEqual({ hidden: false, intervalMs: 5000 });
  });

  test("invalid JSON defaults", () => {
    expect(parseConfig("not json")).toEqual({ hidden: false, intervalMs: 5000 });
  });

  test("parses intervalMs", () => {
    expect(parseConfig('{"intervalMs":2000}').intervalMs).toBe(2000);
  });

  test("clamps intervalMs to 1000..60000", () => {
    expect(parseConfig('{"intervalMs":10}').intervalMs).toBe(1000);
    expect(parseConfig('{"intervalMs":45000}').intervalMs).toBe(45_000);
    expect(parseConfig('{"intervalMs":999999}').intervalMs).toBe(60_000);
  });

  test("falls back to default intervalMs for non-numbers", () => {
    expect(parseConfig('{"intervalMs":"fast"}').intervalMs).toBe(5000);
    expect(parseConfig('{"intervalMs":null}').intervalMs).toBe(5000);
  });

  test("save/load round trip", () => {
    const temp = mkdtempSync(join(tmpdir(), "pi-metrics-"));
    const prev = process.env.PI_CODING_AGENT_DIR;
    try {
      process.env.PI_CODING_AGENT_DIR = temp;
      saveConfig({ hidden: true, intervalMs: 2000 });
      expect(loadConfig()).toEqual({ hidden: true, intervalMs: 2000 });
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
