# Onboarding publication checklist

The website and Core assets are separate deliveries. No deployment is implied
by a successful local build.

1. Review and publish the Core notebook and retry-policy example files and
   `install.sh` in the release tag `v<core.version>` from `src/data/docs-contract.json` first.
2. Run `node scripts/check-onboarding-assets.mjs`. It fetches the listed raw
   GitHub assets from that release tag and compares SHA-256 against
   `src/data/onboarding-assets.json`,
   and checks that every Core file the site links is either pinned in that
   manifest or listed in `UNPINNED_CORE_PATHS`. Every Core file and directory
   link must use the same release tag as the gate, written either as
   `v<core.version>` or as `refs/tags/v<core.version>`; a branch such as
   `refs/heads/v<core.version>` is rejected. A link on the wrong ref is reported
   with every source page that holds it. Missing files, drift, and
   network errors stop deployment; they do not prove an asset itself is broken.
   On a Core version bump, review and test the tagged source, then update the
   contract version, Core links in every language, and any changed hashes in the
   same pull request. `install.sh` changes with every release, because it pins
   the Core version: move its hash and `guides.installerCommand`, and run the
   command once with a temporary home directory.

   Unpinned prose (`UNPINNED_CORE_PATHS`, currently the upstream
   configuration guide) is linked at the release tag too, but is not
   hash-checked. The site documents a release, and a tag URL cannot break when
   upstream moves or rewrites the file on `main`. On a version bump, confirm
   that the guide still exists at the new tag before updating the link. The
   gate checks the link's ref statically and never fetches Core `main`.

   A 404 fails immediately. Other fetch failures are retried against the same
   tag and logged with the path, ref, and HTTP status or network cause. Each
   failed response's body is cancelled on a best-effort basis; the gate does
   not wait for that cleanup before retrying or reporting.
   A hash mismatch instead reports the expected and actual SHA-256. Investigate
   publication or network failures before retrying; never edit the manifest to
   match an error response.
   For a just-published tag, a 404 may require a later workflow rerun after
   confirming the tag and file are available. Immediate failure favors fast
   feedback for missing assets over waiting for publication propagation.
3. Run `npm run check:types`, `npm test`, `npm run build` and `npm run test:built`. For unpublished local review, use
   `node scripts/check-onboarding-assets.mjs --core-root /path/to/core`.
   Local mode validates the contract version and link refs too, then compares
   local file bytes. It is not publication proof and is not used by deployment CI.
4. Review EN/KO landing cards, both use-case routes, locale switching, search,
   notebook downloads, and mobile layout in a connected browser.
5. Every pull request targeting `main` checks published assets, including PRs
   with no asset-related changes. The main-branch workflow repeats the same
   check before uploading its deployment artifact. Deployment remains limited
   to non-PR runs on `main`.

Marketing scripts are canonical in Core's `examples/onboarding/DEMO-SCRIPTS.md`.
The scenarios are synthetic. Actual Claude/Codex sessions, paid API execution,
production recovery, and productivity measurements require separate evidence.
