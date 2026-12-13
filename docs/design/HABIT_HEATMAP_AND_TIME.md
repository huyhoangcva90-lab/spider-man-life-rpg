# Habit and Time update — 2026-12-13

## Habit

The active Habit list and detail screen use compact icons and the existing Notion color palette. Quest illustrations remain in Quest. List, month and year controls are available in the Habit header; the preference is stored locally without changing Notion data.

The month table compares all habits across actual dates. The year heatmap shows recorded checks across the year, with a selector for all habits or one habit. Each square represents an actual Daily-to-Habit relation. Empty squares mean no check is recorded, not an inferred failed habit. Future dates and unconfirmed history are visually distinct. Arrow keys move between cells, and selecting a cell changes the viewed date without checking a habit.

## Time

`activity-style.mjs` provides a small original SVG icon set and stable activity colors: guitar/wood, piano/indigo, work/blue, fitness/coral, yoga/sage, skincare/rose, sleep/lavender and more. Vietnamese accents are normalized for matching. Unknown activity names receive a deterministic shared icon/tone. Google event titles drive their presentation colors; the existing three routine tones stay distinct. This changes presentation, not Google Calendar data.

Spider branding replaces the Sectograph toolbar label, and a small spider sits in the dial center. The dial, Google Calendar integration and routine data remain active.

## Sleep source and privacy

The Daily database has `start (raw)` and `end (raw)` date-time properties. Its existing `start`/`end` formulas merely format those times, and `sleep time` draws an emoji timeline. The new view reads the raw timestamps through the existing authenticated Notion query endpoint; it does not modify the database or expose a public sleep endpoint.

Only the previous and selected Daily dates are queried. The latest complete interval ending on the selected local day is rendered as a violet star-pattern sector on the 24-hour dial, with a moon icon and a source-linked sleep summary. Actual cross-midnight timestamps are preserved. Checkboxes, dates without times, incomplete ranges and older nights do not generate invented sleep hours.

The two most recent Daily rows were missing raw sleep timestamps when inspected. The current-day UI therefore shows a missing-data or connection state until the source provides a real interval. Historical test fixtures validate the recorded-night design without writing personal sleep data.

Sleep reads run independently of Google Calendar and routine loading, cache only their reduced result in memory for three minutes, and obey the existing visible-surface refresh behavior. Habit list pictures are no longer requested.

## Validation

Unit tests cover leap years, confirmed history, activity matching, stable colors, raw sleep timestamps, midnight and date-scoped read queries. The browser fixture suite checks list/month/year controls, all 13 habits, guitar presentation, recorded sleep sectors, three routine colors, keyboard controls and desktop/mobile layouts, with non-query writes blocked.
