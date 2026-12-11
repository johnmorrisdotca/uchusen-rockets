# Agents: start here

<!--
Template: kazoku-ui templates/AGENTS.md. Copy it to AGENTS.md at the repo root and fill in the Facts table below the marker.
Everything above the marker is the same in every package repo: change it here, then copy it over, never by hand in one repo.
Everything below the marker belongs to the repo. Public repo: no private hosts, addresses, home paths, logins or keys.
-->

This repo is one of the family of John Morris's npm packages. The rules every package repo shares are below; what differs is in the **Facts** table under the marker.

## Read first

1. spx-stats `docs/package-work.md` (https://github.com/spxis/spx-stats/blob/main/docs/package-work.md), and the section "Who may change what" in spx-stats `AGENTS.md`. They hold the boards, filing, checks, release, hand-off and reporting rules. If your session has an spx-stats checkout, `git pull` it first.
2. This repo's `CONTRIBUTING.md` and README, for the rules and commands of the code itself.
3. The Facts table below: your board, ports, checks, release path and hand-off project.

## Work

- **Board.** Every ticket for this repo is on the board named in Facts, titled `<title prefix>: ...` with `--area <title prefix>`. From the spx-stats checkout's `web/` directory: `pnpm task --board <board> list`, then `claim <id> "<who>"` with the whole id before you start. Read the ticket's full detail first. Anything you find outside your ticket becomes a new ticket; say so in your report. Never run `done`: the coordinating session closes tickets.
- **A gap in a shared part** (the view controls, theme switch, language picker, address state, save-as-image) is a `kazoku-ui:` ticket on the `kazoku-ui` board, not a copy or a workaround here.
- **One agent per repo**, in a new git worktree from `origin/main`. Never work in the main checkout or in another agent's worktree.
- **Ports.** Only the block in Facts. Check `lsof -iTCP:<port> -sTCP:LISTEN` first, stop only your own process by its PID, never `pkill`.
- **Commits.** As John Morris <john@johnmorris.ca>, Conventional Commits, subject 50 characters or less, no AI attribution, files added by name (never `git add -A`). Push fast-forward to `main` after `git fetch` and a rebase.
- **Never.** GitHub issues, pull requests, discussions or comments; a token, key or private address in any file, commit or ticket; John's SPX, SPXN or SPXIS marks in an MIT package (the one exception: the space packages wakusei-planets, hoshi-stars, chikyu-earth and uchusen-rockets carry the keywords `spaceprogramx`, `space-program-x` and `spx`, the README line "Part of Space Program X (SPX)" and the "Space Program X" header on printable sheets, John 2026-11-08; the brand is written "Space Program X"); anything that bills; a new package name, first publish, major version, deprecation or licence change without John's yes.
- **Japanese.** Whatever you write for John, give the English beside it. A docs page is in one language.

## Checks, release, hand-off

- **Before every push** run the checks in Facts. Green locally, then green in CI after the push (`gh run watch`).
- **Release.** Make a release commit (bump `package.json`, move the CHANGELOG's Unreleased block under the version), push it, wait for CI. **Do not tag and do not publish.** John runs the Release workflow (Actions → Release → Run workflow, from `main`). It checks the tag against `package.json`, runs the repo's check script, skips a version already on npm, tags `v<version>`, and publishes by trusted publishing. The repo's `release.yml` should call kazoku-ui's `reusable-release.yml` (kazoku-ui `docs/release-workflow.md`); the trusted-publisher entry on npmjs.com names `release.yml`.
- **Hand-off** for every finished ticket: write `<ticket-id>.json` and run `SPX_HANDOFF_PROJECT=<hand-off project> python3 -I scripts/handoff/handoff.py check|write <file>` from the spx-stats checkout (the variable on the same command line; the id is the ticket's whole id). Read the replies at the start and before you finish. Then release your hold: `pnpm task --board <board> release <id> --by "<who>"`.
- **Report** in under 12 lines, first line `<your name>, ticket <id> (<title>)` (`subagent of <name>` for a subagent): what changed, shas, CI, anything John must decide, new tickets, and last `HAND-OFF WRITTEN: <path>`. If you stop for any reason, say so at once.

<!-- repo-specific: everything below this line belongs to this repo. A template update never touches it. -->

## Facts

| | |
|---|---|
| Package | `@johnmorrisdotca/uchusen-rockets` |
| Repo | `johnmorrisdotca/uchusen-rockets` |
| Board | `modules` (Modules and misc; see the one-home table in spx-stats `docs/package-work.md`) |
| Title prefix and `--area` | `uchusen-rockets` |
| Ports | 8275 to 8299: 8275 the demo and dev, 8276 the tests, 8277 the picture scripts, 8278 and up anything else |
| Checks before a push | `pnpm check`, `pnpm test:readme`, `pnpm test:demo` (`pnpm verify` runs all of them) |
| CI image | `pnpm test:e2e:image` runs those browser tests in CI's Playwright image at 4 CPUs, two at a time. Playwright arguments go after `--`. Not a push check. |
| Release | `release.yml` → `reusable-release.yml`; trusted publisher entry: `release.yml` |
| Hand-off project | `uchusen-rockets` |

## Tooling

- Biome uses the shared kazoku-ui config. Run `pnpm lint` and `pnpm typecheck`. / Biome は kazoku-ui の共通設定を使います。`pnpm lint` と `pnpm typecheck` を実行します。
- Vitest runs unit tests with V8 coverage in `pnpm test:coverage`, as part of `pnpm check`. The four coverage thresholds in `vitest.config.ts` may only rise. / `pnpm check` 内の `pnpm test:coverage` で Vitest の単体テストと V8 カバレッジを実行します。`vitest.config.ts` の4つのカバレッジ下限は引き上げのみです。
- `pnpm test:demo` runs Playwright, including axe accessibility checks and screenshot comparisons in Linux Chromium. `pnpm verify` runs the full local gate. / `pnpm test:demo` で Playwright を実行し、axe のアクセシビリティ検査と Linux Chromium での画像比較を行います。`pnpm verify` ですべてのローカル検査を実行します。

## This repo

Rockets drawn by code from sourced sizes. `CONTRIBUTING.md` has the rules and the commands; the ones an agent gets wrong:

- A figure names its source, or is blank: never estimate to fill a gap.
- No logos, marks or flags on any mesh or drawing; a model is labelled as what it shows.
- The core has no dependency; the element loads three.js only for a 3D view. The family's shared parts (`@johnmorrisdotca/kazoku-ui`) are a dev dependency used by the demo only.
- The demo keeps a strict Content-Security-Policy: `style-src 'self'`, with no hash. The kazoku-ui controls and chikyu-earth's elements adopt their styles, so none is needed (chikyu-earth 0.10.0).
- The demo's Earth (`demo/earth.ts`) is off by default and loads only when chosen. `e2e/freeze.demo.ts` holds what it may cost: read it before changing its rate or adding anything that draws.

### Work in progress

The newest file in `~/Projects/handoffs/` on the owner's Mac says what is under way and what to do next. Read it first when it is there.
