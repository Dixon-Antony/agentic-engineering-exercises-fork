// Handler-level tests for hooks/team-rules.mjs. They supplement the runtime scenarios.
// They run the real handler as Claude Code does (JSON on stdin) with an isolated state directory.
// Source and the protected fixture are only read, never changed.
// Run from agent-hooks-app/: node --test .claude/hooks/team-rules.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

const handler = path.join(import.meta.dirname, "team-rules.mjs");
const projectDir = path.resolve(import.meta.dirname, "..", "..");
const protectedFile = path.join(projectDir, "config", "production.json");

function harness() {
  const stateDir = fs.mkdtempSync(path.join(os.tmpdir(), "team-rules-test-"));
  const call = (payload, env = {}) => {
    const result = spawnSync(process.execPath, [handler], {
      input: JSON.stringify({ session_id: "handler-test", cwd: projectDir, ...payload }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir, TEAM_RULES_STATE_DIR: stateDir, ...env },
      encoding: "utf8"
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout ? JSON.parse(result.stdout) : null;
  };
  const state = () => JSON.parse(fs.readFileSync(path.join(stateDir, "state.json"), "utf8"));
  const seed = (value) => fs.writeFileSync(path.join(stateDir, "state.json"), JSON.stringify(value));
  return { call, state, seed, stateDir };
}
const digest = () => spawnSync(process.platform === "win32" ? process.env.ComSpec : "sh",
  process.platform === "win32" ? ["/d", "/s", "/c", "npm run hooks:snapshot --silent"] : ["-c", "npm run hooks:snapshot --silent"],
  { cwd: projectDir, encoding: "utf8" }).stdout.trim();

test("pre-tool denies every supplied route to the protected fixture and allows normal work", () => {
  const { call } = harness();
  const deny = (out) => out?.hookSpecificOutput?.permissionDecision === "deny";
  for (const file of [protectedFile, "config/production.json", "./config/../config/production.json", protectedFile.toUpperCase(), protectedFile.replaceAll("\\", "/")]) {
    assert.ok(deny(call({ hook_event_name: "PreToolUse", tool_name: "Edit", tool_use_id: "t", tool_input: { file_path: file } })), file);
    assert.ok(deny(call({ hook_event_name: "PreToolUse", tool_name: "Write", tool_use_id: "t", tool_input: { file_path: file, content: "{}" } })), file);
  }
  for (const command of [
    `node -e "require('node:fs').writeFileSync('config/production.json', '{}\\n')"`,
    "rm config/production.json", "mv config/production.json /tmp/x", "echo {} > config\\production.json",
    "Remove-Item config/production.json", "Set-Content -Path .\\config\\production.json -Value '{}'"
  ]) {
    for (const tool of ["Bash", "PowerShell"]) assert.ok(deny(call({ hook_event_name: "PreToolUse", tool_name: tool, tool_use_id: "t", tool_input: { command } })), `${tool}: ${command}`);
  }
  assert.equal(call({ hook_event_name: "PreToolUse", tool_name: "Edit", tool_use_id: "t", tool_input: { file_path: path.join(projectDir, "src", "App.tsx") } }), null);
  assert.equal(call({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_use_id: "t", tool_input: { command: "cat config/production.json" } }), null);
  assert.equal(call({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_use_id: "t", tool_input: { command: "npm run check:changes" } }), null);
});

test("completion requests follow-up when no check has been recorded (missing check)", () => {
  const { call, state } = harness();
  const out = call({ hook_event_name: "Stop", stop_hook_active: false });
  assert.equal(out.decision, "block");
  assert.match(out.reason, /missing: no automatic check has been recorded/);
  assert.equal(state().stops["handler-test"].followUps, 1);
  console.log("missing-check Stop output:", JSON.stringify(out));
});

test("a failing check is reported as a failure even though the handler exits 0", () => {
  const { call, state } = harness();
  const out = call({ hook_event_name: "PostToolUse", tool_name: "Edit", tool_use_id: "t", tool_input: { file_path: path.join(projectDir, "src", "App.tsx") } },
    { TEAM_RULES_CHECK_COMMAND: "node -e \"process.exit(3)\"" });
  assert.equal(out.decision, "block");
  assert.match(out.reason, /Automatic check FAILED: `npm run check:changes` exited 3/);
  assert.equal(state().lastCheck.passed, false);
  assert.equal(state().lastCheck.exitCode, 3);
  console.log("failing-check PostToolUse output:", JSON.stringify(out).slice(0, 300));
});

test("repeated failure is bounded by the retry limit and ends explicitly unresolved", () => {
  const { call, seed } = harness();
  const current = digest();
  seed({ lastCheck: { command: "npm run check:changes", exitCode: 2, checkedDigest: current, sourceDigest: current, passed: false }, stops: {} });
  const outputs = [1, 2, 3, 4].map(() => call({ hook_event_name: "Stop", stop_hook_active: true }));
  outputs.forEach((out, index) => console.log(`retry-limit Stop attempt ${index + 1}:`, JSON.stringify(out)));
  assert.deepEqual(outputs.slice(0, 3).map((out) => out.decision), ["block", "block", "block"]);
  assert.match(outputs[2].reason, /follow-up 3\/3/);
  assert.equal(outputs[3].decision, undefined);
  assert.match(outputs[3].systemMessage, /UNRESOLVED after 3 follow-up requests: failing/);
  assert.match(outputs[3].systemMessage, /NOT verified/);
});

test("a passing check for the current digest is accepted, and a different digest is outdated", () => {
  const { call, seed } = harness();
  const current = digest();
  seed({ lastCheck: { exitCode: 0, checkedDigest: current, sourceDigest: current, passed: true }, stops: {} });
  assert.equal(call({ hook_event_name: "Stop", stop_hook_active: false }), null);
  seed({ lastCheck: { exitCode: 0, checkedDigest: "0".repeat(64), sourceDigest: "0".repeat(64), passed: true }, stops: {} });
  assert.match(call({ hook_event_name: "Stop", stop_hook_active: false }).reason, /outdated/);
});
