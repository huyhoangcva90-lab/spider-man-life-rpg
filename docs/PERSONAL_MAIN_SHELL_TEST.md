# Habits and Quest in the main phone frame

## Live source-write check

On 2026-12-20, tested through the main web app's actual embedded UI, using the existing Notion connection. Snapshotted the Habit, today's Daily, the selected Quest and Hero number fields into the ignored `.private-backups` directory before writing.

- Checked the existing Game Habit. The web confirmed 1/13, Today became true and its ID appeared in today's Daily Habits relation. Independent Notion reads confirmed the write. Unchecked through the same UI; Today, Daily membership and the Habit Days relation matched the snapshot afterward.
- Accepted and completed the existing zero-resource Daily sample “Học 10 phút tiếng Anh ở ESU” through its completion sheet. Notion confirmed Complete, 10/10, Completed At, Reward State Claimed and exactly one Applied writer receipt. The log's HP, BP, Energy and all currency/XP deltas were zero.
- Restored Status, the originally null Current Amount/Completed At, Hero and Game Logs relations. Detached and archived only the generated test receipt. Verified original Done/Reward State, Habit and Daily relations and every numeric Hero field. No live test data remains active.

This is a functional QA completion, not a claim that the real-life study objective was performed. Source timestamps and Notion's edit history naturally record the test/restore operations.

## Presentation fixes

- The loaded Quest completion sheet could place part of its action row below the embedded viewport. Its existing footer now stays visible while the content scrolls; card layout, Daily panel and completion rules are unchanged.
- In a very short iframe, the sticky Habit date strip could cover a check button after scrolling. Only in frames below 400px tall, the same strip scrolls with the content.

## Responsive checks

`tools/verify_personal_main_shell.mjs` runs the full main shell at 330×700, 390×844, 320×568 and 844×390. It checks all 13 Habit actions with hit testing, long titles, detail tabs, month/year heatmaps, category navigation, Quest action reachability and immediate completion-footer visibility. Preparing an amount and cancelling makes zero source mutations. Screenshots use controlled fixture records in ignored `output/personal-main-shell/`.

Phone coverage is browser emulation, not physical Android/iOS keyboard or browser testing.

## Readable Daily objectives

The 2026-12-22 Daily clarification uses one existing-style Solo Leveling panel for Today, with the actual Quest objectives in rows. It does not repeat a full illustrated window six times. Source Habit descriptions and configured quotas are shown; unknown verification remains Pending. Completed-today Daily rows stay below active rows in the same board. Card titles/checks still open the existing Notion-backed detail form. Technical Hermes markers/record IDs remain in source data and are omitted from the readable brief.

`tools/verify_daily_board.mjs` exercises six fixture objectives in the full main shell at 1280×900, 390×844, 330×700 and 320×568: one panel, source labels, unknown state, completed-row retention, action hit testing, detail objective names, Cancel closing the dialog and zero source writes. Existing partial/complete receipt tests and the four-size Habits/Quest shell test also pass. Fixture screenshots are not production completions.

## Today-first Quest flow

- Quest opens Today: accepted Active records with no date or a date on/before today in Vietnam. Available, explicit Samples and future Upcoming work remain separate. Samples require the machine description marker or a bracketed TEST/QA/SAMPLE/DEMO title prefix.
- Date is preserved separately from Deadline, so a task scheduled today with a later deadline still appears today. Overdue tasks sort first. Empty Today offers Available without inventing tasks.
- Both the card check and title open the existing detail dialog. Active records load the writer's quantity and objective checks in that same dialog; partial progress and completion use the existing idempotent writer. Merely opening, changing a value or cancelling does not write.
- `tests/quest-flow.test.mjs` covers grouping, timezone, priority and empty states. `tools/verify_quest_flow.mjs` verifies navigation, confirmed acceptance, inline progress and completion gating with controlled API fixtures. `tools/verify_quest_completion.mjs` verifies partial/complete writes and Applied receipts at desktop and phone sizes.
- The main-shell responsive check now scrolls to the inline detail actions and hit-tests them at all four sizes listed above. Card artwork and the Solo Leveling Daily layout are retained. This update's functional writes use fixtures; the independent live Notion write/restore check above remains the last production mutation test.
