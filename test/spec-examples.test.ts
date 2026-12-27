// Extracts the delta part's example blocks from spec/gfm.md and checks each
// against the implementation: the specification document itself is the test.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { render } from "../src/markdown/index.ts";

const specPath = path.join(import.meta.dirname, "..", "spec", "gfm.md");
const spec = fs.readFileSync(specPath, "utf8");

const deltaStart = spec.indexOf("# GHW Markdown deltas");
assert.ok(deltaStart !== -1, "spec/gfm.md is expected to carry the GHW deltas");

interface SpecExample {
  line: number;
  input: string;
  output: string;
}

// The first and last blank lines of an example are decorative, as in the GFM spec.
function trimBlankEdges(lines: string[]): string[] {
  const start = lines[0] === "" ? 1 : 0;
  const end = lines.at(-1) === "" ? lines.length - 1 : lines.length;
  return lines.slice(start, end);
}

function extractExamples(): SpecExample[] {
  const lines = spec.slice(deltaStart).split("\n");
  const examples: SpecExample[] = [];
  let index = 0;
  while (index < lines.length) {
    const opening = /^(`{3,}) example$/u.exec(lines[index] ?? "");
    if (!opening) {
      index += 1;
      continue;
    }
    const fence = opening[1]?.length ?? 0;
    const startLine = deltaStart + spec.slice(0, deltaStart).split("\n").length + index;
    const body: string[] = [];
    index += 1;
    while (index < lines.length && !isClosingFence(lines[index], fence)) {
      body.push(lines[index] ?? "");
      index += 1;
    }
    assert.ok(index < lines.length, `spec/gfm.md: example at line ${startLine} is unclosed`);
    index += 1;
    const dot = body.findIndex((line) => line === ".");
    assert.ok(
      dot !== -1,
      `spec/gfm.md: example at line ${startLine} has no input/output separator`,
    );
    const input = trimBlankEdges(body.slice(0, dot)).join("\n");
    const output = trimBlankEdges(body.slice(dot + 1)).join("\n");
    examples.push({ line: startLine, input, output });
  }
  return examples;
}

function isClosingFence(line: string | undefined, length: number): boolean {
  return line !== undefined && line.length >= length && /^`+$/u.test(line);
}

const examples = extractExamples();

test("the specification carries executable examples", () => {
  assert.ok(examples.length >= 10, `only ${examples.length} examples were extracted`);
});

for (const example of examples) {
  test(`spec example at gfm.md:${example.line}`, () => {
    assert.equal(render(example.input), example.output, `input:\n${example.input}`);
  });
}
