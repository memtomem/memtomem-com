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
npm run check:docs   # versions, CLI/config surface, EN/KO/ZH/JA, code fences
npm run check:types  # astro check (TypeScript in .astro and src/**/*.ts)
npm test             # node --test scripts/*.test.mjs
npm run build        # production build → dist/
npm run test:built   # node --test scripts/built/*.test.mjs (reads dist/; run after build)
npm run preview      # preview production build locally
```

## Architecture

```
src/
  pages/index.astro       # Landing page: <StarlightPage> (splash, empty sidebar) + <Landing>
  pages/ko/index.astro    # Korean landing page
  pages/zh-cn/index.astro # Simplified Chinese landing page
  pages/ja/index.astro    # Japanese landing page
  content/landing/        # Landing copy: en.json, ko.json, zh-cn.json, ja.json (strict schema in lib/landing-schema.ts)
  components/landing/     # Landing sections; hrefs, ids, commands and tags live here, not in the copy
  components/chrome/      # SiteFooter (landing footer), ProductSwitch (product tabs)
  components/starlight/   # Starlight overrides: SiteTitle (header tabs), Sidebar (tabs below 72rem), Hero and Footer (landing only), PageTitle (docs: Copy as Markdown)
  lib/landing.ts          # Locale routes, landing detection, copy loader
  lib/seo.ts              # Landing head entries (title, JSON-LD, og:locale, twitter) and the JSON-LD of product and docs pages
  lib/handoff-demo.ts     # Sample handoff shared by the home hero and the LTM page
  lib/doc-markdown.ts     # Turns a document into the plain Markdown served at <page>.md
  routeData.ts            # Per-page head: card image, font links, structured data, Markdown alternate
  pages/[...slug].md.ts   # Markdown copy of every document (Copy as Markdown, llms.txt)
  pages/404.astro         # One 404 for all locales; picks the language from the address
  data/docs-contract.json # Reviewed upstream versions/counts/hashes
  data/site-nav.mjs       # Product tabs and each tab's sidebar
  content/docs/           # Starlight docs pages (Markdown)
    guides/               # Product-neutral: Get Started + Help pages
    ltm/                  # memtomem (LTM): guides, concepts, reference (incl. configuration)
    stm/                  # memtomem-stm (STM): guides, concepts, reference (incl. configuration)
    use-cases/            # Scenario walkthroughs
  styles/tokens.css       # Pretendard + --mm-* brand layer over Starlight's --sl-* tokens
  styles/custom.css       # Starlight theme overrides (Markdown rules skip .not-content)
  styles/chrome.css       # Product tabs; hides the landing's empty sidebar from 50rem
  styles/landing.css      # Landing body (.landing), Starlight tokens only
  assets/                 # Logo SVGs
public/guides/, public/reference/, public/ko/…  # Hash-preserving redirects for moved doc URLs
```

**Key distinction**: the landing (`src/pages/index.astro`, `src/pages/ko/index.astro`, `src/pages/zh-cn/index.astro`, `src/pages/ja/index.astro`) is not a content-collection doc: it renders the landing components inside `<StarlightPage>`, so it shares the docs header, search, theme and language switch. Its body is `.landing.not-content`, outside Markdown typography. All other pages under `src/content/docs/` use the Starlight docs layout with sidebar, search, and table of contents.

Navigation is configured in `src/data/site-nav.mjs`: three documentation topics (Guides including Use Cases, LTM, STM), each with its own sidebar, passed to `starlight-sidebar-topics` in `astro.config.mjs`. ProductSwitch links to standalone LTM, STM and s1ops pages, then Guides. The LTM and STM tabs stay active in their respective docs. Slugs must match file paths under `src/content/docs/`, and every document belongs to exactly one tab (`npm run check:docs` enforces both).

## Brand

- Accent: `#534AB7`, Teal: `#1D9E75`, Coral: `#D85A30`
- One purple per theme: Starlight accent `#534AB7` (light) / `#8B83E0` (dark); use `--sl-color-accent`, not hex values
- Font: Pretendard Variable on every page (self-hosted via the npm `pretendard` package, bundled under `dist/_astro/`). `src/styles/tokens.css` declares the few Latin files every locale uses; `src/routeData.ts` links the full Korean subset on Korean pages only
- Tokens: Starlight's `--sl-*` plus the `--mm-*` layer in `src/styles/tokens.css`; the landing uses no colors of its own

## Language

The root locale is **English**; `/ko/` is its Korean mirror, `/zh-cn/` its Simplified Chinese mirror (Simplified only) and `/ja/` its Japanese mirror. Every English document must keep the same-path Korean, Chinese and Japanese documents in sync. Chinese and Japanese pages keep the English fragment ids through `<a id="english-slug"></a>` above each translated heading, and their links use `/zh-cn/` or `/ja/` plus the English fragment. Landing copy exists in all four languages (`src/content/landing/{en,ko,zh-cn,ja}.json`); `scripts/landing-copy.test.mjs` keeps their keys, inline markup and code identical.

## Documentation Contract

- Keep the site as an exhaustive mirror of supported upstream CLI and configuration options. Do not collapse the reference into a recommended-only subset.
- Use `src/data/docs-contract.json` as the reviewed snapshot for Core, STM, and OpenCode versions, tool counts, CLI groups, and environment-variable hashes.
- Update English, Korean, Chinese and Japanese together. `npm run check:docs` enforces the mirrors and critical contract details; `npm run build` also validates generated internal routes and fragments.
- On a Core or STM version bump, add the superseded version to the explicit `STALE_VERSIONS` list in `scripts/upstream-contract.mjs` (both checkers use it); do not replace it with a site-wide lower-semver rule that would reject historical notes or independently versioned integrations. Entries match on a version boundary, so a prefix such as `0.1.2` does not flag historical `v0.1.23` notes. Leave a superseded version out when the docs still date features or record runs to it ("(0.7.13)", "From before 0.7.13"), or when it is a current version of another package; `stalePins()` still rejects its install pins and tagged links. Record each exclusion in the comment above the list.
- Prefer first-success flows in beginner pages (`mm init → mm status → mm add → mm search`; `mms init --demo --client auto → mms doctor`) while retaining the full option surface in reference pages.
- `.mcp.json` is local tooling state and must remain untracked unless the user explicitly changes that policy.
