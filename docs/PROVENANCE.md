# Cavies Studio website: asset provenance

Every generated or third-party asset that ships has a row here. If it is not in this file, it does not ship.
<!-- Rules adapted from the studio art pipeline. Keep them in the file. -->

## Where the record really lives
This site shows art, audio and video made in other repositories. Their provenance records are the source of truth, not this file.
- `studio/docs/portfolio-sources.md` records, per portfolio case and per Oddly Orderly asset, which repository and commit the media came from and how it was prepared.
- For Oddly Orderly, that file says the painted scenes and the music are AI-generated "with a provenance record for every asset in the game's repository" (`meowttt7/oddly-orderly`, revision `a2a7d4aa` for the store set of October 2026; since 27 November 2026 the accepted set of that day, from revision `7d972636`: eighteen screenshots, the trailer, the logo, capsules and icon with the two sea otters). It also says Oddly Orderly and Butterpaw include AI-assisted or generated artwork with source provenance, and that no hand-painted or hand-lettered authorship claim is made.
- The repo holds no sidecars (seed, model, prompt) for these files. Those are in the game repositories.

## Rules
- **Raw output stays out of the repo.** Generated images, audio and video live outside it, in the batch output folder. Only finished, edited assets go in the repo, each with a row below.
- **Sidecars.** Every generation records its models (name, version, hash, licence), seed, sampler, size, prompt and date. The row below points to that record.
- **Licences.** Use only models and tools whose licence allows commercial use. Check before the first render, not at release. Record the licence name in the row.
- **Prompts.** No artist names, real people, brands, other products' characters or show references.
- **Text.** Models cannot spell. Draw titles and words in code over the art.
- **Copyright.** Raw generated output is probably not protected, so anyone could reuse it. What makes an asset ours is the editing, compositing, lettering and the product around it. Record the edits.
- **Before shipping.** Check each image for stray text, extra limbs and likeness to an existing character or logo.
- **Decided by.** The owner or a named reviewer picks every shipped asset from a contact sheet. "Interim pick" is not a final state.
- **Disclosure.** Stores and platforms may require an AI disclosure. Keep this file complete so the answer is easy.

## Shipped generated assets
<!-- One row per file in the repo. Audio and video go in this table too. -->

| Asset path | Tool and model (licence) | Batch or prompt reference | Seed | Date | Edits | Decided by |
|---|---|---|---|---|---|---|
| No rows recorded yet; see `studio/docs/portfolio-sources.md` and the provenance records in `meowttt7/oddly-orderly` | | | | | | |
| `studio/public/one-press/` (the `/one-press` page: `wide-1.mp4` to `wide-3.mp4`, `square-1.mp4` to `square-3.mp4`, and the stills `{wide,square}-{start,hold-1,hold-2,end}.webp`) | No new render and no model: cut from the accepted film `one-press-story-fur-r8.mp4` (how it was made and its own records: `showcase/film/README.md`) with `showcase/film/clips.py` (`--clip page`, then `--pieces`) and ffmpeg (H.264, AAC) | `studio/docs/one-press.md` | None | 8 Dec 2026 | Cut at film frames 728 and 1236; the square shape is the clips' square windows shot by shot, no captions, the end card set again for the square; the sound is the film's mix | Meow accepted the film and the clips' square pattern on 8 Dec 2026; the page is round 1, put to him, not yet accepted |
| `showcase/film/public/photo-old.jpg`, `showcase/film/public/photo-new.jpg` (the two photos in the "One press" film's photo frame; the film is not part of the site build) | Blender 5.2.3 (GPL; its output is ours), Cycles, 128 samples, 768x960. Built in code: no model, no generated or downloaded picture | `showcase/film/blender/photo_stills.py` at commit 1f4f174, from the accepted family and puppy in `family_lib.py` | fixed in code: family seeds 21, 22, 23 (owner, partner, child), puppy 31, park trees 9 | 3 Dec 2026 | rendered to PNG, saved as JPEG (ffmpeg -q:v 2); the print's white border is drawn in `src/tex3.js` | the render worker made them to the treatment; Meow has not seen them yet |

Files under `studio/public/games/oddly-orderly/` (screenshots, trailer, capsule, icon, wordmark) the Butterpaw artwork (its brand capsule and memory illustrations; the prototype frame is a capture), the All Brain No Luck island art (`all-brain-no-luck-*.webp`) and the Lantern Burst art (`playables-lantern-burst-*.webp`), all under `studio/public/work/`, are the ones that include generated art or music. `studio/docs/portfolio-sources.md` says which frames carry it. Rows for them should be added from the game repositories' records, not guessed.

The Amoeba captures (`studio/public/work/amoeba-*.webp`, 11 November 2026) show the product's mascot, which its brand guide describes as an AI-assisted reconstruction from the designer's raster master; its cut-out and face rig were made with open-weight tools. The record is `docs/PROVENANCE.md` in `meowttt7/amoeba`. Of the other captures added that day, Emberline's and Tyche's repositories record no generated imagery on the pages shown, and Tender's site ships none. `meowttt7/grandpaw` (vPawHook) has no provenance file and its docs mention no generated art, so whether its pixel art includes any is not recorded; check before adding a row.

## Sourced third-party assets
<!-- Fonts, sound libraries, icons, code snippets, photos. Include anything that needs a notice in the product. -->

| Name | Licence | URL | Where used |
|---|---|---|---|
| `@fontsource-variable/manrope` 5.3.0 | OFL-1.1 (from the package's `package.json`) | https://www.npmjs.com/package/@fontsource-variable/manrope | Loaded in `studio/app/layout.tsx`; installed from npm (`studio/package.json`) |
| `@fontsource/dm-serif-display` 5.3.0 | OFL-1.1 (from the package's `package.json`) | https://www.npmjs.com/package/@fontsource/dm-serif-display | Loaded in `studio/app/layout.tsx` (400 italic); installed from npm (`studio/package.json`) |
| "Stylin'" by JMHBM (music; mp3 kept outside the repo, SHA-256 f4676506715fc17ad63cbbe5fe6de41ae073d987845970bc8d07e9346b73b465; the page says not AI-generated, instrumental) | CC BY 4.0, read 2 December 2026: https://creativecommons.org/licenses/by/4.0/ | https://freemusicarchive.org/music/beat-mekanik/single/stylin/ | The music bed of the "One press" film (`showcase/film/`, not part of the site build; since 8 December 2026 also in the pieces of the noindex page `/one-press`, `studio/public/one-press/`, which shows this credit line), picked by Meow on 2 December 2026 ("i like stylin'. let's lock it in"). Edited: started 9 s in, trimmed to the film, faded, mixed under effects. Wherever the film is posted, carry this line: "Stylin'" by JMHBM, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), edited. Source: Free Music Archive. Not checked: whether a Content ID claim can arrive. |

Portfolio captures of other products are recorded case by case in `studio/docs/portfolio-sources.md`.

## Notices
None recorded. Check each licence before adding an asset that requires attribution, and say here where the notice appears.
