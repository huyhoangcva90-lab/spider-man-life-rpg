# Three independent interactive samples

Created 2026-10-27. Scope: a few working sample screens for the user to test, not complete Android feature parity.

## Sites and source

| Study | Source folder | Confirmed source commit | Private Site |
| --- | --- | --- | --- |
| HelloHabit 3.6.1 | sites/hello-habit-test | 551b79b632b8487eda01dd29a36b491795505979 | https://hello-habit-study-huy.mintyibis130.chatgpt.site |
| Life Reset 6.6.2 | sites/life-reset-test | 934287438b31475dc3a66aff32f2f50e17c63585 | https://life-reset-study-huy.mintyibis130.chatgpt.site |
| Sectograph 5.45 | sites/sectograph-test | ed2dc1379a3f1922fb1144b6ad18d0d1498761fd | https://sectograph-study-huy.mintyibis130.chatgpt.site |

Each folder is its own Sites source repository with its own .openai/hosting.json identity and dist output. Do not add these as accidental Git submodules to the Spider repository. Shared initial UI utilities are in sites/study-kit; deployed copies are inside each individual dist directory. Later edits to those utilities must be copied and published for every affected Site.

## Working screens

- HelloHabit: daily quantitative habits, create/edit habit, per-day progress, task create/edit/complete/filter, journal create/edit, actual local progress report, persistent focus timer.
- Life Reset: check/uncheck daily quests, selectable 66-day journey with per-day activity, create custom quest, focus timer, breathing guide, original short reading note, mood journal create/edit. The 10-XP-per-quest rule and 100-XP-per-level threshold are explicitly sample rules, not verified app reward mechanics.
- Sectograph: 12/24-hour circular timeline, switch AM/PM in 12-hour mode, date selection, agenda, month view, event create/edit from agenda or SVG sector, delete with undo, overlapping-time union for occupied-time totals, light/dark theme.

Every Site uses its own namespaced browser storage and retains changes on reload. There is no shared account, Notion write, original-app account synchronization, AI API, subscription service, native widget, calendar-provider authorization, Wear OS, or Health Connect integration. In-page labels describe these limits. Reading content and quotes are original sample copy, not imported paid libraries.

## Validation

- Syntax checks passed for all application modules and common utilities.
- `node --test sites/study-kit/timeline.test.mjs`: 5/5 pass (overlap union, empty day, noon clipping, overlap lanes, circular geometry).
- Real browser: added a HelloHabit habit; logged progress; created a journal note; reloaded and reopened journal to confirm persistence.
- Real browser: completed a Life Reset quest and observed 10 XP plus progress change; opened and started focus timer.
- Real browser: opened the Sectograph event editor by selecting an SVG sector; changed the event end from 11:00 to 11:30; verified agenda and occupied-time total updated from 7h30 to 8h; switched to 12-hour view.
- Screenshots reviewed at desktop width and in an actual 390x640 iframe viewport for all three Sites; phone bottom navigation remains visible and HelloHabit phone navigation to timer works.
- Test data stays in the local browser origin and is not bundled in the deployed sources. Hosted visitors start with the declared sample seed.

The local preview hub is sites/index.html; sites/phone-preview.html is a phone-width QA harness. Source-version evidence is recorded in ANDROID_REFERENCE_SOURCES.md. Current official Play versions were checked directly from live page data, not inferred from stale search snippets.
