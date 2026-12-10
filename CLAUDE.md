# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

memtomem.com — the public homepage and documentation site for [memtomem](https://github.com/memtomem/memtomem) (LTM) and [memtomem-stm](https://github.com/memtomem/memtomem-stm) (STM), an MCP-native memory infrastructure for AI agents. This repo is a **2026 AI Champion** contest entry (일반 트랙) by DAPADA Inc., licensed Apache 2.0.

Deployed via **GitHub Pages** using GitHub Actions (`.github/workflows/deploy.yml`). Pushes to `main` trigger automatic builds.

## Tech Stack

- **Astro + Starlight** — static site generator with docs framework
- **Node.js 22.23.4+** (`.nvmrc` pins the CI major), npm

## Commands

```bash
npm install          # install dependencies
npm run dev          # dev server (localhost:4321)
npm run check:docs   # versions, CLI/config surface, EN/KO, code fences
npm run check:types  # astro check (TypeScript in .astro and src/**/*.ts)
npm test             # node --test scripts/*.test.mjs
npm run build        # production build → dist/
npm run test:built   # node --test scripts/built/*.test.mjs (reads dist/; run after build)
npm run preview      # preview production build locally
```

## Architecture

```
src/
  pages/index.astro       # Landing page shell (NOT Starlight layout): <LandingDocument> + <Landing>
  pages/ko/index.astro    # Korean landing-page shell
  content/landing/        # Landing copy: en.json, ko.json (strict schema in lib/landing-schema.ts)
  components/landing/     # Landing sections; hrefs, ids, commands and tags live here, not in the copy
  components/chrome/      # SiteFooter (landing footer), ProductSwitch (product tabs)
  components/starlight/   # Starlight overrides: SiteTitle (header tabs), Sidebar (tabs in the sidebar below 72rem)
  layouts/LandingDocument.astro  # Temporary landing <html>/<head>/nav shell
  lib/landing.ts          # Locale routes and copy loader
  data/docs-contract.json # Reviewed upstream versions/counts/hashes
  data/site-nav.mjs       # Product tabs and each tab's sidebar
  content/docs/           # Starlight docs pages (Markdown)
    guides/               # Product-neutral: Get Started + Help pages
    ltm/                  # memtomem (LTM): guides, concepts, reference (incl. configuration)
    stm/                  # memtomem-stm (STM): guides, concepts, reference (incl. configuration)
    use-cases/            # Scenario walkthroughs
  styles/custom.css       # Starlight theme overrides + brand tokens
  styles/chrome.css       # Product tab styles
  assets/                 # Logo SVGs
public/guides/, public/reference/, public/ko/…  # Hash-preserving redirects for moved doc URLs
```

**Key distinction**: the landing (`src/pages/index.astro`, `src/pages/ko/index.astro`) is a standalone Astro page with its own HTML/CSS (not a Starlight doc), assembled from `LandingDocument`, the landing components and the copy JSON. All other pages under `src/content/docs/` use the Starlight docs layout with sidebar, search, and table of contents.

Navigation is configured in `src/data/site-nav.mjs`: four product tabs (Guides, LTM, STM, Use Cases), each with its own sidebar, passed to `starlight-sidebar-topics` in `astro.config.mjs`. Slugs must match file paths under `src/content/docs/`, and every document belongs to exactly one tab (`npm run check:docs` enforces both).

## Brand

- Accent: `#534AB7`, Teal: `#1D9E75`, Coral: `#D85A30`
- Font: Pretendard Variable (self-hosted via the npm `pretendard` package, bundled by Vite under `dist/_astro/`), system fallback on docs
- CSS tokens defined in `src/styles/custom.css` (Starlight overrides) and `src/styles/landing.css` (landing)

## Language

The root locale is **English** and `/ko/` is its Korean mirror. Every English document must keep the same-path Korean document in sync. Landing copy is also paired (`src/content/landing/en.json`, `src/content/landing/ko.json`); `scripts/landing-copy.test.mjs` keeps their keys, inline markup and code identical.

## Documentation Contract

- Keep the site as an exhaustive mirror of supported upstream CLI and configuration options. Do not collapse the reference into a recommended-only subset.
- Use `src/data/docs-contract.json` as the reviewed snapshot for Core, STM, and OpenCode versions, tool counts, CLI groups, and environment-variable hashes.
- Update English and Korean together. `npm run check:docs` enforces pairing and critical contract details; `npm run build` also validates generated internal routes and fragments.
- On a Core or STM version bump, add the superseded version to the explicit `STALE_VERSIONS` list in `scripts/upstream-contract.mjs` (both checkers use it); do not replace it with a site-wide lower-semver rule that would reject historical notes or independently versioned integrations. Entries match on a version boundary, so a prefix such as `0.1.2` does not flag historical `v0.1.23` notes.
- Prefer first-success flows in beginner pages (`mm init → mm status → mm add → mm search`; `mms init --demo --client auto → mms doctor`) while retaining the full option surface in reference pages.
- `.mcp.json` is local tooling state and must remain untracked unless the user explicitly changes that policy.
