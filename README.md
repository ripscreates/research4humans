# Research4Humans ✳

Welcome — we're glad you're here.

**Research4Humans is a human–AI interaction research program studying how
people understand one another through expression — voice, face, and body —
beyond the words themselves, and what that means for designing AI people can
trust.**

Founded and led by [Ripley Jene Young](https://www.linkedin.com/in/ripleyjene)
— PhD student in Psychology (Media + Technology) at Fielding Graduate University, with
an MA in Applied Media Psychology, an MBA, a computer science background, and
20+ years across tech, corporate, and startups — Research4Humans is built to
live beyond the dissertation and grow into a collaborative research lab. The
long-term goal includes hosting and sponsoring other principal investigators
running related, aligned studies.

The work is organized in three pillars:

- **Expression** — how tonality, face, and body carry meaning. Home of
  [Cue Lens](https://research4humans.com/case-study/cue-lens/), our Stage 1
  pilot study (IRB review in progress as of December 2026; not currently
  recruiting).
- **Trust & agency** — how expressive signals shape judgment and decisions,
  especially when they come from machines. Try the
  [Same Words voice demo](https://research4humans.com/same-words-different-weight/).
- **Translation** — turning findings into design guidance, evaluation
  methods, datasets, and public education, starting with the
  [Cognitive Experiments lab](https://research4humans.com/cognitive-experiments/):
  eight interactive demonstrations of classic experiments in attention,
  perception, and memory.

The [demo directory](https://research4humans.com/agenda/#demos) includes [SpeechBench](https://research4humans.com/speechbench/) and an external simulated wave playground.

Growing labs under the program: the **Cognition Lab** (live), a **Sound &
Speech Lab** (in development, informing Cue Lens and the dissertation), and a
future **BCI Lab** (currently in dry-lab and AI-evaluation preparation).

Fellow researchers, HCI/AI labs, and curious humans are all welcome here.
For collaboration, speaking, or consulting inquiries, start at
[Work with us](https://research4humans.com/work-with-us/) or write to
[ripley@research4humans.com](mailto:ripley@research4humans.com). The fuller
story lives on the site: [research agenda](https://research4humans.com/agenda/)
· [about](https://research4humans.com/about/) ·
[case studies](https://research4humans.com/case-study/).

---

## About this repository

This repo holds the public site, published with Cloudflare Pages from
`dist/`. There is no build step — `dist/` is the deployable output. Anyone
(human or AI agent) contributing here should read
[AGENTS.md](AGENTS.md) first: canonical sources, public-repo safety rules,
study-status facts, design systems, and the branch + PR workflow. The
[design unification plan](docs/design-unification-plan.md) describes how the
site's sections and labs converge on a shared shell with per-lab accents.

The public case-study pages are served from `dist/case-study/`. The
case-study index is available at https://research4humans.com/case-study/,
with Cue Lens at `/case-study/cue-lens/` and its deeper dive at
`/case-study/cue-lens/deeper-dive/`. These pages document the research
process only; the participant/reviewer portal, experiment code, media, and
research records remain in private repositories.

The Cognitive Experiments learning lab is maintained in the canonical
repository [ripscreates/cog-experiments](https://github.com/ripscreates/cog-experiments).
Its static pages are synced to `dist/cognitive-experiments/` and served from:

`https://research4humans.com/cognitive-experiments/`

The private lab repository includes a GitHub Actions sync workflow. It uses
an `R4H_SYNC_TOKEN` secret with Contents read/write access to this repository
to keep the published copy current. The R4H copy is generated for hosting;
edit the canonical lab repository — never `dist/cognitive-experiments/` here.

## Analytics

Cloudflare Web Analytics is enabled for the R4H Pages project. After the next
deployment it reports page visits by URL, including each case-study and
experiment page. It does not record the lab's custom browser events or task
responses. Demo answers stay in the visitor's browser.
