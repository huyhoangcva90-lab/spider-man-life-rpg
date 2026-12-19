# Time visual review and implementation plan

## Baseline evidence

- Inspected the deployed Time screen through the browser at 1280×720, connected to 12 calendars and showing three real source events. Sleep was squeezed to 24px: client height 22px versus scroll content 46px. No records were changed.
- Captured reproducible local screenshots with seven controlled source events, an overnight sleep interval, long English/Vietnamese titles and an empty day. Variants: 1280×720, 1280×900, 390×844, 330×700, 820×500 and desktop dark mode. These are example data, not a copy of the owner's private calendar.
- Baseline failures: Sleep clipping at desktop short/dark and tablet short. Mobile and tall desktop did not clip. Every case retained 24 hour labels and no horizontal overflow.

## Plan

1. Protect Sleep and control-strip height; scale the dial only when the desktop viewport is short. Preserve desktop split and mobile stack, circular center, date selection and source links.
2. Improve legibility: modestly enlarge event titles and clock numerals; restore high-contrast dark numerals and the native dark date-picker affordance.
3. Replace the broad glossy dial gradient with a thinner material rim, keeping TVA paper/olive/amber and the original clock footprint.
4. Capture the same scenarios after changes. Compare metrics, inspect screenshots and run existing composition/audio tests. Publish only after these checks pass.

## Deliberate limits

The task changes Time presentation and responsive behavior. It does not manufacture source events, fill empty calendar space with fake telemetry, change Notion records, alter Google events, or enable audio without the user's opt-in. Existing Miss Minutes/sync feedback and the approved app navigation remain.

## Evidence location

Ignored local artifacts: `output/time-review/before/`, `output/time-review/after/`, and `output/time-review/index.html`. The capture script is `tools/capture_time_review.mjs` and can be rerun against a local dev server.

## Implemented result

- Captured and visually inspected before/after pairs. Sleep at 1280×720 grew from 24px to its full 71.5px content height; tablet short grew from 52px to 71.5px. Tall desktop retains the 570px dial. Short desktop uses 470px and tablet short 280px; mobile retains its previous 260px / 250.8px dial.
- All seven after scenarios pass Sleep content/bounds, 24 hour labels, no horizontal overflow, and no optional gap-label collision with side controls. There were no page errors or data writes.
- Strengthened dark numerals and native date-picker contrast, enlarged event names modestly, replaced the broad glossy rim with a thinner treatment, and kept existing source colors and source-aware Miss Minutes/SFX behavior.
- Existing interaction composition and clock-layering suites passed. The published review gallery is `life-reset/time/tva-kit/review/index.html`; images are controlled before/after screenshots, separate from the main application's initial load.
