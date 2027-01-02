# memtomem.com

Public documentation site (English, Korean, Simplified Chinese, Japanese) for [memtomem](https://github.com/memtomem/memtomem) (LTM) and [memtomem-stm](https://github.com/memtomem/memtomem-stm) (STM), built with Astro and Starlight.

## Local development

Node.js 22.23.4 or newer is required; `.nvmrc` names the major version CI uses.

```bash
npm install
npm run dev
npm run check:docs
npm run check:types
npm test
npm run build
npm run test:built
```

`npm run build` validates the documentation contract, builds Astro, creates the Pagefind index, and checks every generated internal route and fragment. `npm run test:built` then runs the tests that read `dist/`.

The landing pages (`/`, `/ko/`, `/zh-cn/`, `/ja/`) take their copy from `src/content/landing/{en,ko,zh-cn,ja}.json` and their markup from `src/components/landing/`. Edit the JSON files together; `scripts/landing-copy.test.mjs` keeps their keys, inline markup and code identical.

## Upstream synchronization contract

- `src/data/docs-contract.json` is the reviewed version/count snapshot used by landing pages and CI checks.
- `src/data/upstream-snapshot.json` pins schema defaults, complete CLI long-option catalogs, and tool membership to exact public source commits. Checks compare names and values, not counts alone.
- `src/content/docs/ltm/configuration.md` and `src/content/docs/stm/configuration.md` intentionally mirror the complete supported Core and STM option surfaces. Do not replace the tables with a curated subset.
- Every English document under `src/content/docs/` has the same-path Korean mirror under `src/content/docs/ko/`, Simplified Chinese mirror under `src/content/docs/zh-cn/` and Japanese mirror under `src/content/docs/ja/`. Chinese and Japanese pages keep every English fragment id: a translated heading has `<a id="english-slug"></a>` on its own line above it.
- Update every language in one change, then update manifest counts/hashes only after reviewing the upstream schema or CLI.
- Keep local connector files such as `.mcp.json` untracked and out of site commits.

### Version-bump checklist

1. Verify the Core and STM versions and supported surfaces against reviewed upstream checkouts.
2. Update `src/data/docs-contract.json`, then synchronize every affected English, Korean, Chinese and Japanese page.
3. Add the superseded Core and STM versions to the `STALE_VERSIONS` list in `scripts/upstream-contract.mjs` (both checkers use it). Leave one out when the docs date features or record runs to it, or when another package currently uses the same number; `stalePins()` still rejects its pins, and the comment above the list says why. Keep this list explicit: a site-wide lower-semver rule would reject valid historical notes and independently versioned integrations.
4. Run `npm run check:types`, `npm test`, `npm run build` and `npm run test:built` to check types, mutation regressions, the contract, generated site, search index, routes, and fragments.
5. Update every Core file and directory link to `v<core.version>`, including the unpinned configuration-guide link after confirming the guide still exists at that tag (see `ONBOARDING-RELEASE.md`). Then run `node scripts/check-onboarding-assets.mjs` to verify the link refs and the published assets from that tag. The installer command in `guides.installerCommand`, on the pages and in the `install.sh` hash moves with each Core release. Review the tagged source before updating any asset hashes, and include links and hashes in the version-bump PR.

### Reproducing source evidence

Stage each exact commit recorded in `sourceSnapshots` with `git archive`, then
run `uv sync --group dev --frozen` inside each archive. Do not extract from a
dirty checkout or load personal configuration. Invoke each archive's Python:

```bash
/path/to/core/.venv/bin/python scripts/extract-upstream.py core /path/to/core CORE_COMMIT
/path/to/stm/.venv/bin/python scripts/extract-upstream.py stm /path/to/stm STM_COMMIT
python3 scripts/smoke-docs.py /path/to/core/.venv/bin /path/to/stm/.venv/bin
```

The extractor prints reviewable JSON in an isolated home and verifies the
imported package path. Review its output before replacing the matching
snapshot object; the supplied commit must be the archive's verified revision.
The smoke test uses a temporary home, no remote models, and the bundled STM
demo. It verifies keyword storage/search, force-indexing, MCP proxying and
durable metrics; it does not validate embedding downloads or remote services.

Every PR targeting `main` runs tests, the type check, the build, and the published onboarding
asset gate, regardless of which files changed. The gate uses the documented
Core release tag; moving Core's `main` does not change its fetch target.
The deployment job permits only non-PR events on
`main`; a manual run on another branch cannot deploy.

Pushes to `main` deploy through the GitHub Pages workflow in `.github/workflows/deploy.yml`.

## Developers documentation

The English, Korean, Chinese and Japanese pages under `src/content/docs/{,ko/,zh-cn/,ja/}developers` share Starlight navigation and the reference generator. Update the corresponding entry in `src/data/sdk-versions.json`, sidebar version, installation snippets, product page and hub together. The Python integration version is independent of the CLI/plugin snapshot.

Use separate clean Python 3.12 environments for the two products. In each environment, install the packages from that product’s Quickstart and run its command from the repository root.

```sh
python scripts/sdk-docs.py s1ops --write --docker
# In the memtomem environment
python scripts/sdk-docs.py memtomem --write
```

Commit the generated API page for each language. Omit `--write` to check for drift. CI regenerates the signatures in memory and runs the tutorial code in temporary directories. The Docker check reads the same synthetic store over an authenticated loopback port. Both matrix jobs must pass before the site can deploy. Keep model credentials and real records out of examples.
