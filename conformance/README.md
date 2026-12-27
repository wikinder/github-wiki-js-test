# Conformance cases

Language-agnostic input/expected-output pairs that define correctness. Each case is a JSON data file in `cases/`; `test/conformance.test.ts` executes every case against the implementation. Another language's implementation can use the same files without reading TypeScript. There is no prose specification: the data and its mechanical checks are the contract.

## Case format

```json
{
  "id": "unique-kebab-id",
  "title": "What the case pins",
  "provenance": "spec",
  "options": { "siteLanguage": null, "metaFile": false },
  "input": {
    "steps": [{ "files": { "Foo.md": "body [[Bar]]" }, "assets": {} }]
  },
  "expected": {
    "Foo.md": "---\n...\n---\n\nbody [Bar](/Bar)\n"
  },
  "expectedAssets": {},
  "expectedMeta": null,
  "expectedError": null
}
```

- `provenance`: `spec` (stated invariant or GitHub-compatible behaviour), `oracle` (pinned against gollum-lib), or `verified-github` (empirically verified behaviour). `gollumOracle: true` opts a dialect case into `test/ruby/conformance-oracle.test.ts`, which checks that the case's expected body means what gollum-lib 6.1.0 renders for its input. Only cases where gollum and GitHub genuinely agree carry that flag; known gollum-only behaviour is recorded in `README.md:81`.
- `options`: `siteLanguage` (string or `null`), `metaFile` (`true` when `META.md` is read), `ignoreMeta` (`true` to disregard the committed metadata file), and `prevHeadStep` (the 1-based step whose commit id is passed as `prevHead` for incremental synchronisation). All default to `null` / `false`, the module's opt-in defaults. No language detector is injected, so language comes only from META rows and `siteLanguage`.
- `input.steps`: each step is a commit. `files` adds or overwrites named text files; `assets` adds or overwrites base64-encoded binary files; `delete` removes named files; `author` (default `fixture`) sets the commit's author. Step `i` commits at `2025-01-<i+1>T00:00:00Z`, so author and dates in front matter are deterministic. `input.uncommittedFiles` are written to the working tree after the last commit, uncommitted.
- `expected`: output path to exact exported text. `expectedAssets`: output path to exact exported bytes as base64. Every expected path must exist with those bytes, and no other path may be emitted.
- `expectedMeta`: the exact `META.md` content after `writeMeta()`, or `null` when write-back is not checked. Requires `metaFile: true`.
- `expectedError`: the error kind the export must refuse with (`meta-duplicate-row`, `meta-row-malformed`, `redirect-cycle`, `redirect-missing-target`, `uncommitted-page`), or `null`. An error case emits nothing and writes no META.

## Mechanical checks

`test/conformance.test.ts` validates each case and its run:

1. The case data itself conforms to a strict Zod schema; `id` matches the file name and is unique.
2. Every expected path is confined, and every expected `.md` front matter parses under `src/schema.ts`'s discriminated union.
3. The emitted tree equals `expected` and `expectedAssets` exactly (paths and bytes), and repeated exports agree.
4. Every emitted `.md` front matter parses under the same schema, and its body is idempotent under the Markdown conversion.
5. When `expectedMeta` is set, the rewritten `META.md` matches it byte for byte.
6. When `expectedError` is set, opening and exporting refuse with that error kind; the implementation's message text is not part of the case.

Expected values are written from the specification invariants, the pinned gollum-lib oracle, or behaviour verified on the real GitHub Wiki. They are never copied from the implementation's current output. If a case fails, decide which side is wrong and change that one; do not edit the expectation to match a passing run.
