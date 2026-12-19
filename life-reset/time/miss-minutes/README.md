# Miss Minutes for Spider Time

This reusable module imports the complete Nikeru8 Miss Minutes v2 fan atlas unchanged: nine motion rows (idle, horizontal movement in both directions, wave, jump, failure, waiting, work and review), plus sixteen look directions. It is not the complete animation library or rig from Marvel's Loki.

Use `index.html` to preview all motions, or `companionMarkup()` and `createCompanion().attach(button, {busy, unavailable})` to mount it. The Time toolbar replaces its small spider glyph with the 48×52 companion; the central clock and all existing layouts stay intact. Calendar loading uses the work motion, successful loading gives a brief wave, and unavailable Google Calendar uses the failure expression. Hover/focus/tap triggers a short greeting. No companion interaction changes Google or Notion records.

The original 2.5 MB transparent WebP loads once during browser idle, never before the calendar UI is rendered. Only one timer runs; animation stops in a hidden document, throttles while its iframe is hidden, and uses static poses for reduced motion. A clock fallback stays usable if the asset fails to load.

Source commit, SHA-256, grid dimensions and references are in `sources.json`; original creator attribution is retained in `ATTRIBUTION.md`. The creator allows their contribution for personal non-commercial use. Root repository MIT terms do not license the character artwork. Character/trademark rights remain with their respective owners.

References: [official Marvel promo](https://www.youtube.com/watch?v=5vpCIadly88), [Rising Sun Pictures production page](https://www.rsp.com.au/our-work/filmography/loki-season-2/), [Nikeru8 asset pack](https://github.com/nikeru8/codex-nikeru8-pets). The references were reviewed as published documentation; no episode footage, voices, music or proprietary rigs were extracted.
