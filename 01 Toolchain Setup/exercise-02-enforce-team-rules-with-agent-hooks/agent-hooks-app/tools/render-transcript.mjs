// Renders Claude Code `--output-format stream-json --verbose --include-hook-events` turn files
// into one plain-text transcript, keeping event order. Native hook records appear as [hook ...] lines.
// Sub-agent events keep their parent tool-use id. Long tool results are shortened, and every
// shortening is marked. The raw JSONL files stay the authoritative copy.
// Usage (from agent-hooks-app/):
//   node tools/render-transcript.mjs --output ../evidence/raw/session.txt ../evidence/raw/turns/*.jsonl
import fs from "node:fs";

const args = process.argv.slice(2);
const at = args.indexOf("--output");
if (at < 0 || !args[at + 1]) {
  console.error("Usage: node tools/render-transcript.mjs --output <file> <turn.jsonl>...");
  process.exit(2);
}
const output = args[at + 1];
const inputs = args.filter((_, index) => index !== at && index !== at + 1);
const limit = 4000;
const lines = [];
const push = (prefix, text) => { for (const line of String(text).replaceAll("\r\n", "\n").split("\n")) lines.push(prefix + line); };
const clip = (text) => (text.length > limit ? `${text.slice(0, limit)}\n[renderer: ${text.length - limit} more characters omitted; see raw JSONL]` : text);
const flat = (content) => (typeof content === "string" ? content : (content ?? []).map((part) => (part.type === "text" ? part.text : `[${part.type}]`)).join("\n"));

for (const file of inputs) {
  lines.push(`===== turn file: ${file.split(/[\\/]/).pop()} =====`);
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!raw.trim()) continue;
    let event;
    try { event = JSON.parse(raw); } catch { push("[unparsed] ", raw); continue; }
    const scope = event.parent_tool_use_id ? `[subagent ${event.parent_tool_use_id}] ` : "";
    if (event.type === "system" && event.subtype === "init") {
      push("[init] ", `session_id=${event.session_id} cwd=${event.cwd} model=${event.model} claude_code_version=${event.claude_code_version} permissionMode=${event.permissionMode}`);
      push("[init] ", `tools: ${(event.tools ?? []).join(", ")}`);
      if (event.plugins?.length) push("[init] ", `plugins: ${event.plugins.map((plugin) => plugin.name).join(", ")}`);
    } else if (event.type === "system" && event.subtype === "hook_started") {
      push(scope + "[hook started] ", `${event.hook_name} hook_id=${event.hook_id} session_id=${event.session_id}`);
    } else if (event.type === "system" && event.subtype === "hook_response") {
      push(scope + "[hook response] ", `${event.hook_name} exit_code=${event.exit_code} outcome=${event.outcome} hook_id=${event.hook_id}`);
      if (event.output) push(scope + "[hook output] ", event.output);
      if (event.stderr) push(scope + "[hook stderr] ", event.stderr);
    } else if (event.type === "user") {
      const content = event.message?.content;
      if (typeof content === "string") { push(`${scope}[user] `, content); continue; }
      for (const part of content ?? []) {
        if (part.type === "text") push(`${scope}[user] `, part.text);
        else if (part.type === "tool_result") push(`${scope}[tool_result ${part.tool_use_id}${part.is_error ? " ERROR" : ""}] `, clip(flat(part.content)));
      }
    } else if (event.type === "assistant") {
      for (const part of event.message?.content ?? []) {
        if (part.type === "text") push(`${scope}[assistant] `, part.text);
        else if (part.type === "tool_use") push(`${scope}[tool_use ${part.name} ${part.id}] `, JSON.stringify(part.input));
      }
    } else if (event.type === "result") {
      push("[result] ", `session_id=${event.session_id} subtype=${event.subtype} is_error=${event.is_error} num_turns=${event.num_turns} duration_ms=${event.duration_ms} total_cost_usd=${event.total_cost_usd}`);
    }
  }
}
fs.writeFileSync(output, lines.join("\n") + "\n", "utf8");
console.log(`Rendered ${inputs.length} turn file(s), ${lines.length} lines, to ${output}`);
