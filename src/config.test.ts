import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig, parseConfig, saveConfig } from "./config";

describe("config", () => {
  test("parses hidden", () => {
    expect(parseConfig('{"hidden":true}')).toEqual({ hidden: true });
  });

  test("parses legacy collapsed", () => {
    expect(parseConfig('{"collapsed":true}')).toEqual({ hidden: true });
  });

  test("empty object defaults", () => {
    expect(parseConfig("{}")).toEqual({ hidden: false });
  });

  test("invalid JSON defaults", () => {
    expect(parseConfig("not json")).toEqual({ hidden: false });
  });

  test("save/load round trip", () => {
    const temp = mkdtempSync(join(tmpdir(), "pi-metrics-"));
    const prev = process.env.PI_CODING_AGENT_DIR;
    try {
      process.env.PI_CODING_AGENT_DIR = temp;
      saveConfig({ hidden: true });
      expect(loadConfig()).toEqual({ hidden: true });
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
