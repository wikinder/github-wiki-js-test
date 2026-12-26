// The repository's layering: the module is self-contained, and only the
// CLI boundary names data/site.json.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const collectTsFiles = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name !== "node_modules" && entry.name !== ".next" && entry.name !== "out") {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...collectTsFiles(full));
      } else if (/\.(?:ts|tsx)$/u.test(entry.name)) {
        files.push(full);
      }
    }
  }
  return files;
};

const relative = (file: string): string => path.relative(repoRoot, file);
const read = (file: string): string => fs.readFileSync(file, "utf8");
const moduleDir = path.join(repoRoot, "github-wiki-to-md");

// The shipped sources; tests are not a layer.
const sourceDirs = [path.join(moduleDir, "lib"), path.join(moduleDir, "bin")];
const allSourceFiles = sourceDirs.flatMap(collectTsFiles);
const sourceFileSet = new Set(allSourceFiles);

interface ImportEdge {
  specifier: string;
  resolved: string | null;
  typeOnly: boolean;
}

// The module's package entries, as its package.json spells them.
const packageEntries = new Map([
  ["@wikinder/github-wiki", path.join(moduleDir, "lib", "index.ts")],
  ["@wikinder/github-wiki/format", path.join(moduleDir, "lib", "format.ts")],
  ["@wikinder/github-wiki/schema", path.join(moduleDir, "lib", "schema.ts")],
]);

const resolveSpecifier = (from: string, specifier: string): string | null => {
  const entry = packageEntries.get(specifier);
  if (entry !== undefined) {
    return entry;
  }
  if (!specifier.startsWith(".")) {
    return null;
  }
  const base = path.join(path.dirname(from), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")];
  return candidates.find((candidate) => sourceFileSet.has(candidate)) ?? null;
};

// A clause naming only types (`{ type A, type B }`) is erased, like
// `import type`; anything else carries values at runtime.
const clauseIsTypeOnly = (clause: string): boolean => {
  const trimmed = clause.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    return false;
  }
  return trimmed
    .slice(1, -1)
    .split(",")
    .every((specifier) => specifier.trim() === "" || /^type\s/u.test(specifier.trim()));
};

const importsOf = (file: string): ImportEdge[] => {
  const edges: ImportEdge[] = [];
  const pattern =
    /(?:import|export)\s+(type\s+)?([^;"']*?)\s*from\s+["']([^"']+)["']|import\s+["']([^"']+)["']/gu;
  for (const match of read(file).matchAll(pattern)) {
    const specifier = match[3] ?? match[4] ?? "";
    edges.push({
      specifier,
      resolved: resolveSpecifier(file, specifier),
      typeOnly: match[1] !== undefined || clauseIsTypeOnly(match[2] ?? ""),
    });
  }
  return edges;
};

test("only the CLI boundary names data/site.json", () => {
  // The wiki CLI reads it by path: the one boundary, never a library
  // module. Any quoted naming counts, so an fs read cannot slip past an
  // import-only check.
  const allowed = new Set([path.join(moduleDir, "bin", "github-wiki-to-md.ts")]);
  const naming = /["'][^"']*site\.json["']/u;
  for (const file of allowed) {
    assert.ok(naming.test(read(file)), `${relative(file)} is expected to name site.json`);
  }
  for (const file of allSourceFiles) {
    if (!allowed.has(file)) {
      assert.ok(
        !naming.test(read(file)),
        `${relative(file)} must reach site.json through its application boundary, not inside a library`,
      );
    }
  }
});

test("the module is self-contained", () => {
  // A module file that reaches outside the module by relative path would
  // make the package depend on this repository's layout; the package
  // entries and bare dependencies are the only ways out.
  assert.ok(allSourceFiles.length > 0, "the module is expected to have sources");
  for (const file of allSourceFiles) {
    for (const edge of importsOf(file)) {
      assert.ok(
        edge.resolved === null || edge.resolved.startsWith(moduleDir),
        `${relative(file)} must not import from outside the module`,
      );
      assert.ok(
        !/(?:^|\/)(?:md-to-html|components|app)\//u.test(edge.specifier),
        `${relative(file)} must not import from the site`,
      );
    }
  }
});
