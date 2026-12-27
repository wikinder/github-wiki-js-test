import assert from "node:assert/strict";
import { test } from "vitest";
import { escapeCell, parseRow, splitCells, renderTableLine } from "../../src/meta/row.ts";

test("a cell round-trips through its escapes", () => {
  assert.equal(escapeCell("O-|Chan"), "O-\\|Chan");
  assert.equal(escapeCell("back\\slash"), "back\\\\slash");
  assert.equal(escapeCell("two\nlines"), "two lines");
  const line = renderTableLine(["[[Title]]", "O-|Chan", "", "", "ja", ""]);
  assert.deepEqual(splitCells(line), ["[[Title]]", "O-|Chan", "", "", "ja", ""]);
});

test("a table line is not a row: headers, separators and blanks are skipped", () => {
  assert.equal(
    parseRow("| title | author | creation_date | modified_date | language | redirect_to | label |"),
    null,
  );
  assert.equal(parseRow("| --- | --- | --- | --- | --- | --- |"), null);
  assert.equal(parseRow("|  |"), null);
  assert.equal(parseRow(""), null);
});

test("a row is read into its fields, redirect included", () => {
  const parsed = parseRow(
    "| [[Old name]] | t | 2024-01-01T00:00:00Z | 2024-01-02T00:00:00Z | ja | [[New name]] | |",
  );
  assert.deepEqual(parsed, {
    slug: "Old-name",
    title: "Old name",
    author: "t",
    creationDate: "2024-01-01T00:00:00Z",
    modifiedDate: "2024-01-02T00:00:00Z",
    language: "ja",
    redirectTo: "New name",
    label: "",
  });
});

test("a broken row fails, naming the reason and the line", () => {
  assert.throws(() => parseRow("| [[A]] | t |", 3), /too few cells \(line 3\)/u);
  assert.throws(
    () => parseRow("| [[A]] | a | b | c | d | e | f | g |", 4),
    /extra cell\(s\) \(line 4\)/u,
  );
  assert.throws(() => parseRow("| A | a | b | c | d | | |"), /without a \[\[Title\]\] cell/u);
  assert.throws(() => parseRow("| [[]] | a | b | c | d | | |"), /empty \[\[\]\] cell/u);
  assert.throws(
    () => parseRow("| [[A]] | a | b | c | d | no-target | |"),
    /without a \[\[Title\]\] target/u,
  );
  assert.throws(() => parseRow("| [[A]] | a | b | c | d | [[]] | |"), /empty \[\[\]\] target/u);
});

test("a label is whatever the editor wrote; no value is an error", () => {
  const line = (label: string): string =>
    `| [[Foo]] | t | 2024-01-01T00:00:00Z | 2024-01-01T00:00:00Z | ja | | ${label} |`;
  assert.equal(parseRow(line("unlisted"))?.label, "unlisted");
  assert.equal(parseRow(line("unpublished"))?.label, "unpublished");
  assert.equal(parseRow(line(""))?.label, "");
  for (const label of ["draft", "Unlisted", "my_label2", "un listed", "a-b", "ラベル"]) {
    assert.equal(parseRow(line(label))?.label, label, label);
  }
});
