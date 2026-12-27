# <img src="dist/images/r4h-figure.svg" alt="" width="32" height="32" align="absmiddle"> Research4Humans

**Would you change your answer if the same advice sounded more confident?**

[Research4Humans](https://research4humans.com/) studies how voices, faces and gestures shape human judgment and what that means for designing AI people can trust. [Ripley Jene Young](https://research4humans.com/about/) founded and leads the program, bringing together human-computer interaction and media psychology.

## Start with a two-minute demo

[**Try Same Words**](https://research4humans.com/same-words-different-weight/). Estimate how many dots you see, hear a second opinion or read the transcript, then decide whether to revise your guess. After you see the answer, compare two recordings of the same sentence in the same synthetic voice.

Two people can give advice the same weight, yet only one gets closer to the right answer. See why in [When does taking advice help?](https://research4humans.com/notes/taking-advice/)

## Try another demo

- **[SpeechBench](https://research4humans.com/speechbench/)**. [Change one word](https://research4humans.com/speechbench/#calculator) to see how transcript errors are scored, then explore results from small speech recognition pilots.
- **[Cognition Lab](https://research4humans.com/cognitive-experiments/)**. Spot a change in a storefront scene in one of eight demos of attention, perception and memory.
- **[BCI Lab](https://research4humans.com/bci-lab/)**. Four 1-minute stick-figure demos exploring brain rhythms, eye-blink noise, and hands-free switches (plus an engineering workbench Easter egg). Browser-only; uses no brain recordings.

Trying a [public demo](https://research4humans.com/agenda/#demos) does not enroll you in a study. [See what stays in your browser](https://research4humans.com/ethics/).

## Follow the research

The [research agenda](https://research4humans.com/agenda/) connects expression, trust and AI design. For instance, how can a voice assistant convey uncertainty when it gives advice?

**[Cue Lens](https://research4humans.com/case-study/cue-lens/)** asks how much of an actor’s performance people need to recognize a portrayed emotion. The [study design](https://research4humans.com/case-study/cue-lens/deeper-dive/) explains how the proposed pilot would compare voice alone, silent video and both together.

**December 2026** · Cue Lens Stage 1 is in Institutional Review Board (IRB) review and is not recruiting. Same Words is a study concept with an educational demo.

In [Field notes](https://research4humans.com/notes/), read [How long is half a sentence?](https://research4humans.com/notes/half-a-sentence/), listen to the podcast [Can a voice change your mind?](https://research4humans.com/notes/#episode-01), or [subscribe via RSS](https://research4humans.com/notes/feed.xml).

## Work with us

How would you compare two speakers who deliver the same line at different speeds? [Discuss a collaboration](https://research4humans.com/work-with-us/) or email [ripley@research4humans.com](mailto:ripley@research4humans.com) about speaking or consulting.

## About this repository

Cloudflare Pages publishes [`dist/`](dist/) directly, with no build step. To preview the site at `http://127.0.0.1:8000/`, run this from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

- Read [AGENTS.md](AGENTS.md) before contributing. The [design plan](docs/design-unification-plan.md) describes the shared navigation and visual styles.
- Cognition Lab syncs from the separate `ripscreates/cog-experiments` repository. Make changes there. The copy in `dist/cognitive-experiments/` is generated.
- The [public case studies](https://research4humans.com/case-study/) document the research process. Study portals, experiment code, recordings and participant records remain private.
- Cloudflare Web Analytics reports page visits. Demo answers and response times stay in the browser.
