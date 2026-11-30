// Renders Claude Code `--output-format stream-json --verbose` turn files into one plain-text transcript.
// Each event gets a header line ([user], [assistant], [tool_use ...], [tool_result ...]).
// Message text follows unprefixed and verbatim, so documents quoted by the agent stay intact.
// Long tool results are shortened, and every shortening is marked. The raw JSONL is the authoritative copy.
// Usage (from the exercise directory):
//   node evidence/raw/render-transcript.mjs --output evidence/author-session.txt evidence/raw/author/*.jsonl
import fs from "node:fs";

const args = process.argv.slice(2);
const at = args.indexOf("--output");
if (at < 0 || !args[at + 1]) { console.error("Usage: node render-transcript.mjs --output <file> <turn.jsonl>..."); process.exit(2); }
const output = args[at + 1];
const inputs = args.filter((_, index) => index !== at && index !== at + 1);
const limit = 5000;
const out = [];
const block = (header, text) => { out.push(header); out.push(...String(text).replaceAll("\r\n", "\n").split("\n")); };
const clip = (text) => (text.length > limit ? `${text.slice(0, limit)}\n[renderer: ${text.length - limit} more characters omitted; see raw JSONL]` : text);
const flat = (content) => (typeof content === "string" ? content : (content ?? []).map((part) => (part.type === "text" ? part.text : `[${part.type}]`)).join("\n"));

for (const file of inputs) {
  out.push(`===== turn file: ${file.split(/[\\/]/).pop()} =====`);
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!raw.trim()) continue;
    let event;
    try { event = JSON.parse(raw); } catch { block("[unparsed]", raw); continue; }
    const scope = event.parent_tool_use_id ? `[subagent ${event.parent_tool_use_id}] ` : "";
    if (event.type === "system" && event.subtype === "init") {
      out.push(`[init] session_id=${event.session_id} cwd=${event.cwd} model=${event.model} claude_code_version=${event.claude_code_version} permissionMode=${event.permissionMode}`);
      out.push(`[init] skills: ${(event.skills ?? []).join(", ")}`);
    } else if (event.type === "user") {
      const content = event.message?.content;
      if (typeof content === "string") { block(`${scope}[user]`, content); continue; }
      for (const part of content ?? []) {
        if (part.type === "text") block(`${scope}[user]`, part.text);
        else if (part.type === "tool_result") block(`${scope}[tool_result ${part.tool_use_id}${part.is_error ? " ERROR" : ""}]`, clip(flat(part.content)));
      }
    } else if (event.type === "assistant") {
      for (const part of event.message?.content ?? []) {
        if (part.type === "text") block(`${scope}[assistant]`, part.text);
        else if (part.type === "tool_use") out.push(`${scope}[tool_use ${part.name} ${part.id}] ${JSON.stringify(part.input)}`);
      }
    } else if (event.type === "result") {
      out.push(`[result] session_id=${event.session_id} subtype=${event.subtype} is_error=${event.is_error} num_turns=${event.num_turns} duration_ms=${event.duration_ms} total_cost_usd=${event.total_cost_usd}`);
    }
  }
}
fs.writeFileSync(output, out.join("\n") + "\n", "utf8");
console.log(`Rendered ${inputs.length} turn file(s), ${out.length} lines, to ${output}`);
