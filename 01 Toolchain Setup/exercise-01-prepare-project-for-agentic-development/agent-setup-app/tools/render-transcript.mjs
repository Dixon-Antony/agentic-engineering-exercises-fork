// Renders Claude Code `--output-format stream-json --verbose` JSONL files into a plain
// text transcript. Only rendering changes; event order and text are kept.
// Sub-agent events are prefixed with their parent tool-use id to keep provenance.
// Long tool results are shortened, and the renderer marks every shortening.
// Usage (from agent-setup-app/):
//   node tools/render-transcript.mjs --output ../evidence/session.txt ../evidence/raw/01.jsonl ../evidence/raw/02.jsonl
import fs from "node:fs";

const args = process.argv.slice(2);
const outputIndex = args.indexOf("--output");
if (outputIndex < 0 || !args[outputIndex + 1]) {
  console.error("Usage: node tools/render-transcript.mjs --output <file> <turn.jsonl>...");
  process.exit(2);
}
const output = args[outputIndex + 1];
const inputs = args.filter((_, index) => index !== outputIndex && index !== outputIndex + 1);
const limit = 6000;
const lines = [];
const push = (prefix, text) => {
  for (const line of String(text).replaceAll("\r\n", "\n").split("\n")) lines.push(`${prefix}${line}`);
};
const clip = (text) => (text.length > limit ? `${text.slice(0, limit)}\n[renderer: ${text.length - limit} more characters omitted; full text in raw JSONL]` : text);
const contentText = (content) =>
  typeof content === "string"
    ? content
    : (content ?? []).map((part) => (part.type === "text" ? part.text : `[${part.type}]`)).join("\n");

for (const file of inputs) {
  lines.push(`===== turn file: ${file.split(/[\\/]/).pop()} =====`);
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!raw.trim()) continue;
    let event;
    try { event = JSON.parse(raw); } catch { push("[unparsed] ", raw); continue; }
    const scope = event.parent_tool_use_id ? `[subagent ${event.parent_tool_use_id}] ` : "";
    if (event.type === "system" && event.subtype === "init") {
      push("[init] ", `session_id=${event.session_id} cwd=${event.cwd} model=${event.model} claude_code_version=${event.claude_code_version ?? "unknown"} permissionMode=${event.permissionMode}`);
      push("[init] ", `skills: ${(event.skills ?? []).join(", ")}`);
      push("[init] ", `slash_commands: ${(event.slash_commands ?? []).join(", ")}`);
      push("[init] ", `tools: ${(event.tools ?? []).join(", ")}`);
      if (event.mcp_servers?.length) push("[init] ", `mcp_servers: ${event.mcp_servers.map((server) => `${server.name}(${server.status})`).join(", ")}`);
      if (event.agents?.length) push("[init] ", `agents: ${event.agents.join(", ")}`);
      if (event.memory_paths) push("[init] ", `memory_paths: ${JSON.stringify(event.memory_paths)}`);
      if (event.plugins?.length) push("[init] ", `plugins: ${event.plugins.map((plugin) => plugin.name ?? JSON.stringify(plugin)).join(", ")}`);
    } else if (event.type === "user") {
      const content = event.message?.content;
      if (typeof content === "string") { push(`${scope}[user] `, content); continue; }
      for (const part of content ?? []) {
        if (part.type === "text") push(`${scope}[user] `, part.text);
        else if (part.type === "tool_result") push(`${scope}[tool_result ${part.tool_use_id}${part.is_error ? " ERROR" : ""}] `, clip(contentText(part.content)));
      }
    } else if (event.type === "assistant") {
      for (const part of event.message?.content ?? []) {
        if (part.type === "text") push(`${scope}[assistant] `, part.text);
        else if (part.type === "tool_use") push(`${scope}[tool_use ${part.name} ${part.id}] `, JSON.stringify(part.input));
      }
    } else if (event.type === "result") {
      push("[result] ", `subtype=${event.subtype} is_error=${event.is_error} num_turns=${event.num_turns} duration_ms=${event.duration_ms} total_cost_usd=${event.total_cost_usd ?? "unknown"}`);
    }
  }
}
fs.writeFileSync(output, lines.join("\n") + "\n", "utf8");
console.log(`Rendered ${inputs.length} turn file(s), ${lines.length} lines, to ${output}`);
