# Cavies Studio website: notes for Claude

The studio rules are loaded globally from `~/.claude/CLAUDE.md` (source: `studio-os/STUDIO.md`). This file holds only what is specific to this repo. If the two disagree, say so in your report.

## What this is
The cavies.studio website: the studio's portfolio, services, enquiry form and the public pages for its games (Oddly Orderly: game page, press kit, privacy policy, support). Type: web, Next.js App Router. Platform: Cloudflare Workers Free plan (Worker `cavies-studio`, static export plus the enquiry Worker; moved off Vercel in November 2026, see `studio/docs/cloudflare-workers.md`). Domain: `https://cavies.studio`. The app lives in `studio/`; the repo root holds only this file, the README and `docs/`.

## Source-of-truth docs
Read before working. If your work deviates from them, say so in your report.
- `studio/README.md`: layout, content ownership, deployment, validation. Start here. The root `README.md` is a short pointer to it.
- `studio/AGENTS.md`: the Next.js agent rules, imported below. `studio/CLAUDE.md` already imports it.
- `studio/docs/`: `portfolio-sources.md` (where every portfolio capture and game asset came from), `enquiry-delivery.md`, `seo.md`, `portfolio-motion.md` (the lobby, the reel, the cards and the site's motion rules), `in-action.md`, `cloudflare-workers.md`.
- `docs/HANDOFF.md`: dated log of what shipped and what is open. Newest first.
- `docs/PROVENANCE.md`: generated and third-party assets. The record of sources is `studio/docs/portfolio-sources.md`.
- `docs/PLAN.md` is the site revamp's plan (Dec 2026: the lobby and three departments). For everything else `studio/README.md` plays that part.

@studio/AGENTS.md

## Repo rules
Copied word for word from `studio/README.md` (the full text stays there). Do not shorten or soften them. File paths inside them are relative to `studio/`.

Project and advisory work are attributed separately. No funding totals, impact metrics, or endorsements are implied. Pre-launch captures and sample states are identified on project pages.

- Portfolio screenshots are shown whole and flat, at their original aspect ratio: no cover cropping, overlapping panels, fixed-height clipping, or tilt or zoom that hides UI. This holds for the picture in focus in the work reel (the lobby and `/work`), on case study pages, and for the large pictures on `/apps`. It is set aside in two places only, each on the owner's word: in the work reel, pictures tilt and overlap while they pass, and the one in focus settles flat and whole (10 December 2026); in the work grid of the department pages, every picture sits in one 16:10 frame and a taller one is cut from its foot, and on a phone, in one column, each is whole again (11 December 2026). Case studies link every picture at full size.

The site runs on the Cloudflare Workers Free plan: a static export served as Worker static assets, with the enquiry endpoint as Worker code at `/api/enquiry`. `docs/cloudflare-workers.md` has the layout, the build and deploy commands, the Worker secrets, and the cutover and rollback notes. The Worker is `cavies-studio` in the Cloudflare account "Dev@cavies.xyz"; `wrangler.production.jsonc` is its configuration (`wrangler.jsonc` is the separate test Worker `cavies-studio-test`). Deploy from `studio/` with `npm run deploy:cf` (workers.dev test) or `npm run deploy:cf:production` (zone route), after the verify gate; both build first. The direct enquiry form is off in the build until `ENQUIRY_FORM_ENABLED=true`, which production refuses without `ENQUIRY_DELIVERY_VERIFIED=yes`. GitHub Actions is disabled for this repository, and no Actions workflows are maintained. The Vercel project `cavies/cavies-studio` is retired (the Vercel team is on the Hobby plan, which is non-commercial only).

The production domain and canonical URL are `https://cavies.studio` (moved from `cavies.xyz` on 22 October 2026). The `www.cavies.studio` hostname and the former `cavies.xyz` and `www.cavies.xyz` hostnames redirect permanently to the canonical domain, preserving paths and queries, through Cloudflare Redirect Rules in each zone (the small Worker that did this was deleted from Cloudflare on 16 November 2026, and its folder is gone from the repo). Game subdomains of cavies.xyz are separate deployments and are unaffected. Test builds on a workers.dev address are built with `SITE_NOINDEX=1` and marked noindex. DNS is managed in Cloudflare. Preserve existing mail and unrelated DNS records when changing web traffic routing.

The site works without delivery credentials: it shows an email-draft composer, and the sending endpoint fails closed. Direct email and Telegram remain available without JavaScript. Enquiry text is sent to the studio mailbox through Cloudflare Email Sending and is not stored in a site database or application logs. The private rate-limit ledger (a Durable Object) stores HMAC identifiers and timestamps only. The site counts visits with Cloudflare Web Analytics, which Cloudflare adds at the edge (no code in this repo adds it, and the privacy page describes it). It was turned on right after the privacy page of 11 Dec 2026 (version 4) went live. Cloudflare uses no cookies or browser storage for the count. It is never loaded on the test Worker or a local build, and a Cloudflare configuration rule keeps it off `/playable-ads/demos/*` and the game's own privacy page. Keep the setting `lite` true (no script for visitors in the EEA, the UK and Switzerland): the privacy page says so. No other analytics, tag or tracker is added.

Email delivery setup, operating limits, validation, and rollback are documented in `docs/enquiry-delivery.md` and `docs/cloudflare-workers.md`. Never expose credentials through public environment variables or commit them. Verify actual inbox arrival before enabling production delivery; a send acknowledgement confirms acceptance, not inbox placement.

## Commands
Run from `studio/`. There is no pnpm workspace and no GitHub Actions; the checks run locally, through the studio pre-push gate.
- `npm ci`: install dependencies. Once per clone, `lefthook install` at the repo root installs the pre-push gate.
- `npm run dev`: run the site locally (Node.js 22.18 or later).
- Verify gate: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:enquiry`, `npm run test:scope`, `npm run test:workerd`, `npm run test:in-action`, `npm run test:workflow` (the commands `studio/README.md` lists under Validation). `git push` runs them through the studio pre-push gate (`gate.toml`; studio-os `ops/machine/GATE.md`): only those the push can affect, `same` for those that passed on these files, and the workerd test on a free block of ports. To check work before a push, run `python ~/.cavies/gate.py run` after committing, never the npm scripts by hand: the gate remembers each pass, so the push that follows reads `same`. `gate.toml` has a `setup` step that runs `npm ci` in `studio/` only when `node_modules` is missing or older than the lockfile, so a fresh worktree needs no hand-made install. `python ~/.cavies/gate.py plan` shows what a push would run; `CAVIES_GATE=full git push` runs every check. For routes and metadata, build with `npm run build:cf`, run `npx wrangler dev --port 3100` and `npm run test:smoke`.
- Content-only change (words, a case study, a picture): `npm run ship:content` from `studio/` (what counts as content is in `studio/README.md`, "Content-only changes"). It refuses anything else, type-checks, deploys the test Worker, crawls it and stops before the push to main. It does not skip the pull request until the studio rules say so. `npm run deploy:cf` crawls the test Worker after every test deploy. The test Worker is not kept: delete it when your change is live or dropped (`npx wrangler delete -c wrangler.jsonc --force` from `studio/`; `studio/docs/cloudflare-workers.md` has the rule), and the next test deploy makes it again.
- Deploys: `npm run deploy:cf:production` from `studio/` (wrangler, signed in as the Cloudflare account "Dev@cavies.xyz"). Merging to `main` no longer deploys. The production script first asks `python ~/.cavies/gate.py deploy-ok` and stops on a "no": make the gate green (`gate.py run --full`), never call wrangler by hand. Follow the studio shipping rules: verify gate and a smoke check first, batch deploys, smoke-check `https://cavies.studio` after, log it in `docs/HANDOFF.md`.

## How to finish a task
1. Commit, then push: the pre-push gate runs what the push needs. Fix what it finds (`python ~/.cavies/gate.py run` runs the same without pushing).
2. Add an entry at the top of `docs/HANDOFF.md`: what shipped, decisions, open items, how to verify, links.
3. Work on a branch and open a PR with `gh`. Merge under the studio shipping rules and the repo rules above.
