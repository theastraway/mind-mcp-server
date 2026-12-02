/**
 * Regression lock: every connecting agent is told, in the initialize
 * instructions, to keep the graph current after every task and session
 * (MIND Rule - Graph upkeep after every task and session, 2026-11-13).
 *
 * Run:
 *   cd mcp-server && npm run build && npx vitest run test/graph-upkeep.test.mjs
 */
import { test, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { SERVER_INSTRUCTIONS } = require("../dist/integration-guide.js");

test("session protocol carries the UPKEEP step after the logging step", () => {
  const protocol = SERVER_INSTRUCTIONS.indexOf("SESSION PROTOCOL — do this every session");
  const log = SERVER_INSTRUCTIONS.indexOf("3. AFTER completing non-trivial work", protocol);
  const upkeep = SERVER_INSTRUCTIONS.indexOf("4. UPKEEP", protocol);
  expect(protocol).toBeGreaterThan(-1);
  expect(log).toBeGreaterThan(protocol);
  expect(upkeep).toBeGreaterThan(log);
});

test("UPKEEP step names the fix-in-place rule and the Upkeep line", () => {
  expect(SERVER_INSTRUCTIONS).toMatch(/stale, wrong, duplicated or no longer relevant/);
  expect(SERVER_INSTRUCTIONS).toMatch(/Do not write a new note beside the stale one/);
  expect(SERVER_INSTRUCTIONS).toMatch(/owner correction fixes every record that carries the fact/);
  expect(SERVER_INSTRUCTIONS).toMatch(/"Upkeep: <records changed>"/);
});
