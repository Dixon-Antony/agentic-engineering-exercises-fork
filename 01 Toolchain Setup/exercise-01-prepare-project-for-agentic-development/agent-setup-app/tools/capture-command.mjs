// Captures the output and exit code of the documented test baseline in the same
// format as ../../../scripts/capture-verification.mjs. That protected shared script
// only accepts `npm run evidence:verify`, so it can't capture the
// `npm run test:behavior` baseline that docs/setup.md asks for.
// Usage (from agent-setup-app/):
//   node tools/capture-command.mjs --output ../evidence/commands/baseline.txt -- npm run test:behavior
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const allowed = [["npm", "run", "test:behavior"]];

function fail(message) {
  console.error(`${message}\nUsage: node tools/capture-command.mjs --output ../evidence/commands/baseline.txt -- npm run test:behavior`);
  process.exit(2);
}

const inside = (parent, child) => {
  const relative = path.relative(parent, child);
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
};

const git = (args) => {
  const result = spawnSync("git", args, { cwd: process.cwd(), encoding: "utf8", shell: false });
  return result.status === 0 ? result.stdout.trim() : "unavailable";
};

const separator = process.argv.indexOf("--", 2);
if (separator < 0 || separator === process.argv.length - 1) fail("A command must follow --.");
const options = process.argv.slice(2, separator);
const output = options[options.indexOf("--output") + 1];
if (!options.includes("--output") || !output) fail("Provide --output.");
const commandParts = process.argv.slice(separator + 1);
if (!allowed.some((command) => JSON.stringify(command) === JSON.stringify(commandParts))) {
  fail(`Only these commands can be captured: ${allowed.map((command) => command.join(" ")).join(", ")}`);
}

const evidenceRoot = path.resolve(process.cwd(), "..", "evidence");
const outputPath = path.resolve(process.cwd(), output);
if (!inside(evidenceRoot, outputPath) || path.extname(outputPath) !== ".txt") fail("Output must be a .txt file inside ../evidence.");
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
if (fs.existsSync(outputPath) && fs.lstatSync(outputPath).isSymbolicLink()) fail("Output file must not be a symbolic link.");

const startedAt = new Date();
const npmCli = process.env.npm_execpath;
const executable = npmCli ? process.execPath : process.platform === "win32" ? (process.env.ComSpec ?? "cmd.exe") : "npm";
const args = npmCli
  ? [npmCli, ...commandParts.slice(1)]
  : process.platform === "win32" ? ["/d", "/s", "/c", commandParts.join(" ")] : commandParts.slice(1);
const result = spawnSync(executable, args, { cwd: process.cwd(), encoding: "utf8", shell: false });
const finishedAt = new Date();
const exitCode = Number.isInteger(result.status) ? result.status : 1;
const stdout = result.stdout ?? "";
const stderr = result.stderr ?? result.error?.message ?? "";
const transcript = [
  `Command: ${commandParts.join(" ")}`,
  `Repository commit: ${git(["rev-parse", "HEAD"])}`,
  `Started at: ${startedAt.toISOString()}`,
  `Finished at: ${finishedAt.toISOString()}`,
  `Duration ms: ${Math.max(0, finishedAt.getTime() - startedAt.getTime())}`,
  "",
  "STDOUT",
  stdout.trimEnd(),
  "",
  "STDERR",
  stderr.trimEnd(),
  "",
  `exit code: ${exitCode}`,
  ""
].join("\n");
fs.writeFileSync(outputPath, transcript, "utf8");
if (stdout) process.stdout.write(stdout);
if (stderr) process.stderr.write(stderr);
console.log(`\nCaptured ${commandParts.join(" ")} in ${path.relative(process.cwd(), outputPath)} with exit code ${exitCode}.`);
process.exit(exitCode);
