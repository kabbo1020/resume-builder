#!/usr/bin/env bun
// Command-line interface:
//   resume-builder build <resume.json> [--theme modern|classic] [--out file.html]
//   resume-builder text  <resume.json> [--out file.txt]
//   resume-builder check <resume.json> [--keywords "react,typescript,sql"]
import { readFileSync, writeFileSync } from "node:fs";
import { validateResume, checkKeywords } from "./resume.ts";
import type { Resume, ValidationResult } from "./resume.ts";
import { renderHtml, isThemeName, THEMES } from "./html.ts";
import type { ThemeName } from "./html.ts";
import { renderText } from "./text.ts";

const USAGE = `resume-builder — turn a JSON resume into HTML and ATS-friendly text

Usage:
  bun run src/cli.ts build <resume.json> [--theme modern|classic] [--out resume.html]
  bun run src/cli.ts text  <resume.json> [--out resume.txt]
  bun run src/cli.ts check <resume.json> [--keywords "react,typescript,sql"]

Commands:
  build   Render a clean, print-ready HTML resume (default theme: modern,
          default output: resume.html). Use --out - to print to stdout.
  text    Render an ATS-friendly plain-text resume (stdout unless --out).
  check   Validate the file, print a completeness score (0-100), missing
          sections, improvement tips, and optional keyword coverage.

Options:
  --theme <name>     HTML theme for build: ${THEMES.join(" or ")}.
  --out <file>       Write output to this file instead of the default.
  --keywords <list>  Comma-separated job keywords to look for (check only).
  -h, --help         Show this help.

Exit codes: 0 = success, 1 = invalid resume or file problem, 2 = bad usage.`;

interface Options {
  command: string;
  file: string;
  theme: ThemeName;
  out: string;
  keywords: string[];
}

function parseArgs(argv: string[]): Options | string {
  const options: Options = { command: "", file: "", theme: "modern", out: "", keywords: [] };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--theme" || arg === "--out" || arg === "--keywords") {
      const value = argv[i + 1];
      if (value === undefined) return `Option ${arg} needs a value.`;
      i++;
      if (arg === "--theme") {
        if (!isThemeName(value)) {
          return `Unknown theme "${value}". Available themes: ${THEMES.join(", ")}.`;
        }
        options.theme = value;
      } else if (arg === "--out") {
        options.out = value;
      } else {
        options.keywords = value.split(",").map((k) => k.trim()).filter((k) => k !== "");
      }
    } else if (arg.startsWith("--theme=")) {
      const value = arg.slice("--theme=".length);
      if (!isThemeName(value)) return `Unknown theme "${value}". Available themes: ${THEMES.join(", ")}.`;
      options.theme = value;
    } else if (arg.startsWith("--out=")) {
      options.out = arg.slice("--out=".length);
    } else if (arg.startsWith("--keywords=")) {
      options.keywords = arg.slice("--keywords=".length).split(",").map((k) => k.trim()).filter((k) => k !== "");
    } else if (arg.startsWith("-") && arg !== "-") {
      return `Unknown option "${arg}". Run with --help to see usage.`;
    } else {
      positional.push(arg);
    }
  }
  options.command = positional[0] ?? "";
  options.file = positional[1] ?? "";
  if (positional.length > 2) return `Unexpected extra argument "${positional[2]}".`;
  return options;
}

/** Read + parse + validate a resume file. Returns an error message instead of throwing. */
function loadResume(file: string): { result: ValidationResult } | { error: string } {
  let raw: string;
  try {
    raw = readFileSync(file, "utf8");
  } catch {
    return { error: `Could not read "${file}". Check the path and try again.` };
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    const detail = err instanceof Error ? err.message : "unknown parse error";
    return { error: `"${file}" is not valid JSON: ${detail}` };
  }
  return { result: validateResume(data) };
}

function printProblems(result: ValidationResult): void {
  for (const error of result.errors) console.error(`  error: ${error}`);
  for (const warning of result.warnings) console.error(`  warning: ${warning}`);
}

function writeOutput(content: string, out: string, label: string): boolean {
  if (out === "-") {
    process.stdout.write(content);
    return true;
  }
  try {
    writeFileSync(out, content, "utf8");
  } catch {
    console.error(`Could not write ${label} to "${out}". Check the folder exists and is writable.`);
    return false;
  }
  console.log(`Wrote ${label} to ${out}`);
  return true;
}

function requireValid(result: ValidationResult): Resume | null {
  if (!result.valid || result.resume === null) {
    console.error("This resume has problems that must be fixed first:");
    printProblems(result);
    console.error(`Completeness score: ${result.score}/100`);
    return null;
  }
  for (const warning of result.warnings) console.error(`  warning: ${warning}`);
  return result.resume;
}

function runCheck(result: ValidationResult, keywords: string[]): number {
  console.log(`Completeness score: ${result.score}/100`);
  if (result.errors.length > 0) {
    console.log("\nErrors (must fix):");
    for (const error of result.errors) console.log(`  - ${error}`);
  }
  if (result.warnings.length > 0) {
    console.log("\nWarnings:");
    for (const warning of result.warnings) console.log(`  - ${warning}`);
  }
  if (result.tips.length > 0) {
    console.log("\nTips to improve:");
    for (const tip of result.tips) console.log(`  - ${tip}`);
  }
  if (keywords.length > 0 && result.resume !== null) {
    const { found, missing } = checkKeywords(result.resume, keywords);
    console.log("\nKeyword coverage:");
    console.log(`  found:   ${found.length > 0 ? found.join(", ") : "(none)"}`);
    console.log(`  missing: ${missing.length > 0 ? missing.join(", ") : "(none)"}`);
    if (missing.length > 0) {
      console.log("  Tip: work missing keywords into your summary, skills, or highlights");
      console.log("  where they honestly apply — ATS software matches on these words.");
    }
  }
  if (result.valid && result.tips.length === 0 && result.warnings.length === 0) {
    console.log("\nLooks complete — no errors, warnings, or missing sections.");
  }
  return result.valid ? 0 : 1;
}

function main(argv: string[]): number {
  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) {
    console.log(USAGE);
    return argv.length === 0 ? 2 : 0;
  }
  const parsed = parseArgs(argv);
  if (typeof parsed === "string") {
    console.error(`Error: ${parsed}\n`);
    console.error(USAGE);
    return 2;
  }
  const { command, file } = parsed;
  if (command !== "build" && command !== "text" && command !== "check") {
    console.error(`Error: unknown command "${command}". Use build, text, or check.\n`);
    console.error(USAGE);
    return 2;
  }
  if (file === "") {
    console.error(`Error: ${command} needs a resume JSON file, e.g. ${command} examples/sample-resume.json`);
    return 2;
  }

  const loaded = loadResume(file);
  if ("error" in loaded) {
    console.error(`Error: ${loaded.error}`);
    return 1;
  }
  const result = loaded.result;

  if (command === "check") return runCheck(result, parsed.keywords);

  const resume = requireValid(result);
  if (resume === null) return 1;

  if (command === "build") {
    const out = parsed.out === "" ? "resume.html" : parsed.out;
    return writeOutput(renderHtml(resume, parsed.theme), out, `HTML resume (${parsed.theme} theme)`) ? 0 : 1;
  }
  // text
  if (parsed.out === "") {
    process.stdout.write(renderText(resume));
    return 0;
  }
  return writeOutput(renderText(resume), parsed.out, "plain-text resume") ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch {
  // Last-resort guard: users should see a helpful message, never a stack trace.
  console.error("Something went wrong while processing that file. Check the JSON structure and try again.");
  process.exitCode = 1;
}
