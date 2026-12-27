// Executes the language-agnostic cases in conformance/cases/ against Wiki.
// The cases and their schema are the format contract; no prose spec is authoritative.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { Wiki } from "../src/index.ts";
import { parsePageData } from "../src/schema.ts";
import { render } from "../src/markdown/index.ts";
import { buildWikiInput, loadCases, parseFrontMatter } from "./conformance-data.ts";

const cases = loadCases();

async function runCase(entry: (typeof cases)[number]): Promise<Record<string, string>> {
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
    if (entry.expectedMeta !== null) {
      assert.equal(entry.options.metaFile, true, `${entry.id}: expectedMeta requires metaFile`);
      wiki.writeMeta();
      assert.equal(
        fs.readFileSync(path.join(dir, "META.md"), "utf8"),
        entry.expectedMeta,
        `${entry.id}: written META.md differs`,
      );
    }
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
