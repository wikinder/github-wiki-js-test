// The API documentation covers the package's public surface only: the entry
// points are the package.json exports, so a new or narrowed export changes
// the documentation with it and internal modules never become API pages.
// TypeDoc does not discover a .ts config by itself; the docs targets name
// this file through --options.

import fs from "node:fs";

const packageJson = JSON.parse(
  fs.readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { exports: Record<string, unknown> };

const entryPoints = Object.values(packageJson.exports).map((entry) => {
  if (typeof entry !== "string") {
    throw new Error(`typedoc: package export is not a plain path: ${JSON.stringify(entry)}`);
  }
  return entry;
});

export default {
  entryPoints,
  out: "docs",
  tsconfig: "tsconfig.json",
  excludePrivate: true,
  excludeInternal: true,
  githubPages: false,
  // Source links name the branch, not the commit, and the template is
  // explicit: neither a commit hash nor the remote's spelling (SSH or
  // HTTPS) may change the generated pages.
  gitRevision: "main",
  // A worktree's .git is a file, which TypeDoc's repository discovery
  // does not recognize. Assuming the repository makes generation
  // identical in every checkout; the template carries the src prefix.
  sourceLinkTemplate:
    "https://github.com/yuuki7/github-wiki-js-test/blob/{gitRevision}/src/{path}#L{line}",
  disableGit: true,
  cleanOutputDir: true,
  plugin: ["typedoc-plugin-markdown"],
  // Prettier formats the Markdown, so table padding does not follow the
  // generating terminal's width: every checkout produces identical pages.
  formatWithPrettier: true,
  readme: "none",
  entryFileName: "index.md",
  hidePageHeader: true,
  indexFormat: "table",
  parametersFormat: "table",
  propertiesFormat: "table",
  interfacePropertiesFormat: "table",
  typeDeclarationFormat: "table",
  expandObjects: true,
  useCodeBlocks: true,
};
