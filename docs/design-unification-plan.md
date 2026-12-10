# Research4Humans — Design Unification Plan (draft, 2026-12-10)

Goal: one recognizable Research4Humans program with distinct labs — not one
flattened look. Shared shell, per-lab accent.

## Current state (audited 2026-12-10)

| Surface | System | Builder origin |
| --- | --- | --- |
| Main site (home/agenda/about/work) | Wine #741537, rose #ffb4c5, warm white #fff9f5; Georgia accents, tight sans headlines, italic serif accent words, mono eyebrows, green ✳ | ChatGPT |
| Case studies | Paper #f8f7f1, ink #20352f, forest #345b4a/#26483c, rust #a96757; Georgia | ChatGPT |
| Same Words demo | Cream #fff3dc, deep wine #65213b; single-file page, no site nav/footer | ChatGPT |
| Cognition Lab | Plum #35134b, lavender #d8bced, cream #fffaf0; Georgia + Inter; dark/light themes; "Prototype v0.2" footer | Manus Cue agent team |
| Reviewer rehearsal portal | Green/sans, gated, private repos | — |

## Principle

**Shared shell, lab accent.** Every public page gets the same header, nav,
footer, typography scale, spacing rhythm, eyebrow/label style, buttons, and
status-box component. Each lab keeps an accent hue used for its hero field,
labels, and highlights — so moving between labs feels like rooms in one
building, not different websites.

## Shared tokens (proposed)

- Ink: #2b1620 (warm near-black) · Paper: #fff7f3 · Cream: #fff9f5
- Program accent (main site): wine #741537, rose #ffb4c5
- Type: tight sans headlines (system/Inter), Georgia italic accent words,
  ui-monospace eyebrows/labels, 1.05–1.15 headline leading
- Spacing: side padding clamp(1.3rem, 5vw, 6rem); section block padding ~3rem
- Components: header/nav, footer, eyebrow+kicker, pill buttons, cards,
  status box, label, skip link, focus ring, reduced-motion handling
- Accessibility floor: WCAG AA contrast for text (check rose/lavender/muted
  at small sizes), visible focus, pause controls on animation, non-color
  cues where color carries meaning

## Lab accents (proposed)

- Cognition Lab: keep plum #35134b / lavender (its identity is established)
- Case studies / Cue Lens: keep forest #26483c / rust as the "methods" accent
- Sound & Speech Lab: propose deep teal-petrol (e.g. #0f4c4c) + warm amber
  highlight — voice/waveform feel, distinct from wine/plum/forest
- BCI Lab: propose indigo-slate (e.g. #2b2f5e) + signal cyan highlight —
  neural/tech feel without neon
- Same Words: fold into main wine system (it's a study demo, not a lab)

Accent colors for Sound & Speech / BCI are proposals for Ripley's pick, to be
locked before those labs get public pages.

## Migration, in PR-sized phases

Phase 0 — Tokens + shell spec (docs only)
  Add dist/tokens.css + shell component CSS to main repo; document in
  AGENTS.md. No visual change yet. Define header/footer markup snippet every
  page/agent copies (no build step, so consistency is by convention + review).

Phase 1 — Main-site surfaces (research4humans repo)
  Home/agenda/about/work already share style.css (P0). Add status-box
  component; apply to homepage study sections + agenda table. Unify Same
  Words name everywhere (Delivery vs Weight — Ripley picks) and give the demo
  page the shared header/footer + route home, carefully (single ~128KB file;
  wrap, don't rewrite the demo logic).

Phase 2 — Case studies (research4humans repo)
  Keep forest accent; adopt shared header/footer/nav, eyebrow, buttons,
  status box (Cue Lens: IRB in review Dec 2026, not recruiting). Align type
  scale/spacing with tokens. Reviewer-portal link label vs rehearsal landing
  copy aligned (portal itself stays private-repo work).

Phase 3 — Cognition Lab (cog-experiments repo — canonical; syncs over)
  Adopt shared shell in site/ templates: header/footer/nav back to program,
  eyebrow/labels, buttons; keep plum identity + dark/light themes + demo
  internals untouched. Remove "Prototype v0.2". Verify letter-grid character.
  Because sync overwrites dist/cognitive-experiments/, all edits land in
  cog-experiments and arrive via the existing workflow — one PR there, then
  confirm sync commit + live page.

Phase 4 — New labs born consistent
  Sound & Speech and BCI public pages start from tokens + shell + their
  accent. Any agent team (Cue, ChatGPT, Muse) building a lab page copies the
  shell snippet and tokens; AGENTS.md in each lab repo points back to the
  program tokens as source of truth.

Phase 5 — Verification pass
  Screenshot matrix (desktop + 360px) for every public surface; link crawl;
  contrast check; keyboard/focus walk; reduced-motion check. Fix list becomes
  small PRs. Only then consider discoverability launch items.

## Rules that keep it unified

- Tokens live in one place (main repo); labs copy values, never fork silently.
  Token change = PR + note in AGENTS.md + propagate to lab repos.
- New page = shared shell or it doesn't ship. Reviewer checks header/footer/
  nav/eyebrow/buttons against spec.
- Lab accent may color hero/labels/highlights; body text, links, and status
  boxes stay program-standard so meaning never depends on hue alone.
- Fresh filenames for revised graphics Ripley may have cached.
- One driver at a time per repo; branch + PR; Ripley merges; verify live.

## Decisions for Ripley

1. Same Words final name: "Different Delivery" or "Different Weight"?
2. Sound & Speech / BCI accent directions (teal+amber, indigo+cyan) — yes/no/other.
3. Case studies keep forest, or fold into wine? (Plan assumes keep.)
4. Cognition Lab dark theme stays? (Plan assumes yes, shell adapts.)
