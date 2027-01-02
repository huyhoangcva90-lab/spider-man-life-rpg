# GitHub support for the three app studies

Checked 2026-10-27 through live GitHub repository search API, repository metadata, raw READMEs and license files. This is a bounded search, not proof that no other repository exists. No packages were installed and no third-party application source was copied during this research.

## Official source search

- **HelloHabit / RightLife:** the `HelloHabit` repository search returned five similarly named projects, including a 2021 university team project and a Caffeine export. None of the returned repositories established an affiliation with RightLife or the current `com.studio.hellohabit` app. Do not mistake [CMPUT301F21T44/HelloHabits](https://github.com/CMPUT301F21T44/HelloHabits) for the current commercial app merely because of the name.
- **Life Reset / Design and Build:** searching the exact Android package `build.designand.riselife` returned zero repositories. The broader `"life reset" habit` search returned unrelated personal projects and explicitly inspired recreations. No official source repository was identified in this search.
- **Sectograph / Laboratory27:** the `sectograph` search returned 12 repositories. [yumauri/sectograph](https://github.com/yumauri/sectograph) is a **MIT-licensed PyQt educational recreation**, copyright Victor Didenko. Its README explicitly cites the commercial app as inspiration and states that it does not implement all original functionality. Last source push was 2021-10-04; a newer repository `updated_at` value is not evidence of active source maintenance. It is not the official Laboratory27 Android source and cannot supply a current pixel-exact web clone.

## Useful focused dependencies

| Repository | License checked | Useful scope | Limit / suitability |
| --- | --- | --- | --- |
| [fullcalendar/fullcalendar](https://github.com/fullcalendar/fullcalendar) | MIT | Day/week/month calendar, event display and editing interactions | Appropriate for HelloHabit's linear calendar. Core source pushed 2026-10-16. Separate premium extensions have separate terms; not a circular Sectograph UI. |
| [jkbrzt/rrule](https://github.com/jkbrzt/rrule) | BSD-3-Clause from package.json and LICENCE; GitHub metadata says NOASSERTION | Daily/weekly/monthly/custom recurrence rules and occurrence expansion | Useful for repeating tasks/habits; does not supply account sync, notifications or original app rules. Last source push 2024-06-27, so do not describe as recently maintained solely from stars or page dates. |
| [kewisch/ical.js](https://github.com/kewisch/ical.js) | MPL-2.0 | Parse ICS/iCalendar, recurring events, timezone and event data handling | Source pushed 2026-10-26. Useful for Sectograph calendar import; no automatic Google/Outlook account authorization. `mozilla-comm/ical.js` redirects to this repository. Preserve applicable license/source notices when distributing modified covered files. |
| [d3/d3-shape](https://github.com/d3/d3-shape) | ISC | SVG arcs with rounded corners and precise angular/radial geometry | Useful for Sectograph rounded sectors. Source pushed 2023-10-06; stable focused library, not proof of current app fidelity. Existing SVG can alternatively implement this without adding a dependency. |
| [d3/d3-drag](https://github.com/d3/d3-drag) | ISC | Drag behavior for SVG/HTML/canvas with mouse or touch | Useful for circular event manipulation; app-specific snapping, bounds, editing and persistence still need implementation. Source pushed 2023-10-06. |
| [slab/quill](https://github.com/slab/quill) | BSD-3-Clause | Rich-text journal editor | Useful for HelloHabit note formatting; toolbar must be styled and behavior mapped to observed original screens. Source pushed 2025-07-25. Does not establish the original app uses Quill. |

These tools help implement behavior; none provides the three commercial app interfaces or private services. Native Android integration and private backend behavior need their own implementation and access arrangements.

## Similarly named recreations (not recommended as fidelity references)

- [arif481/life-reset](https://github.com/arif481/life-reset): MIT-licensed unrelated wellness PWA, source pushed 2026-10-22. README describes daily routines, mood journal, XP, analytics, Firebase, offline/PWA and Capacitor. Useful architectural example, but neither official nor evidence of Life Reset 6.6.2 screen layouts or reward rules.
- [shrishsahay-lab/LifeReset-66Day](https://github.com/shrishsahay-lab/LifeReset-66Day): repository description explicitly says inspired by Life Reset. Kotlin/Compose/Room, daily quests and 66-day RPG program. No LICENSE file was found at the checked root and GitHub did not identify a license. Do not copy code on the assumption that public visibility grants reuse rights. It does not establish current original app behavior.

## Implementation implication

Use primary app screenshots, public tutorials, accessible app screens and current APK resources to define layout, wording and flows. Track fidelity screen by screen. Libraries should be added only for a concrete missing behavior; dropping in a similarly named project would change the product rather than make it match. Do not call a generic theme or an approximate gamification engine a 1:1 clone.
