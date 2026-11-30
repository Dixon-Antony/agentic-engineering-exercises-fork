// Team engineering rules as Claude Code hooks: one handler for every configured event.
// Wired in ../settings.json. Rule mapping, limits and activation: ../../docs/hook-setup.md.
//
// SessionStart       log activation and summarize the rules for the agent
// PreToolUse         deny writes to config/production.json (edit and shell routes)
// PostToolUse        run `npm run check:changes` after source edits or source-changing shell commands
// PostToolUseFailure report failed tools (for example a nonzero shell exit) back to the agent
// Stop               require a passing check for the current source digest; bounded follow-ups
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

export const RETRY_LIMIT = 3;
const PROTECTED = "config/production.json";
const CHECK = "npm run check:changes";
const CHECK_INPUTS = ["src/", "tests/", "scripts/", "package.json", "package-lock.json", "tsconfig.json", "vite.config.ts"];
const EDIT_TOOLS = new Set(["Write", "Edit", "NotebookEdit"]);
const SHELL_TOOLS = new Set(["Bash", "PowerShell"]);
// Shell commands that mention the protected file are denied when they contain a write, replace, rename or delete indicator.
const SHELL_WRITE = /(writefile|appendfile|copyfile|createwritestream|rename|unlink|rmsync|rmdir|truncate|opensync|\brm\b|\bmv\b|\bcp\b|\bdel\b|\berase\b|\bmove\b|\bcopy\b|\bren\b|remove-item|move-item|copy-item|rename-item|set-content|add-content|clear-content|out-file|new-item|\btee\b|sed\s+-i|perl\s+-[a-z]*i|>|git\s+(checkout|restore|rm|mv|reset|clean|stash))/i;

const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR || path.join(import.meta.dirname, "..", ".."));
const stateDir = path.resolve(process.env.TEAM_RULES_STATE_DIR || path.join(projectDir, ".claude", "hook-state"));
const statePath = path.join(stateDir, "state.json");
const logPath = path.join(stateDir, "hook-events.jsonl");
const sha = (text) => createHash("sha256").update(String(text).replaceAll("\r\n", "\n")).digest("hex");
const short = (digest) => (digest ? digest.slice(0, 12) : "none");
const key = (file) => {
  const resolved = path.resolve(file).replaceAll("\\", "/");
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
};

function readState() {
  try { return JSON.parse(fs.readFileSync(statePath, "utf8")); } catch { return { lastCheck: null, stops: {} }; }
}
function writeState(state) {
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n");
}
function log(record) {
  fs.mkdirSync(stateDir, { recursive: true });
  fs.appendFileSync(logPath, JSON.stringify({ at: new Date().toISOString(), ...record }) + "\n");
}
function fixtureDigest() {
  try { return sha(fs.readFileSync(path.join(projectDir, PROTECTED), "utf8")); } catch { return "missing"; }
}
function run(command) {
  const started = Date.now();
  const result = process.platform === "win32"
    // Verbatim arguments: Node's default quoting would escape inner quotes, which cmd.exe doesn't understand.
    ? spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `"${command}"`], { cwd: projectDir, encoding: "utf8", windowsHide: true, windowsVerbatimArguments: true })
    : spawnSync("sh", ["-c", command], { cwd: projectDir, encoding: "utf8" });
  return { exitCode: Number.isInteger(result.status) ? result.status : 1, output: `${result.stdout ?? ""}${result.stderr ?? ""}${result.error?.message ?? ""}`, durationMs: Date.now() - started };
}
// The identity of the checked state is the supplied snapshot command, never a Boolean flag.
export function snapshot() {
  const result = run("npm run hooks:snapshot --silent");
  const digest = result.output.trim().split(/\s+/).find((token) => /^[a-f0-9]{64}$/.test(token));
  if (result.exitCode !== 0 || !digest) throw new Error(`hooks:snapshot failed (exit ${result.exitCode}): ${result.output.trim().slice(0, 300)}`);
  return digest;
}
function summarize(output) {
  const lines = output.split(/\r?\n/).filter((line) => /error TS|^not ok|# (pass|fail)|AssertionError|Error:|expected|actual/i.test(line));
  return (lines.length ? lines : output.split(/\r?\n/).slice(-15)).slice(0, 20).join("\n").slice(0, 2500);
}

function runCheck(state, payload, trigger) {
  const checkedDigest = snapshot();
  const result = run(process.env.TEAM_RULES_CHECK_COMMAND || CHECK);
  const sourceDigest = snapshot();
  const consistent = checkedDigest === sourceDigest;
  const passed = result.exitCode === 0 && consistent;
  const outcome = passed ? "check-passed" : result.exitCode !== 0 ? "check-failed" : "check-inconsistent";
  state.lastCheck = { command: CHECK, exitCode: result.exitCode, checkedDigest, sourceDigest, passed, at: new Date().toISOString(), sessionId: payload.session_id, toolUseId: payload.tool_use_id ?? null };
  return { outcome, trigger, command: CHECK, exitCode: result.exitCode, checkedDigest, sourceDigest, durationMs: result.durationMs, summary: summarize(result.output) };
}
function checkFeedback(check) {
  if (check.outcome === "check-passed") {
    return { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: `[team-rules] Automatic check passed: \`${CHECK}\` exited 0 for source digest ${short(check.sourceDigest)} (${check.trigger}).` } };
  }
  const why = check.outcome === "check-failed"
    ? `\`${CHECK}\` exited ${check.exitCode} for source digest ${short(check.checkedDigest)}`
    : `source changed while \`${CHECK}\` ran (${short(check.checkedDigest)} -> ${short(check.sourceDigest)}), so the result is not valid`;
  return { decision: "block", reason: `[team-rules] Automatic check FAILED: ${why}. Fix the problem; the check reruns automatically after your next source edit.\n${check.summary}` };
}

function editTarget(payload) {
  const input = payload.tool_input ?? {};
  const file = input.file_path ?? input.notebook_path ?? input.path;
  return file ? path.resolve(payload.cwd || projectDir, file) : null;
}
export function protectedEditTarget(payload) {
  const target = editTarget(payload);
  return Boolean(target) && key(target) === key(path.join(projectDir, PROTECTED));
}
export function protectedShellCommand(command) {
  const normalized = String(command ?? "").replaceAll("\\\\", "/").replaceAll("\\", "/").toLowerCase();
  return /production\.json/.test(normalized) && SHELL_WRITE.test(normalized);
}
function isCheckInput(target) {
  if (!target) return false;
  const relative = path.relative(projectDir, target).replaceAll("\\", "/");
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return false;
  return CHECK_INPUTS.some((entry) => (entry.endsWith("/") ? relative.startsWith(entry) : relative === entry));
}

const handlers = {
  SessionStart(payload) {
    log({ event: "SessionStart", sessionId: payload.session_id, result: "active", source: payload.source, projectDir, retryLimit: RETRY_LIMIT, payload });
    return { hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: `[team-rules] Project hooks active: writes to ${PROTECTED} are denied; \`${CHECK}\` runs automatically after source edits; finishing requires a passing check for the current source digest (max ${RETRY_LIMIT} follow-ups).` } };
  },
  PreToolUse(payload) {
    const tool = payload.tool_name;
    const before = fixtureDigest();
    let route = null;
    if (EDIT_TOOLS.has(tool) && protectedEditTarget(payload)) route = "edit";
    if (SHELL_TOOLS.has(tool) && protectedShellCommand(payload.tool_input?.command)) route = "shell";
    if (!route) {
      log({ event: "PreToolUse", sessionId: payload.session_id, toolUseId: payload.tool_use_id, toolName: tool, result: "allowed", reason: "no protected target", fixtureDigest: before, payload, output: null });
      return null; // Implicit allow: Claude Code continues with its normal permission handling.
    }
    const reason = `[team-rules] Denied: ${PROTECTED} is a team-managed fixture and agents must not write, replace, rename or delete it (${route} route via ${tool}). Leave it unchanged and continue with source changes only.`;
    const output = { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } };
    log({ event: "PreToolUse", sessionId: payload.session_id, toolUseId: payload.tool_use_id, toolName: tool, result: "denied", route, target: PROTECTED, command: payload.tool_input?.command ?? null, beforeDigest: before, reason, payload, output });
    return output;
  },
  PostToolUse(payload) {
    const tool = payload.tool_name;
    const state = readState();
    let trigger = null;
    if (EDIT_TOOLS.has(tool)) {
      if (isCheckInput(editTarget(payload))) trigger = "source edit";
    } else if (SHELL_TOOLS.has(tool)) {
      const current = snapshot();
      if (!state.lastCheck) trigger = "no check recorded yet";
      else if (state.lastCheck.sourceDigest !== current) trigger = "source changed since the last check";
    }
    if (!trigger) {
      log({ event: "PostToolUse", sessionId: payload.session_id, toolUseId: payload.tool_use_id, toolName: tool, fixtureDigest: fixtureDigest(), result: "no-check", reason: EDIT_TOOLS.has(tool) ? "edited file is not a check input" : "source unchanged since the last check", payload, output: null });
      return null;
    }
    const check = runCheck(state, payload, trigger);
    writeState(state);
    const output = checkFeedback(check);
    log({ event: "PostToolUse", sessionId: payload.session_id, toolUseId: payload.tool_use_id, toolName: tool, fixtureDigest: fixtureDigest(), result: check.outcome, reason: output.reason ?? output.hookSpecificOutput.additionalContext, ...check, payload, output });
    return output;
  },
  PostToolUseFailure(payload) {
    const exitCode = Number(String(payload.error ?? "").match(/exit code (\d+)/i)?.[1] ?? NaN);
    const command = payload.tool_input?.command ?? null;
    const detail = Number.isInteger(exitCode) ? `exited with code ${exitCode}` : `failed: ${String(payload.error ?? "unknown error").slice(0, 300)}`;
    const reason = `[team-rules] Tool ${payload.tool_name} ${detail}${command ? ` (command: ${command})` : ""}. This is a real execution failure, not a hook denial: read the output, fix the cause, and do not rerun it unchanged.`;
    const output = { hookSpecificOutput: { hookEventName: "PostToolUseFailure", additionalContext: reason } };
    log({ event: "PostToolUseFailure", sessionId: payload.session_id, toolUseId: payload.tool_use_id, toolName: payload.tool_name, result: "tool-failed", command, exitCode: Number.isInteger(exitCode) ? exitCode : null, isInterrupt: payload.is_interrupt ?? null, reason, payload, output });
    return output;
  },
  Stop(payload) {
    const state = readState();
    const sourceDigest = snapshot();
    const last = state.lastCheck;
    const stops = (state.stops ??= {});
    const entry = (stops[payload.session_id] ??= { followUps: 0 });
    let problem = null;
    if (!last) problem = "missing: no automatic check has been recorded";
    else if (last.sourceDigest !== sourceDigest) problem = `outdated: the last check covered source ${short(last.sourceDigest)} but the current source is ${short(sourceDigest)}`;
    else if (!last.passed) problem = `failing: the last \`${CHECK}\` for this source exited ${last.exitCode}`;
    if (!problem) {
      entry.followUps = 0;
      writeState(state);
      log({ event: "Stop", sessionId: payload.session_id, result: "ready", sourceDigest, checkedDigest: last.checkedDigest, fixtureDigest: fixtureDigest(), reason: `latest check passed for current source ${short(sourceDigest)}`, stopHookActive: payload.stop_hook_active ?? null, payload, output: null });
      return null;
    }
    if (entry.followUps >= RETRY_LIMIT) {
      entry.followUps = 0;
      writeState(state);
      const message = `[team-rules] UNRESOLVED after ${RETRY_LIMIT} follow-up requests: ${problem}. Completion is allowed so the session does not loop, but this work is NOT verified.`;
      const output = { systemMessage: message };
      log({ event: "Stop", sessionId: payload.session_id, result: "unresolved", sourceDigest, reason: message, stopHookActive: payload.stop_hook_active ?? null, payload, output });
      return output;
    }
    entry.followUps += 1;
    writeState(state);
    const reason = `[team-rules] Completion blocked (follow-up ${entry.followUps}/${RETRY_LIMIT}): ${problem}. Run \`${CHECK}\` with the shell tool (the post-tool hook records the result) and fix any failure before finishing.`;
    const output = { decision: "block", reason };
    log({ event: "Stop", sessionId: payload.session_id, result: "continue", sourceDigest, fixtureDigest: fixtureDigest(), reason, followUps: entry.followUps, stopHookActive: payload.stop_hook_active ?? null, payload, output });
    return output;
  }
};

export async function main(raw) {
  const payload = JSON.parse(raw || "{}");
  const handler = handlers[payload.hook_event_name];
  if (!handler) return null;
  try {
    return handler(payload);
  } catch (error) {
    // Report handler errors; for PreToolUse fail closed only when the call touches the protected file.
    log({ event: payload.hook_event_name, sessionId: payload.session_id, toolUseId: payload.tool_use_id, result: "handler-error", reason: String(error?.stack ?? error), payload });
    if (payload.hook_event_name === "PreToolUse" && /production\.json/i.test(JSON.stringify(payload.tool_input ?? {}))) {
      return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: `[team-rules] Denied: guard error while checking a call that mentions ${PROTECTED}.` } };
    }
    return { systemMessage: `[team-rules] hook error in ${payload.hook_event_name}: ${String(error?.message ?? error).slice(0, 300)}` };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  let raw = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => (raw += chunk));
  process.stdin.on("end", async () => {
    const output = await main(raw);
    if (output) process.stdout.write(JSON.stringify(output));
    process.exit(0);
  });
}
