# Live Habit and Daily Quest QA — 2026-12-17

Completed on the deployed Spider web app in the owner's existing Edge session, followed by direct Notion readback and restoration.

- Snapshot captured before changes: Skincare unchecked; sample English Daily Quest Available with no current amount; zero configured rewards.
- Accepted the Quest on the web. Opening and cancelling its completion sheet left amount, Hero and Game Logs relations unchanged.
- Submitted Complete with 10 minutes and the focus confirmation. The web showed Done 1, Completed today and 10 / 10 min. Notion showed Complete, amount 10, Reward State Claimed and exactly one new Game Log with Applied status. All reward, HP, BP and Energy deltas in that log were zero.
- Checked Skincare on the web. Notion Today and the current Daily.Habits relation both reflected the check. Unchecked it again through the web.
- Restored the Quest's original status, amount, completed timestamp and relations. Detached and archived only the test log. Readback confirmed Habit, Daily relations, Quest fields/formulas and every numeric Hero property match the snapshot. The refreshed web showed Done 0 and Accept for the sample Quest.
- Verified Time on the deployed web: Google Calendar connected with 12/12 calendars; Dec 13 loaded seven source events and the Daily sleep portion 00:00–07:00 (7h today). Returned Time to Dec 17.
- Found that the previous sector label threshold hid hour-long events. Lowered it while retaining the approved layout; tested one-hour labels, sleep layering, all 24 numbers and working details at 330, 390 and 1055 px.

Private backup and receipt evidence remain in ignored local files. No rewards or lasting test completions were added to the owner's state.
- Also fixed the clock hand's invisible drag area intercepting taps on the current event: the grab area now stays near the hand tip, with keyboard time preview retained.
