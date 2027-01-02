# App reconstruction status

Updated 2026-10-28, Asia/Ho_Chi_Minh. Replaces the first generic dashboard samples.

## What is grounded in references

- HelloHabit 3.6.1: direct observation of official web app, screenshots of Track, Views drawer, Habit detail, creation/type/goal forms, Journal and Settings. Reconstructed rail, date strip, grouped colored habits, Track/Stats/Activity Log, local logging, journal formatting/bookmarks, calendar and basic repeating tasks. Existing browser data is preserved.
- Life Reset 6.6.2: current official marketing screenshots and extracted current APK resource inventory. Rebuilt dark/orange illustrated task cards, quantities, To-dos/Done/Skipped, day navigation, six-section navigation and illustrated tool grid. Fixed invented XP/level claims by removing fabricated rewards; private metrics remain unverified. Local quantitative progress, journals, focus timer, breathing and workout sets work.
- Sectograph 5.45: verified XAPK/base manifest, decoded current layout/color/help resources and official screenshot references. Rebuilt Material toolbar/drawer, dial-first phone/landscape layout, hour/minute hands, moving 1/2/4/6/12/24-hour range, hour-hand time scrubbing, main-screen event editor with live preview, events spanning dates, all-day records, recurrence, month mini-dials, day timeline, settings and ICS import/export.

## Verification completed

- Eight relevant automated tests pass for weekly habit boundaries, negative-goal streaks, recurring tasks, midnight-spanning events, all-day/instant events, recurrence, moving ranges and overlap union.
- ICS UTC parsing and weekly recurrence were checked with the vendored actual libraries.
- Browser tested: HelloHabit recorded 20 minutes and a new activity log entry; Life Reset recorded 8/20 pages and moved a task into Skipped; Sectograph previewed/saved an overnight weekly event and moved its hour-hand time using keyboard input.
- Reviewed all three in 390px-wide actual iframe viewports. Prior prototype data remains visible rather than being reset. Scripts parse successfully.
- Application code is formatted for study; dependencies are pinned, integrity-checked and ship with license notices. Third-party paid lesson/book/audio text and commercial font files are not redistributed.

## Not established / not implemented

This is not certified pixel or full functional identity. No Android emulator runtime comparison has been completed. Some source screenshots are promotional, use an iPhone frame or show older example dates. Font metrics, animation timing, onboarding experiments, advanced habit views/filters and multiple hidden branches remain unmatched.

Original-account sync, Google/Outlook OAuth, original social/season services, original XP/rating algorithms, paid libraries, background reminders, Android widgets, Wear OS, Health Connect and native app blocking/alarm services are unavailable. Unavailable screens explain their state instead of inventing user/score/content data. Sectograph's exact rolling cutoff algorithm still requires runtime verification; the web uses the documented two-hour past interval in its 12-hour view.

## GitHub findings and actual use

No official source repository was identified in the bounded search. The public similarly named Sectograph PyQt project is an independent educational recreation, not the Laboratory27 source. See GITHUB_APP_CLONE_RESEARCH.md for exact repository/license evidence.

Sectograph actually uses D3 shape 3.2.0/path 3.1.0 (ISC), rrule 2.8.1 (BSD-3-Clause), and ical.js 2.2.1 (MPL-2.0). Registry integrity is checked by tools/vendor-study-libraries.py. These implement geometry and calendar semantics; they do not supply the original app's private services.

## Source organization

The three independent Sites repositories keep their existing hosting identities. Their HTML now loads native.css and reconstruction.js; old generic app.js/style.css were removed. Local model modules isolate calendar/habit logic for tests. App-specific source is in sites/hello-habit-test, sites/life-reset-test and sites/sectograph-test. Spider homepage, Battle and Notion integration were not changed by this reconstruction pass.

Published source commits on 2026-10-28:

- HelloHabit: `88a0d80640df8921b1d0ddb0399aac297271bee9`.
- Life Reset: `562e9334eaac35309275c7c876c4b6332eb6c60f`.
- Sectograph: `9ec94a5179d2aeb8051b74cabaeb9f1882d6d31d`.

These commits belong to their individual Sites source repositories, not the Spider GitHub repository. Native deployment results verify publication. The final local browser recheck encountered a preview connection error despite a successful host-side HTTP response; earlier functional browser checks above were completed before that infrastructure issue.
