# research4humans

Public landing page and research program site for Ripley Jene Young, published with Cloudflare Pages from `dist/`.

The public case-study pages are served from `dist/case-study/`. The case-study index is available at `https://research4humans.com/case-study/`, with Cue Lens at `/case-study/cue-lens/` and its deeper dive at `/case-study/cue-lens/deeper-dive/`. These pages document the research process only; the participant/reviewer portal, experiment code, media, and research records remain in private repositories.

The Cognitive Experiments learning lab is maintained in the canonical repository [ripscreates/cog-experiments](https://github.com/ripscreates/cog-experiments). Its static pages are synced to `dist/cognitive-experiments/` and served from:

`https://research4humans.com/cognitive-experiments/`

The private lab repository includes a GitHub Actions sync workflow. It uses an `R4H_SYNC_TOKEN` secret with Contents read/write access to this repository to keep the published copy current. The R4H copy is generated for hosting; edit the canonical lab repository.

## Analytics

Cloudflare Web Analytics is enabled for the R4H Pages project. After the next deployment it reports page visits by URL, including each case-study and experiment page. It does not record the lab's custom browser events or task responses. Demo answers stay in the visitor's browser.
