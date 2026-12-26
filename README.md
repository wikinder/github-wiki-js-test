# github-wiki-js-test

[WIP] `@wikinder/github-wiki`: a private NPM module whose `Wiki` class represents the Wikinder GitHub Wiki.

> [!NOTE]
> This repository is a **throwaway prototype**; the production project begins in April 2027. We change direction or redesign from scratch at any time based on rational thinking grounded in new discoveries or experiments. The module is private (`"private": true`) and is not published.

The site that renders the wiki is a separate project (`wikinder-site-test`); this repository contains no HTML rendering.

## Directory structure

- `.bundle/config` — Ruby Bundler config for project-local gem installation
- `data/`
  - `md/` — GFM converted from the wiki by the CLI
  - `site.json` — Site metadata; the CLI reads its language keys
- `bin/github-wiki-to-md.ts` — The conversion CLI
- `docs/` — Generated API documentation (Markdown)
- `src/` — The module's source
  - `index.ts` — The `Wiki` class (the public API): opening, page readers, the Markdown export, META.md
  - `page.ts` / `page-reading.ts` — The `WikiPage` class, and the pages it reads
  - `build.ts` / `build-host.ts` / `routes.ts` / `outputs.ts` / `front-matter.ts` / `output-host.ts` / `redirects.ts` / `write.ts` / `errors.ts` / `options.ts` / `special.ts` — The export's parts
  - `format.ts` / `schema.ts` — The public entries besides the root: the format's vocabulary (including `SPECIAL_PAGES`), and the front matter schema
  - `language.ts` / `slugs.ts` — Language codes and slugs
  - `git/` — The git access: `index.ts` (the `WikiGit` class), `walk.ts` (the one history walk), `support.ts`
  - `markdown/` — The dialect conversion: `names.ts`, `resolver.ts`, `ranges.ts`, `code-math.ts`, `html.ts`, `html-dom.ts`, `math.ts`, `render.ts`
  - `meta/` — The META.md model: `index.ts` (the `WikiMeta` class), `source.ts`, `row.ts`, `table.ts`, `legacy.ts`, `write.ts`, `rows.ts`, `redirects.ts`, `sync.ts`
- `test/`
  - `fixtures/test-wiki/` — Test GitHub Wiki as submodule
  - `ruby/` — Gollum compatibility test
  - `*.test.ts` — Unit tests of the module
- `lint/`
  - `comment-rules.ts` — Local Oxlint rule: no detached comment blocks
  - `comment-rules.test.ts` — The rule's unit tests
  - `tsconfig.json` — TypeScript settings for `lint/`
- `.gitignore` — Paths excluded from Git
- `.gitmodules` — Submodule definition for `test/fixtures/test-wiki/`
- `.oxfmtignore` — Oxfmt ignore list (empty: nothing is ignored)
- `.pnpmfile.mjs` — pnpm install hook giving Stryker, TypeDoc and eslint-plugin-tsdoc their own TypeScript 6
- `AGENTS.md` — Guidance for agents
- `Gemfile` — Ruby dependencies
- `Gemfile.lock` — Locked Ruby dependency versions
- `LICENSE` — License file
- `README.md` — This file
- `TODO.md` — TODO list
- `knip.json` — Unused-code check settings
- `nx.json` — Nx workspace settings
- `oxlint.json` — Linter settings
- `package.json` — The `@wikinder/github-wiki` package: exports, CLI, dependencies
- `pnpm-lock.yaml` — Locked NPM dependency versions
- `pnpm-workspace.yaml` — pnpm settings
- `project.json` — Nx targets
- `stryker.config.ts` — Mutation testing settings
- `tsconfig.json` — TypeScript settings
- `typedoc.config.ts` — API documentation settings
- `vitest.config.ts` / `vitest.ruby.config.ts` — Unit and Gollum-check test settings

## Usage

The tasks are Nx targets in `project.json`; run them through Nx (`pnpm exec nx <target> github-wiki-js-test`). Install the dependencies with the setup target rather than by hand, and run it again whenever the dependency files change.

- `pnpm exec nx setup github-wiki-js-test`
  Installs the NPM and Ruby dependencies.
- `pnpm exec nx check github-wiki-js-test`
  Runs the linter, type and format checks, including the lint rule and the root configuration files.
- `pnpm exec nx format github-wiki-js-test`
  Formats the source and configuration files.
- `pnpm exec nx test github-wiki-js-test`
  Runs the module's unit tests and the lint rule's tests.
  - `… test-changed github-wiki-js-test`
    Runs only the unit tests affected by the files changed since HEAD (a loop accelerator, not a gate).
  - `… test-coverage github-wiki-js-test`
    Runs the unit tests with coverage. The thresholds are a floor, not a goal: adequacy is measured by mutation testing.
  - `… test-mutation github-wiki-js-test`
    Runs mutation testing. Periodic only; not part of `test`.
  - `… test-ruby github-wiki-js-test`
    Runs the Gollum compatibility check (needs the wiki submodule, converted Markdown and the Ruby gems).
- `pnpm exec nx convert github-wiki-js-test`
  Converts the wiki to Markdown. As side effects it synchronizes the wiki's `META.md`, regenerates `data/md/` and records the wiki HEAD in `.cache/head`; review those changes afterwards.
- `pnpm exec nx docs github-wiki-js-test`
  Regenerates the API documentation in `docs/` from the package's exports.
- `pnpm exec nx check-exports github-wiki-js-test`
  Checks for unused files, exports and dependencies.

Node.js v26 and Ruby v4 are required; the requirements are recorded in the `Gemfile` and `package.json`.

## Overview

This project is a class representing the Wikinder GitHub Wiki: it opens the wiki repository, reads its pages and history, and holds its metadata. One of its operations exports the wiki as GFM with YAML front matter. It can work with any GitHub Wiki, although we do not offer support for external use. Rendering the wiki as a static HTML site is the separate site project's job.

GitHub Wiki originally ran on Gollum, a Ruby wiki system developed by GitHub. The two have since diverged; GitHub Wiki's current backend is proprietary, while Gollum continues as a compatible implementation. Gollum's newer features (such as `__TOC__` and subdirectories) are not reflected in GitHub Wiki.

```mermaid
graph TD
    A["Wikinder GitHub Wiki"] -->|"Wiki class"| B["Pages, history, metadata"]
    B -->|"export"| C["GFM with YAML front matter"]
```

We only support Markdown articles.

The export converts GitHub Wiki Markdown (including the internal link syntax `[[...]]`) to GFM with YAML front matter. This makes the wiki articles more interchangeable, and keeps the corpus complete and intelligible without GitHub, GitHub Wiki or Gollum.

The defaults are opt-in: no metadata file, no site language and no language detector is a complete export, with languageless articles at the root and no `language` in their front matter. Labels live in the metadata table: editors attach whatever word they like, and only `unlisted` and `unpublished` mean anything to the site; no label value is an error, so without a metadata file neither can take effect. A page's author is its creator — the oldest commit's author — with or without the table.

The Ruby `gollum-lib` module offers no readable API for Markdown-to-Markdown conversion. That conversion is done by our own Gollum-compatible TS class, `@wikinder/github-wiki`.

## Development

This project uses the following tools for maintainability:

- pnpm: Package manager.
- Nx: Task runner.
- TypeScript v7: Type checking.
- Oxlint & Oxfmt: TS linter and formatter.
- Vitest: Unit tests.
- fast-check: Property-based tests.
- Stryker: Mutation testing.
- Zod: Runtime validation of external data.

### Test design

- Ground truth stands outside the implementation. Tests are written from the specification, from behaviour verified on the real GitHub Wiki, and from fixtures — never from the implementation's current output. A test that would pass unchanged against a wrong implementation is not a test.
- Behaviour is pinned at boundaries: URL semantics, the export's output shapes. Tests that reach into internals break under refactoring and are not written.
- Adequacy is measured, not judged. `pnpm exec nx test-mutation github-wiki-js-test` runs Stryker over the files named in `stryker.config.ts` and reports a mutation score; no baseline is recorded for the current tree yet; that file is where the next periodic run records it, with the equivalent mutants triaged then. It runs periodically, not in the check chain — minutes, not seconds.
- Property-based tests (fast-check) stand beside the example tests for the pure cores: the examples pin the readings that matter, the properties pin the shape for every generated input.
- Layers and budgets. The unit suite is the iteration loop: budget 15 seconds (measured 3 seconds). A change that pushes the suite past its budget is a design question, not a nuisance.
