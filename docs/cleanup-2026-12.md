# Repository clean-up, 8 December 2026 (row 39, the site)

Brief: studio-os `docs/pipeline/BRIEF-31-40-cleanup.md`, "For every repo" and "Row 39". The tag `pre-cleanup-2026-12` (commit 8f4ebdf, main) keeps every removed file one command away: `git show pre-cleanup-2026-12:studio/vercel.json`.

Rules: 1 nothing references it; 2 it only served something already gone; 3 an unloaded picture, recording or data (K10); 4 run-once code that has run.

## What the plan listed, and what was found

The plan names "what is left of the retired redirect Worker after row 14" and "Vercel files". Its count for this row is not stated, so there is nothing to put a difference beside; the list is by file.

- The redirect Worker has nothing left. Row 14 (7 December, `docs/HANDOFF.md`, "Site gate tiers, the content path, the redirect Worker's files removed") deleted `studio/redirect/`, the `deploy:cf:redirect` script, the smoke test that imported it and its entries in `tsconfig.json`, `gate.toml` and the docs. Searched on `origin/main` for `redirect/`, `redirect worker`, `cavies-redirect`, `deploy:cf:redirect`: the only hits are the handoff entries that record the removal and one past-tense sentence in `studio/docs/cloudflare-workers.md`. No file to remove.
- The branch `claude/cavies-xyz-redirect-back` (worktree `cavies-homepage-wt-cf`): its tip 956c2ea is the merge base with `origin/main`, so it is already in main and carries no change to keep. Nothing in the list depends on it.
- Not in this row, Meow's, untouched: the nine public demo sites (`studio/public/playable-ads/`, `studio/scripts/drop-playable-demos.mjs`, `studio/app/playable-ads/`) and the film (`showcase/`, now on main since PR #57).

## The list

Bytes and lines are from `git ls-tree -l` and `wc` at `pre-cleanup-2026-12`. "Search" is the file's name, its stem and its path, searched with `git grep -n` over the whole tree (source, `gate.toml`, `lefthook.yml`, `studio/package.json` scripts, every document), and for `vercel` in any case.

| Path | Bytes | Lines | Last commit | Search | Mark |
|---|---|---|---|---|---|
| `studio/vercel.json` | 772 | 37 | f82d1e1 | Read by nothing: no import, no script, no `gate.toml` or `ship-content` entry. Named only in `studio/public/_headers` (a comment) and in dated cutover prose in `studio/docs/cloudflare-workers.md`. It configured the retired Vercel project: its three headers are in `public/_headers` and both redirects (`/games` 302, `/work/seispace` 301) are in `public/_redirects`. Not under `public/`, so never served. | **2, removed** |
| `studio/.vercelignore` | 63 | 6 | f82d1e1 | Read by nothing; only Vercel's build reads it. | **2, removed** |
| `.gitignore` and `studio/.gitignore`, the lines `.vercel/` and `.vercel` | n/a | 3 lines | n/a | Guard against a stray `.vercel/` folder from a local CLI login. No weight, no reader. | keep: it costs nothing and an old checkout may still hold the folder |
| `studio/public/_redirects` | n/a | 17 | n/a | Served by the live Worker (Cloudflare static assets). | keep: shipped, it is the live redirect list |
| `studio/public/_headers` | n/a | n/a | n/a | Served. Its comment names `vercel.json`; the tag resolves the pointer. | keep: shipped, and a comment-only edit would change a served file |
| `studio/tests/enquiry-rate-limit.test.mjs` ("Vercel-era values", `x-vercel-forwarded-for`) | n/a | n/a | n/a | A test of the enquiry's rate limit, which stays (`docs/purge-2026-12.md`). | keep: the test purge's decision |
| `studio/package-lock.json` | n/a | n/a | n/a | No `vercel` entry (0 matches). `studio/package.json` has no Vercel dependency or script. | nothing to remove |

Stale prose, left and named, not removed (prose is not a file, and these are product records):
- `studio/docs/cloudflare-workers.md` lines 55 and 93 describe the retired Vercel project as still building `main` and cite `vercel.json` as its fallback. Dated cutover narrative; the Vercel project is retired.
- `studio/docs/enquiry-delivery.md` describes the Vercel-era set-up under a banner that says it moved on 14 November.
- `docs/legal/privacy-policy-2026-11-10.md` is version 1 of the privacy policy, kept on purpose.

One line changed, in the same pull request: the root `README.md` said the site is deployed by the Vercel project; it now says the Cloudflare Worker `cavies-studio`.

## Counts, before and after

Command (run from any checkout of the repo; `REV` is the commit, `REPO` its path):

```sh
git -C "$REPO" ls-tree -r -l "$REV" | awk '{n++; if ($4!="-") b+=$4} END{print n, b}'   # tracked files, tracked bytes
d=$(mktemp -d); git clone -q --no-local --no-checkout "$REPO" "$d/c"; git -C "$d/c" checkout -q "$REV"
du -sb --exclude=.git "$d/c"; du -sb "$d/c"; rm -rf "$d"                                  # fresh checkout, without and with .git
```

| | Before (`pre-cleanup-2026-12`) | After (this branch, before this document) | Change |
|---|---|---|---|
| Tracked files | 356 | 354 | -2 |
| Tracked bytes | 43,999,029 | 43,998,224 | -805 |
| Fresh checkout, working tree | 44,038,939 | 44,038,091 | -848 |
| Fresh checkout, with `.git` | 130,915,847 | 130,954,598 | +38,751 (the history is kept, so `.git` does not shrink; it grew by the branch's own commit) |

This document adds one file and its own bytes to the "after" tree. The row removes two small files because that is all the plan's targets still were: the weight of this repo is `studio/public/work` (123 files), the Oddly Orderly downloads and screenshots, and the film, none of which are in this row.

## Not verified

- That the Vercel project `cavies/cavies-studio` no longer builds `main`: taken from the studio's record (the project was deleted on 15 November 2026), not asked of Vercel today. If it did still build, the removal would make its fallback build differ; nothing serves cavies.studio from it either way.
- Nothing is deployed. No removed file was served, so there is no deploy to make.
