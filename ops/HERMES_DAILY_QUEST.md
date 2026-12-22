# Karen / Hermes Daily Quests

The user selected 06:00 every day in Vietnam. Existing SSH alias: `workstation`; existing profile: `karen`. No additional scheduler or public webhook was installed.

- Job ID: `b853a2cbf9cd`
- Name: Spider Daily Quests - 06:00 Vietnam
- Schedule: `0 6 * * *`
- Profile timezone: `Asia/Ho_Chi_Minh`
- Originally configured first execution: 2026-12-14 06:00 +07:00 (not proof of a successful run)
- Delivery: local job output only
- Skills: `huyklgl-notion-workspace` (removed the missing `notion` reference on 2026-12-22)
- Source instruction: [hermes-daily-quest.prompt.md](./hermes-daily-quest.prompt.md)

Initial preflight verified the running profile's cron heartbeat, one enabled job and the next execution timestamp. The profile's private integration credential successfully read all six existing Quest rows; no quest was created by that read. That historical preflight does not establish current runtime health or successful execution.

## Current verification and Today contract

On 2026-12-21 SSH timed out. On 2026-12-22 connectivity recovered: the same job ID was updated through the installed `cron edit --prompt` command. The saved prompt matched the source exactly (SHA-256 `d0d182311f4fd250b54657f0342d53a77df9ffe471f4d278adc04cc7139137e7`). One enabled job remains, local delivery, `0 6 * * *`; next execution at verification was 2026-12-23 06:00 +07:00. No second scheduler was installed.

Triggered this same job once after the prompt update. Execution `8c20b38f44a9416990f6bca3c2404795` completed at 2026-12-22 14:29 +07:00. Its actual report: created 0, activated 0, reused 0; all 13 Habits skipped because there was no trustworthy current due schedule. Independent live query confirmed all 10 non-archived Habit Planner rows have End Date 2025-01-01 (9 Week, 1 Month), and there are no dated Hermes Quest instances. The schedule/prompt are installed; useful automatic assignments remain blocked by expired Planner data. Do not equate a completed agent run with successful Quest creation. Creating new Planner periods requires the owner's choice; historical dates were not extended.

The run also reported the generic `notion` skill missing; removed that dead reference using the supported cron edit command. The existing `huyklgl-notion-workspace` skill remains attached and the run successfully read live Notion through the owner's existing integration. No secrets were changed.

The live Notion query returned six active catalog records: five explicit samples/tests and one undated Available main quest. There were no dated Hermes assignments to repair or move into Today. No source records were changed.

The previous prompt created `Status=Available`, which the web correctly keeps outside Today. The revised source prompt assigns due Daily instances with `Status=Active`, `Date=today` in `Asia/Ho_Chi_Minh`, the correct Hero/Habit relations and the job's stable HERMES_DAILY_V1 marker. Samples are excluded before duplicate matching and never copied into real assignments. A reused current-day Available instance can be activated only if it has this job's exact marker and matching identity; completed and historical instances stay unchanged.

When SSH is reachable:

1. Read status, the existing job definition and its recent runs. Confirm one enabled job, `0 6 * * *`, timezone `Asia/Ho_Chi_Minh`, local-only output and the actual next run at 06:00 +07:00.
2. Read `hermes --profile karen cron edit --help` on the installed version. Update this same job's prompt from the source file; preserve the ID, schedule, skills and delivery. Read the saved definition back. Do not add a second job or scheduler.
3. If today's run was missed, execute this same job using its supported command and inspect the result. It must use the current local date and its duplicate guards, not bulk-create missed days or template tasks.
4. Independently query Notion: verify all reported created/activated IDs, source relations, Date, Type and Status. Check the main web's Today view and that samples remain in Samples. A run log alone is not proof of a Notion write.

The prompt requires current schemas and actual Habit Planner due decisions, one instance per due Habit, and duplicate checks by date/Hero/Habit plus a stable marker. It requires a readback after creation and stops on uncertain writes. It does not change HP/BP/EN, complete objectives, claim rewards, reset prior quests, modify schemas or send messages.

## Renewed Planner periods — 2026-12-22

The owner explicitly authorized new periods starting today with old frequency and history preserved. Created ten new instances dated 2026-12-22 → 2027-03-07, preserving the original 75-day duration and each source Frequency/Unit, with a source-page mention and stable SPIDER_PLANNER_PERIOD_V1 provenance marker. All ten old instances retain their original fields and date range.

New relations use exact existing Habit names. English maps to Tiếng Anh but its original 0/week remains disabled. Straight and Gym both refer to the existing composite Straight & Gym Habit; identical 3/week quotas are never summed and Karen creates one Quest per actual Habit. Learn and Journal remain unlinked rather than guessing a source or creating extra Habits. Old notification/year-challenge instance relations were not copied into a new period.

Added `Period Checks` and `Due Today` formulas without modifying the old lifetime `Check` formula. Current week/month/quarter is anchored to Start Date. Period Checks uses unique actual Daily dates in that window. Due Today compares checks with ceil(Frequency × elapsed days / days in the unit), while excluding archived, expired, unlinked, zero-frequency and checked-today periods. Example: an immediately completed 3/week target is due on offsets 0, 2 and 4; completing it early still uses the same three checks. This is quota pacing, not three invented fixed weekdays. The owner's Notion timezone and Hermes local date are Vietnam (+07:00).

The installed prompt was updated and read back with SHA-256 `b705f58a950bd95a34f1168ed349655ed4ef4fdd9a3f3d66a83be4b91fa2a23e`. The next scheduled run remains 2026-12-23 06:00 +07:00. Independent preflight readback found seven Due Today planner rows for six unique real Habits. `tools/prepare_planner_renewal.mjs` creates a private backup and concrete plan only; it never creates pages. `tools/verify_planner_renewal.mjs` verifies originals, actual Quest assignment IDs and Today classification. `tests/planner-period.test.mjs` covers preserved quota, checked days and disabled periods.

Execution `7153f8f7dbfd40fbbde5367bad7ec5bc` ran 14:49:38 → 14:52:51 +07:00 and created six real Daily assignments. Independent REST readback verified Date=today, Active, fixed Hero, one actual due Habit, original Repeat Frequency/Unit and exact Planner provenance on all six. One misspelled Planner ID in the Gym Quest brief was corrected to the actual source ID; no objective, reward or completion field was changed. Historical ten planners, five sample/test Quests, existing Quest fields, Habit/Daily history, all numeric Hero fields, battle instance and loadout matched the private preflight backup.

In the deployed main web frame, Today displayed exactly the six confirmed Notion Quest IDs; Samples displayed the five original sample/test records separately, and Available remained one. Opened one real Daily detail and verified its Habit source and pending Habit evidence; did not attest or complete it. No layout or web implementation change was required. Private report: `output/planner-renewal-verification.json`.

Status/history commands:

```sh
ssh workstation '~/.local/bin/hermes --profile karen cron status'
ssh workstation '~/.local/bin/hermes --profile karen cron runs b853a2cbf9cd'
```

Use the supported `hermes cron edit` command to change this same job. Do not add another daily job. Credentials stay in the user's existing private Hermes configuration and are not included in this repository.
