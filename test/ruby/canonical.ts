// Canonical HTML meaning for the gollum differential checks: renderer
// decoration is dropped, hrefs and math are normalized to what they mean.

import fs from "node:fs";
import path from "node:path";
import { parseFragment } from "parse5";

// The site's declared languages, read from the same file the CLI reads:
// a hardcoded list would silently miss a language the site added.
const site = JSON.parse(
  fs.readFileSync(path.join(import.meta.dirname, "..", "..", "data", "site.json"), "utf8"),
) as { languages: string[] };

const languagePrefix = new RegExp(`^/(?:${site.languages.join("|")})(?=/|$)`, "u");

const normalizeHref = (href: string): string => {
  const decoded = decodeURI(href);
  const withoutMd = decoded.replace(/\.md(?=#|$)/u, "").replaceAll(" ", "-");
  return withoutMd.replace(languagePrefix, "");
};

const normalizeSrc = (src: string): string => {
  const decoded = decodeURI(src);
  return decoded.startsWith("/") ? decoded : `/${decoded}`;
};

const canonicalAttributes = (tagName: string, attrs: { name: string; value: string }[]): string =>
  attrs
    .filter((attr) => {
      if (attr.name === "class" || attr.name === "rel") {
        return false;
      }
      return !(
        tagName === "img" &&
        (attr.name === "width" || attr.name === "height" || attr.name === "alt")
      );
    })
    .map((attr) => ({
      name: attr.name,
      value:
        attr.name === "href"
          ? normalizeHref(attr.value)
          : attr.name === "src"
            ? normalizeSrc(attr.value)
            : attr.value,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((attr) => `${attr.name}="${attr.value}"`)
    .join(" ");

const textOf = (node: { value?: string; childNodes?: unknown[] }): string =>
  (node.value ?? "") +
  (node.childNodes ?? [])
    .map((child) => textOf(child as { value?: string; childNodes?: unknown[] }))
    .join("");

export function canonical(html: string): string {
  const walk = (node: unknown): string => {
    if (typeof node !== "object" || node === null) {
      return "";
    }
    const entry = node as {
      nodeName: string;
      tagName?: string;
      value?: string;
      attrs?: { name: string; value: string }[];
      childNodes?: unknown[];
    };
    if (entry.nodeName === "#text") {
      const text = (entry.value ?? "").replace(/\s+/gu, " ");
      return text.trim() === "" ? "" : `T:${text}`;
    }
    if (entry.nodeName === "#comment" || entry.nodeName === "#documentType") {
      return "";
    }
    if (entry.tagName === undefined) {
      return (entry.childNodes ?? []).map(walk).join("");
    }
    const children = (entry.childNodes ?? []).map(walk).join("");
    if (entry.tagName === "a" && children === "") {
      return "";
    }
    const attrs = canonicalAttributes(entry.tagName, entry.attrs ?? []);
    if ((entry.attrs ?? []).some((attr) => attr.name === "data-math-style")) {
      return `MATH(${children.replace(/^T:\s*/u, "T:").trimEnd()})`;
    }
    if (entry.tagName === "pre") {
      return `PRE(${textOf(entry).replace(/\s+/gu, " ").trim()})`;
    }
    const text = entry.tagName === "code" ? children.trimEnd() : children;
    return `<${entry.tagName} ${attrs}>${text}</${entry.tagName}>`;
  };
  return walk(parseFragment(html));
}
