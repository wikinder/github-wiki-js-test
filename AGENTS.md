# Instructions for coding agents

## Build and test commands

See `README.md` (Usage) for the commands themselves; this section only adds what the README does not say.

- `pnpm exec nx convert github-wiki-js-test` has the side effects listed in the README (META.md synchronization, `data/md/` regeneration, `.cache/head`); inspect them afterwards.

Verification runs where the change was made: whoever produces a change runs the checks and tests (`pnpm exec nx check github-wiki-js-test` and `pnpm exec nx test github-wiki-js-test`, plus `pnpm exec nx test-ruby github-wiki-js-test` when the oracle is involved) in their own environment and reports what ran and the counts.

Gotchas:

- The one TypeScript project is the repository root itself: the private `@wikinder/github-wiki` package, sources in `src/` and the CLI in `bin/github-wiki-to-md.ts`. The site that renders the exported Markdown is a separate repository; nothing here renders HTML. The lint rule in `lint/` and the root configuration files are checked by the same project's targets. Type checking uses `tsconfig.json` (and `lint/tsconfig.json` for the rule). Preserve their strictness, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`; do not weaken compiler options to silence errors.
- TypeScript tests live in `test/` (the module, and the Ruby oracle under `test/ruby/`) and `lint/` (the lint rule), and run on Vitest. The TypeScript side's tasks are Nx targets in `project.json`; keep them in sync.
- The exported format's primary executable definition is the language-agnostic data in `conformance/cases/` (format documented in `conformance/README.md`); `test/conformance.test.ts` runs it and `test/ruby/conformance-oracle.test.ts` checks oracle-provenance cases against gollum-lib. The dialect itself is specified in `spec/gfm.md` (the GFM specification as the base language, followed by the project's delta, whose examples are executable); `test/spec-examples.test.ts` extracts and checks those examples. Add behaviour there first; expected values come from the specification, the oracle, or behaviour verified on the real GitHub Wiki — never from the implementation's current output.
- Tests run against fixtures the tests themselves construct, and the unit tests must pass in a fresh worktree with no build behind them. Never make a test depend on the generated `data/md/`, on a construct's presence in the test wiki, or on a third-party service being reachable: build the fixture, or serve the pinned package locally, instead.

The test design criteria are in the README (Development — Test design).

## How to judge behaviour

In order of precedence:

1. Behaviour yuuki has empirically verified on the real GitHub Wiki
2. Local verification: running the code and reading sources such as the gollum-lib 6.1.0 and gollum-rugged_adapter 3.0 source code, vendored locally under `vendor/bundle/ruby/4.0.0/gems/` in each worktree
3. Our own reasonable behaviour, as an exception, where the GitHub Wiki or gollum-lib behaviour appears to be a bug or an edge case

- Verification is primarily local: reading source code such as gollum-lib and gollum-rugged_adapter and running commands. Verification against the live GitHub Wiki is done by yuuki, not by agents. A search-engine summary is not evidence.
- Wiki editors are an uncontrolled general public, so all realistic and reasonable syntax must basically be supported.
- The test wiki (`github-wiki-js-test.wiki`, the `test-wiki` submodule at `test/fixtures/test-wiki`) is only a test corpus. Never use the presence or absence of a construct in it as grounds for scope or severity.

Settled questions — do not re-litigate:

- Wikilink pipe order is `[[Display|Target]]`; piped images are the reverse (`[[Path|Caption]]`). Verified against gollum-lib's own tests (positional parsing — `reverse_links` applies only to creole/mediawiki, and we support Markdown only) and consistent with live-wiki rendering.
- For local tests with gollum-lib, its Markdown renderer must be replaced with commonmarker 2.x. github-markup 4.0.1 (a gollum-lib 6.1.0 dependency) calls `CommonMarker.render_html`, but in commonmarker 2.x the class is `Commonmarker` and the method is `to_html`. Replace the whole `MARKDOWN_GEMS` hash so that no other renderer can be selected by fallback:

  ```ruby
  GitHub::Markup::Markdown::MARKDOWN_GEMS.replace(
    'commonmarker' => proc { |content, options: {}|
      Commonmarker.to_html(
        content,
        options: {
          render: { unsafe: true, hardbreaks: false, gfm_quirks: true, escaped_char_spans: false },
          extension: {
            math_dollars: true,
            math_code: true,
            strikethrough: true,
            tagfilter: true,
            table: true,
            autolink: true,
            tasklist: true,
            footnotes: true
          }
        },
        plugins: { syntax_highlighter: nil }
      )
    }
  )
  ```

## Working principles

- Work on the requested branch or worktree. Do not alter `main` for work assigned to another branch.
- Never parse HTML with regular expressions. Use a parser.
- A comment names a module by its role or symbol, not by file path: a path in a comment goes stale silently, and no standard tool checks it.
- For Markdown-to-Markdown conversion, judge the result after re-parsing it downstream, not from the output string alone.
- Review broadly first, deeply second. Tunnel vision on a single interesting point is the failure mode to guard against.
- Cite the source of every conclusion.
- Do not dismiss a point as mere design judgment; raise it as a design problem and consult yuuki. Design is an important part of this project.
- When an answer contained an error, skip the apology and reconstruct the correct answer.
- Keep generated files and build side effects only when they are relevant to the requested change; inspect `git status` after Nx tasks.
- Commit and push only when yuuki explicitly instructs it, and do not create a PR unless yuuki explicitly asks. Until then, leave changes uncommitted so that everything lands in a single commit.
- Reports and consultation with yuuki are in Japanese.
