// Corpus layer, run via pnpm exec nx test-ruby, never in the unit run:
// needs the wiki submodule and the Ruby gems; the target converts
// first, so data/md is current.

// Gollum compatibility: gollum-lib renders each wiki page; the
// converter's Markdown renders through the same (patched) Markdown
// engine; canonical forms must match.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";
import { parse as parseYaml } from "yaml";
import { canonical } from "./canonical.ts";

const rootPath = path.join(import.meta.dirname, "..", "..");
const wikiPath = path.join(rootPath, "test", "fixtures", "test-wiki");
const mdDir = path.join(rootPath, "data", "md");
const site = JSON.parse(fs.readFileSync(path.join(rootPath, "data", "site.json"), "utf8")) as {
  language: string;
};

// The converted tree, read here rather than through the site's content
// layer: this is the module's test, and the module does not depend on the
// site. A file's front matter is the YAML between its --- lines.
const frontMatter = (text: string): { data: Record<string, unknown>; body: string } => {
  if (!text.startsWith("---\n")) {
    return { data: {}, body: text };
  }
  const end = text.indexOf("\n---\n", 4);
  if (end === -1) {
    return { data: {}, body: text };
  }
  return {
    data: parseYaml(text.slice(4, end)) as Record<string, unknown>,
    body: text.slice(end + 5),
  };
};

// Pages compared, by slug: every article original, plus special pages
// in the site language. Slugs absent from the wiki are skipped by the
// oracle.
const convertedPages = (): Record<string, string> => {
  const pages: Record<string, string> = {};
  const walk = (dir: string): void => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        walk(full);
        continue;
      }
      if (!name.endsWith(".md")) {
        continue;
      }
      const { data, body } = frontMatter(fs.readFileSync(full, "utf8"));
      const slug = typeof data["slug"] === "string" ? data["slug"] : "";
      if (data["type"] === "article" && data["translation"] !== true) {
        pages[slug] = body;
      }
      if (data["type"] === "special" && data["language"] === site.language) {
        pages[slug] = body;
      }
    }
  };
  walk(mdDir);
  return pages;
};

const oracle = (): Record<string, { gollum: string; converted: string }> => {
  const pages = convertedPages();
  const tmp = path.join(os.tmpdir(), `gollum-oracle-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify(pages));
  try {
    const raw = execFileSync("bundle", ["exec", "ruby", "test/ruby/render.rb", wikiPath, tmp], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(raw) as Record<string, { gollum: string; converted: string }>;
  } finally {
    fs.rmSync(tmp, { force: true });
  }
};

const differing = (rendered: Record<string, { gollum: string; converted: string }>) => {
  const found: { page: string; expected: string; actual: string }[] = [];
  for (const [page, { gollum, converted }] of Object.entries(rendered)) {
    const expected = canonical(gollum);
    const actual = canonical(converted);
    if (expected !== actual) {
      let at = 0;
      while (at < expected.length && expected[at] === actual[at]) {
        at += 1;
      }
      found.push({
        page,
        expected: expected.slice(Math.max(0, at - 80), at + 160),
        actual: actual.slice(Math.max(0, at - 80), at + 160),
      });
    }
  }
  return found;
};

test("the converter's Markdown means what gollum's wiki render means", () => {
  const rendered = oracle();
  assert.ok(Object.keys(rendered).length > 10, "the oracle compared too few pages");
  const found = differing(rendered);
  assert.deepEqual(
    found,
    [],
    `pages that differ from gollum:\n${found
      .map((d) => `\n${d.page}\n  gollum:    ${d.expected}\n  converted: ${d.actual}`)
      .join("\n")}`,
  );
});
