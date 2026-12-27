// Executes the language-agnostic cases in conformance/cases/ against Wiki.
// The cases and their schema are the format contract; no prose spec is authoritative.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { Wiki } from "../src/index.ts";
import { parsePageData } from "../src/schema.ts";
import { render } from "../src/markdown/index.ts";

const casesDir = path.join(import.meta.dirname, "..", "conformance", "cases");

const caseSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    provenance: z.enum(["spec", "oracle", "verified-github"]),
    options: z.object({
      siteLanguage: z.string().nullable(),
      metaFile: z.boolean(),
      ignoreMeta: z.boolean().default(false),
      prevHeadStep: z.number().int().nonnegative().nullable().default(null),
    }),
    input: z.object({
      steps: z
        .array(
          z.object({
            files: z.record(z.string(), z.string()).default({}),
            assets: z.record(z.string(), z.string()).default({}),
            delete: z.array(z.string()).default([]),
            author: z.string().min(1).default("fixture"),
          }),
        )
        .min(1),
    }),
    expected: z.record(z.string(), z.string()),
    expectedAssets: z.record(z.string(), z.string()).default({}),
  })
  .strict();

type ConformanceCase = z.infer<typeof caseSchema>;

function parseFrontMatter(text: string): { data: unknown; body: string } {
  const end = text.indexOf("\n---\n", 4);
  assert.ok(text.startsWith("---\n") && end !== -1, "expected front matter");
  const data: unknown = parseYaml(text.slice(4, end));
  return { data, body: text.slice(end + 5) };
}

function loadCases(): ConformanceCase[] {
  const names = fs
    .readdirSync(casesDir)
    .filter((name) => name.endsWith(".json"))
    .sort();
  assert.ok(names.length > 0, "conformance cases are expected");
  const ids = new Set<string>();
  return names.map((name) => {
    const raw: unknown = JSON.parse(fs.readFileSync(path.join(casesDir, name), "utf8"));
    const parsed = caseSchema.parse(raw);
    assert.equal(parsed.id, path.basename(name, ".json"), `${name}: id must match the file name`);
    assert.ok(!ids.has(parsed.id), `duplicate conformance case: ${parsed.id}`);
    ids.add(parsed.id);
    if (parsed.options.prevHeadStep !== null) {
      assert.ok(
        parsed.options.prevHeadStep < parsed.input.steps.length,
        `${parsed.id}: prevHeadStep is out of range`,
      );
    }
    for (const [outputPath, content] of [
      ...Object.entries(parsed.expected),
      ...Object.entries(parsed.expectedAssets),
    ]) {
      assert.ok(!outputPath.startsWith("/") && !outputPath.includes(".."), outputPath);
      if (outputPath.endsWith(".md")) {
        const { data } = parseFrontMatter(content);
        parsePageData(data, `${parsed.id}:${outputPath}`);
      }
    }
    return parsed;
  });
}

function buildWikiInput(entry: ConformanceCase, dir: string): string[] {
  const git = (args: string[], date: string, author: string): void => {
    execFileSync("git", args, {
      cwd: dir,
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: author,
        GIT_AUTHOR_EMAIL: "fixture@example.test",
        GIT_COMMITTER_NAME: author,
        GIT_COMMITTER_EMAIL: "fixture@example.test",
        GIT_AUTHOR_DATE: date,
        GIT_COMMITTER_DATE: date,
      },
    });
  };
  git(["init", "-q"], "2025-01-01T00:00:00Z", "fixture");
  const heads: string[] = [];
  entry.input.steps.forEach((step, index) => {
    const date = `2025-01-${String(index + 1).padStart(2, "0")}T00:00:00Z`;
    for (const name of step.delete) {
      fs.rmSync(path.join(dir, name), { force: true });
    }
    for (const [name, content] of Object.entries(step.files)) {
      const target = path.join(dir, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
    for (const [name, base64] of Object.entries(step.assets)) {
      const target = path.join(dir, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, Buffer.from(base64, "base64"));
    }
    git(["add", "-A"], date, step.author);
    git(["commit", "-qm", `step ${index + 1}`], date, step.author);
    heads.push(execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim());
  });
  return heads;
}

async function runCase(entry: ConformanceCase): Promise<Record<string, string>> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-conformance-"));
  try {
    const heads = buildWikiInput(entry, dir);
    const prevHead =
      entry.options.prevHeadStep === null ? null : (heads[entry.options.prevHeadStep] ?? null);
    const wiki = await Wiki.open(dir, {
      metaFile: entry.options.metaFile ? path.join(dir, "META.md") : null,
      ignoreMeta: entry.options.ignoreMeta,
      siteLanguage: entry.options.siteLanguage,
      prevHead,
    });
    const outputs = wiki.toMarkdown();
    assert.deepEqual(
      [...outputs],
      [...wiki.toMarkdown()],
      `${entry.id}: export is not deterministic`,
    );
    const actual: Record<string, string> = {};
    for (const [key, content] of outputs) {
      if (typeof content === "string") {
        actual[key] = content;
        if (key.endsWith(".md")) {
          const { data, body } = parseFrontMatter(content);
          parsePageData(data, `${entry.id}:${key}`);
          assert.equal(render(body), body, `${entry.id}: ${key} body is not idempotent`);
        }
      } else {
        actual[key] = Buffer.from(content).toString("base64");
      }
    }
    return actual;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const cases = loadCases();

for (const entry of cases) {
  test(`conformance: ${entry.id} (${entry.provenance})`, async () => {
    const actual = await runCase(entry);
    assert.deepEqual(
      actual,
      { ...entry.expected, ...entry.expectedAssets },
      `${entry.id}: ${entry.title}`,
    );
  });
}
