// The pure kernel, held by property: slugs, language directories, URL
// spelling, table cells and the detector's range.

import assert from "node:assert/strict";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { test } from "vitest";
import * as fc from "fast-check";
import { getSlug, getTitle, isSafeSlug } from "../src/slugs.ts";
import { toLanguageDirectory } from "../src/language.ts";
import { escapeUrlPath, formatLinkDestination } from "../src/markdown/names.ts";
import { renderTableLine, splitCells } from "../src/meta/row.ts";

const slugLike = fc.stringMatching(/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u);

test("a slug survives the title round trip", () => {
  fc.assert(
    fc.property(slugLike, (slug) => {
      assert.equal(getSlug(getTitle(slug)), slug);
      assert.equal(isSafeSlug(slug), true);
    }),
  );
});

test("slugifying is idempotent, whatever the title", () => {
  fc.assert(
    fc.property(fc.string(), (title) => {
      assert.equal(getSlug(getSlug(title)), getSlug(title));
    }),
  );
});

test("a safe slug is one visible bounded segment", () => {
  fc.assert(
    fc.property(fc.string(), (slug) => {
      if (isSafeSlug(slug)) {
        assert.equal(slug.includes("/"), false);
        assert.equal(slug.includes("\\"), false);
        assert.equal(slug.startsWith("."), false);
        assert.ok(Buffer.byteLength(slug, "utf8") <= 252);
      }
    }),
  );
});

test("a language directory is a plain segment, und, or none", () => {
  const original = console.warn;
  console.warn = () => {};
  try {
    fc.assert(
      fc.property(fc.string(), (language) => {
        const directory = toLanguageDirectory(language);
        if (language === "") {
          assert.equal(directory, null);
        } else {
          assert.ok(directory !== null);
          assert.match(directory, /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u);
        }
      }),
    );
  } finally {
    console.warn = original;
  }
});

test("an escaped path segment decodes back to itself", () => {
  const encodable = fc.string().filter((value) => {
    try {
      encodeURIComponent(value);
      return true;
    } catch {
      return false;
    }
  });
  fc.assert(
    fc.property(encodable, (value) => {
      const escaped = escapeUrlPath(value);
      assert.equal(escaped.includes("/"), false);
      assert.equal(decodeURIComponent(escaped), value);
    }),
  );
});

test("a formatted link destination re-parses downstream to the same URL", () => {
  const urlChars = fc.constantFrom(...Array.from("abc ()-_./:<>?&=#"));
  fc.assert(
    fc.property(fc.string({ unit: urlChars, maxLength: 20 }), (url) => {
      const destination = formatLinkDestination(url);
      const tree = unified().use(remarkParse).use(remarkGfm).parse(`[label](${destination})`);
      const paragraph = tree.children[0] as {
        children?: { type: string; url?: string }[];
      };
      assert.equal(paragraph.children?.length, 1, destination);
      assert.equal(paragraph.children?.[0]?.type, "link", destination);
      assert.equal(paragraph.children?.[0]?.url, url, destination);
    }),
  );
});

test("a table cell round-trips when it holds no newline or edge space", () => {
  const cell = fc.string().filter((value) => !/[\r\n]/u.test(value) && value === value.trim());
  fc.assert(
    fc.property(cell, (value) => {
      assert.deepEqual(splitCells(renderTableLine([value])), [value]);
    }),
  );
});
