# research4humans

Public landing page and research program site for Ripley Jene Young, published with Cloudflare Pages from `dist/`.

The Cognitive Experiments learning lab is maintained in the canonical repository [ripscreates/cog-experiments](https://github.com/ripscreates/cog-experiments). Its static site is mirrored into `dist/cognitive-experiments/` and served at:

`https://research4humans.com/cognitive-experiments/`

A GitHub Actions workflow in the canonical lab repo syncs its `site/` folder to this published path. The source repo needs an `R4H_SYNC_TOKEN` secret with Contents read/write access to this repository for automatic sync.

## Analytics

Cloudflare Web Analytics can be enabled for the R4H Pages project under **Workers & Pages → project → Metrics**. It provides page-visit metrics by URL, including the individual experiment pages. It does not record the lab's custom browser events or task responses. The mini-experiment answers remain in the visitor's browser.
