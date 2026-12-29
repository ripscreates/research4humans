# AGENTS.md — Research4Humans site

Ground rules for any AI agent (Muse, ChatGPT, or other) or human collaborator
working on research4humans.com. Read this before editing. If something here
conflicts with a newer instruction from Ripley, Ripley's instruction wins —
and update this file in the same change set.

Owner: Ripley Jene Young (rips). Contact: ripley@research4humans.com.
Last reviewed: 2026-12-29 (Sound-Lab family UX/UI unified via /shared/sound-family.css and /shared/sound-family-ui.js across /sound-lab/, /speechbench/lab/, /signal-show/, and /sound-lab/playground/; Motion-Trace Lab removed from Sound-Lab nav/footers and kept in /agenda/#demos).

- Program header: Research opens /agenda/, Demos opens /agenda/#demos,
  Field notes opens /notes/, Contact opens /work-with-us/. Keep the shared
  header and r4-nav.css aligned with the standalone Cognition Lab source. Same Words embeds
  that CSS inline to preserve its offline, no-network policy.
- Field notes (2026-12-16): update /notes/ and /notes/feed.xml together.
  Keep existing anchors and feed GUIDs stable. RSS dates refer to site
  entries. Load third-party players only after explicit visitor action.
- SpeechBench overview and WER calculator live at `/speechbench/` (public aggregate pilot summaries and synthetic word calculator only; no Common Voice dataset audio or individual clip transcripts). The interactive Ganong VOT (open-source CC0/MIT Batch 03 Klatt synthesis), Beyond-WER Communicative-Impact explorer, and Voice-AI Generator Survival Scorecard live at `/speechbench/lab/`.
- Lab departments originally published 2026-12-21 (`/sound-lab/`, `/speechbench/lab/`, `/signal-show/`, `/motion-trace-lab/`): as of 2026-12-29, the Sound-Lab family (`/sound-lab/`, `/speechbench/lab/`, `/signal-show/`) shares `/shared/sound-family.css` and `/shared/sound-family-ui.js` (warm studio parchment, bold stick-figure `.lab-bar`, unified 4-link `.lab-subnav`, synced Light/Dark mode under `r4h_soundlab_scheme_v1`, and `#explain-toggle` bridged to `/shared/r4h-mode.js`) matching `/sound-lab/playground/`, with subtle per-lab accents (teal/coral for Sound-Lab & Playground, cobalt/amber for SpeechBench Lab, berry-rose/amber for Signal Show). `/motion-trace-lab/` remains isolated on `/shared/r4h-theme.css` and is linked from `/agenda/#demos` rather than the Sound-Lab nav bar or footers.
- Sound Lab Playground published 2026-12-29 at `/sound-lab/playground/` (sourced from private repo `ripscreates/sound-lab-playground`, `public/`): bold stick-figure hub in the BCI Lab / Cognition Lab style featuring the Vocal Affect Dial (`affect-dial.html`, 2D valence-arousal map with cleared Apache-2.0 Kokoro-82M clips, sample traces, truthful acoustic-only reduced mode, on-demand browser Web Worker Wav2Vec2 ONNX inference, and browser-local V2 file support up to 5 min / 300 MB) plus three 1-minute demos (`same-words.html`, `silence-or-signal.html`, `cues-vs-labels.html`). Links seamlessly with `/sound-lab/`, `/speechbench/lab/`, and `/signal-show/` via the shared `.lab-subnav`.
- Mailing list (2026-12-23): Research4Humans uses a separate SendFox account (`ripley@research4humans.com`, never mixed with Abundance from A to Z) with Double Opt-In ON and two separate interest tags on list `research4humans`: `r4h-updates` (`https://sendfox.com/form/1w56zr/1jnere`) and `r4h-study-interest` (`https://sendfox.com/form/1w56zr/m2ozel`). All site pages render native deep-burgundy `.r4-signup` blocks (styled in `/r4-nav.css`, inlined in Same Words, synced from `ripscreates/cog-experiments` for Cognition Lab) linking side by side to the two hosted SendFox forms with zero third-party embed scripts, zero popups, and zero trackers.
- BCI Lab lives on-domain at `/bci-lab/` (published from `dist/bci-lab/`, sourced from `ripscreates/bcilab-decoder-playground`). The main hub offers four 1-minute Cognition-Lab-style stick-figure demos (`brain-or-blink.html`, `one-switch.html`, `match-the-rhythm.html`, `one-cue-or-two.html`), with the original multi-slider engineering simulator tucked at `/bci-lab/workbench/` as a footer Easter egg. Its signals are synthetic and browser-only (`connect-src 'none'`). A working demo does not imply a running study.

## What this site is

Research4Humans is Ripley's human–AI interaction research program, intended to
outlive her PhD and grow into a research lab: inviting future researchers and
studies, and eventually serving as an outsourced research + dataset vendor /
resource. It is its own separate thing from Abundance from A to Z and
AI for Real Life — do not cross-promote those brands here beyond, at most, a
quiet line in Ripley's bio.

Audiences, in current priority order:

1. Fellow researchers / collaborators and HCI/AI labs
2. Speaking / consulting inquiries
3. Education (public learning)
4. Future research participants (hub infrastructure first; recruiting later)

Labs ecosystem (Ripley, 2026-12-10): Cognition Lab is live (built with a
Manus "Cue" agent team; began as demos for her Cognitive & Affective Bases
of Behavior class, meant to lead into future studies); a Sound & Speech Lab
is in development with Cue (informs Cue Lens + dissertation); a future BCI
Lab is in dry-lab / AI-eval preparation. Design consistency across labs is a
known open problem — see roadmap P2.

Discoverability is intentionally NOT being pushed yet. Search/SEO absence is
sequencing, not a defect. Do not add SEO campaigns, analytics expansion, or
publicity pushes without Ripley's explicit go.

## Canonical sources — edit in the right repo

| Surface | Canonical source | Notes |
| --- | --- | --- |
| Main site (home, case studies, Same Words) | This repo, `dist/` | Published with Cloudflare Pages from `dist/`. There is no build step and no `wrangler.toml` in this repo; `dist/` IS the deployable output. |
| Cognition Lab (`/cognitive-experiments/`) | Private repo `ripscreates/cog-experiments`, `site/` | NEVER hand-edit `dist/cognitive-experiments/`. Make all changes in the canonical lab. Check that the sync step ran after a source merge. The workflow can report success while skipping publication if its credential is unavailable. For a deployment PR, export only the committed `site/` tree and verify the generated copy matches it exactly. |
| BCI Lab (`/bci-lab/`) | `ripscreates/bcilab-decoder-playground` | Hosted on-domain in `dist/bci-lab/` (main 4-demo stick-figure hub + `workbench/` engineering Easter egg) with the burgundy `r4-header` program bar, SendFox `.r4-signup` band, official favicons, and strict `connect-src 'none'` CSP. Make core lab changes in `ripscreates/bcilab-decoder-playground` and sync into `dist/bci-lab/` (avoiding cross-account `*.workers.dev` links). |
| Sound Lab Playground (`/sound-lab/playground/`) | Private repo `ripscreates/sound-lab-playground`, `public/` | Hosted on-domain in `dist/sound-lab/playground/` (Vocal Affect Dial + 3 stick-figure demos, cleared Apache-2.0 Kokoro-82M clips, browser-local Web Worker ONNX/DSP). Make core playground changes in `ripscreates/sound-lab-playground` and sync into `dist/sound-lab/playground/`. |
| Cue Lens participant / reviewer portals, experiment code, stimuli, research records | Separate private repos | Not in this repo, by design. Do not copy portal code, RAVDESS stimuli, participant data, or research records into this public repo. |
| Ripley's portfolio | `ripscreates.github.io/research` | Linked from About. Person-level credibility currently lives there; the plan is to bring the essentials on-domain (see roadmap). |

Cloudflare: this site lives on a different Cloudflare account than
abundanceatoz.com. Day-to-day updates go through GitHub; Cloudflare Pages
deploys from the repo. Dashboard-level changes (DNS, Pages settings,
analytics, portal subdomains) are Ripley's tap — flag them, don't assume
access. Verify auto-deploy actually landed after a merge by checking the live
page, not just the push.

## Public-repo safety

This repo is PUBLIC. Never commit: secrets, tokens, passphrases, API keys,
participant data, IRB documents, unpublished stimuli, private email addresses
of collaborators/participants, or anything from the private repos. If a change
seems to need any of those, stop and ask Ripley.

## Study status facts — accuracy rules

Status copy must be exact and dated. When in doubt, ask Ripley; never infer
that a study is running, recruiting, approved, or published.

- **Cue Lens Stage 1** — pilot study of recognition of acted emotional
  expressions (RAVDESS speech performances; audio-only / silent-video /
  audiovisual; 25/50/75/100% durations). As of December 2026 it is **in IRB review and not
  currently recruiting** (confirmed by Ripley 2026-12-10). Re-verify status
  with Ripley before changing status language.
  Public pages document process only; participant/reviewer portals are
  protected; no stimuli or participant data are public.
- **Same Words** — study concept with a public interactive voice demo. It is
  not a recruiting study. Use “Same Words” throughout. Keep the existing demo URL.
- **Cognition Lab** (Cognitive Experiments collection) — eight educational demos. Not research
  participation, not diagnostic tests. Demo answers/reaction times stay in
  the visitor's browser. Keep that disclaimer and privacy behavior intact.
- **Dissertation** — prep begins January 2027 (building chair + committee).
  Intended topic: how we understand one another via expression regardless of
  language comprehension — speech tonality and body-language cues. Do not
  present the topic as approved/final until Ripley says so.

## Positioning — approved 2026-12-10

Drafted and approved by Ripley on 2026-12-10, along with the speaking topics
on the Work with us page. Use verbatim where a positioning sentence is
needed; keep new copy aligned with it.

> Research4Humans is a human–AI interaction research program studying how
> people understand one another through expression — voice, face, and body —
> beyond the words themselves, and what that means for designing AI people
> can trust.

Homepage and About (2026-12-11): lead with the program. Keep the homepage introduction fixed alongside seven research questions, opening with Same Words. Use first person in the closing founder bio on About. Research notes can use a reflective voice. Keep ethics precise and collaboration copy welcoming.

Pillars: (1) Expression — Cue Lens. (2) Trust & agency — Same Words.
(3) Translation — Cognition Lab now, design guidance / evaluation / datasets
later. Wording decided 2026-12-10: Ripley is **Founder & Lead** of Research4Humans;
"principal investigator" is reserved for whoever leads a given study — the
long-term goal includes hosting/sponsoring other PIs' aligned studies. The
"we" voice reads as a program founded and led by Ripley, growing toward a
collaborative lab — not an existing team.

Framing direction: claim HCI as the home discipline and media psychology as
the lens; retire "HCI-adjacent / HCI-relevant" hedging in new copy.

## Design systems (current state, 2026-12-10)

The program header connects the three visual systems.
Match the system of the page you are editing; don't half-unify in passing.

- **Main site** (`dist/style.css`): wine/burgundy `#741537`, rose `#ffb4c5`,
  warm white `#fff9f5`; Georgia serif accents, tight sans headlines, italic
  serif accent words, monospace eyebrows, green ✳ mark. Hero animation is a
  canvas stick-figure scene (`dist/course.js`) with a Pause button and
  `prefers-reduced-motion` respect — keep both.
- **Site icon** (2026-12-16) uses the waist-up hero figure on burgundy.
  Keep `dist/images/r4h-figure.svg`, the root multi-size `favicon.ico` and
  `apple-touch-icon.png` in sync. Same Words embeds the SVG as a data URL
  so the demo stays self-contained.
- **Case studies** (`dist/case-study/`, `cue-lens.css`): paper `#f8f7f1`,
  ink `#20352f`, forest green `#345b4a` / `#26483c`, rust `#a96757`; Georgia.
- **Cognition Lab** (in `cog-experiments`): plum `#35134b`, lavender
  `#d8bced`, cream `#fffaf0`; Georgia + Inter/system sans; dark/light themes.

2026-12-16: Link to the protected study rehearsal only from the specialist
readiness section. Keep the public case study and demo paths separate.

## Accessibility and privacy baselines

- Keep heading hierarchy, skip links, labeled diagrams/canvas, focus states.
- Respect `prefers-reduced-motion`; keep animation pause controls.
- Contrast-check small pink/purple/muted text before shipping it.
- Color/timing demos need stated limitations and, where feasible, non-color
  alternatives. Browser timing is approximate — say so where it matters.
- No new trackers, cookies, or data collection without Ripley's explicit go.
  Cloudflare Web Analytics (aggregate page views) is the current ceiling.

## How changes ship

1. **One driver at a time.** Only one agent/person edits a given area at
   once. Check open branches/PRs before starting; if another change set is
   in flight on the same files, coordinate through Ripley instead of
   racing it.
2. **Branch + PR, never direct to `main`** for site changes. Branch names:
   `agent/<short-topic>` (e.g. `agent/p0-about-page`). Ripley reviews and
   merges; merging is what publishes.
3. **Small, reviewable change sets.** One topic per PR. Say in the PR
   description: what changed, which pages, how it was verified, anything
   that needs Ripley's decision.
4. **Verify before claiming done.** Render/check changed pages (desktop and
   ~360px mobile), follow every changed link, confirm no dead ends. After
   merge, verify the live URL reflects the change.
5. **Fresh filenames for revised graphics** that Ripley may have cached
   previews of; don't overwrite a previously shipped asset name.
6. **Update this file** in the same PR whenever a fact, status, naming
   decision, or rule above changes. Date the change.

File-format caution: several pages are dense/minified single-line HTML
(e.g. `dist/index.html`, and the Same Words page is a single ~128 KB file).
Edit surgically, preserve structure, and prefer readable formatting for new
pages. There is no build step to catch mistakes — what you commit is what
ships.

## Roadmap snapshot (2026-12-10)

Full prioritized list lives in Drive ("Research4Humans — Prioritized Fix
List (Dec 2026)"). Summary:

- **P0, before January committee-building:** positioning + research agenda,
  real About/PI page on-domain, resolve "we" voice, speaking/consulting path.
- **P1, January onward:** study status boxes, participant-hub skeleton,
  trust artifacts for the vendor future, publications/talks/outputs page.
- **P2, quick wins:** unify visual systems/nav, fix dead ends and naming,
  accessibility + mobile verification passes.
- **Later, on Ripley's call:** discoverability/SEO launch.

- Public copy style (Dec 10, 2026, rips): no em dashes or en dashes on the website. She loves them, but readers now equate them with AI slop, so public pages use commas, colons, parentheses, or hyphens instead. Applies to titles/meta too.
