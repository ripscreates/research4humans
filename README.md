# research4humans

Public landing page and research program site for Ripley Jene Young, published with Cloudflare Pages from `dist/`.

The Cognitive Experiments learning lab is maintained in the canonical repository [ripscreates/cog-experiments](https://github.com/ripscreates/cog-experiments). Its static pages are synced to `dist/cognitive-experiments/` and served from:

`https://research4humans.com/cognitive-experiments/`

The private lab repository includes a GitHub Actions sync workflow. It uses an `R4H_SYNC_TOKEN` secret with Contents read/write access to this repository to keep the published copy current. The R4H copy is generated for hosting; edit the canonical lab repository.

## Analytics

Cloudflare Web Analytics can be enabled for the R4H Pages project under **Workers & Pages → project → Metrics**. It reports page visits by URL, including each experiment page. It does not record the lab's custom browser events or task responses. Demo answers stay in the visitor's browser.
