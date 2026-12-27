// Checks the oracle-provenance conformance cases against gollum-lib directly:
// each case's expected body must mean what gollum renders for its input.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { buildWikiInput, loadCases, parseFrontMatter } from "../conformance-data.ts";
import { canonical } from "./canonical.ts";

const rootPath = path.join(import.meta.dirname, "..", "..");

const dialectCases = loadCases().filter(
  (entry) =>
    entry.gollumOracle &&
    entry.options.siteLanguage === null &&
    !entry.options.metaFile &&
    !entry.options.ignoreMeta &&
    entry.options.prevHeadStep === null,
);

test("oracle conformance cases exist", () => {
  assert.ok(dialectCases.length > 0, "dialect conformance cases are expected");
});

for (const entry of dialectCases) {
  test(`oracle: ${entry.id}`, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wiki-oracle-"));
    const convertedPath = path.join(dir, "converted.json");
    try {
      buildWikiInput(entry, dir);
      const converted: Record<string, string> = {};
      for (const [outputPath, content] of Object.entries(entry.expected)) {
        if (outputPath.endsWith(".md")) {
          converted[path.basename(outputPath, ".md")] = parseFrontMatter(content).body;
        }
      }
      fs.writeFileSync(convertedPath, JSON.stringify(converted));
      const raw = execFileSync(
        "bundle",
        ["exec", "ruby", "test/ruby/render.rb", dir, convertedPath],
        { cwd: rootPath, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
      );
      const rendered = JSON.parse(raw) as Record<string, { gollum: string; converted: string }>;
      for (const slug of Object.keys(converted)) {
        const pair = rendered[slug];
        assert.ok(pair, `${entry.id}: gollum has no page ${slug}`);
        assert.equal(
          canonical(pair.gollum),
          canonical(pair.converted),
          `${entry.id}: ${slug} expected body differs from gollum's meaning`,
        );
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}
