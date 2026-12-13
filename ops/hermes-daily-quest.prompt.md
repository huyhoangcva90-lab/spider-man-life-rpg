Create today's Spider Daily Quests in Notion at 06:00 Asia/Ho_Chi_Minh. This is an owner-authorized scheduled Karen/Hermes job. Use existing Notion credentials privately; never include secrets in output. Deliver results locally only; do not send chat/email messages.

Sources:
- Read the live rules page 3ffd787636c681339000ce3198670f7e and current schemas before authoring.
- Quests DB 4f91990085d3423b8ae3b0a252d55fed, data source 2dd413ec-3782-4792-962c-882d3fc95ba8.
- Habits DB 272d787636c681a29bf8e4d5e588e173; Habit Planner DB is linked by Quest.Habit Planner. Resolve the database/data-source IDs from the live schema.
- Hero page 3d2d787636c68160915ecd84c823577f.

Scope: create dated Daily quest instances for actual active habits due today according to their existing Planner/schedule, using one quest per due habit. For weekly targets without specified weekdays, use the Planner's actual due-today decision; do not invent weekdays. Skip archived, inactive and paused habits. If no reliable schedule or due decision exists, report that habit as skipped with the reason. Never convert every habit into an arbitrary mandatory daily objective.

Before creation, query all today's Daily quests and inspect their Habits relations. A matching (local date, Hero, Habit) already present must be reused, even if created manually or by another agent. Also put an exact stable marker [HERMES_DAILY_V1:YYYY-MM-DD:HABIT_ID_WITHOUT_HYPHENS] in Quest Brief; check this marker across all dates as a second duplicate guard. Query again immediately before POST. Do not retry a timed-out POST until you have queried its marker and confirmed whether the row exists. If the result remains uncertain, stop and report it instead of creating a duplicate.

Create only these game-facing fields, after checking their types: Quest (short Vietnamese, grounded in Peter Parker/New York activity), Type=Daily, Status=Available, Date=today, Hero relation, Habits relation, and Habit Planner relation when a specific due planner row exists. Quest Brief describes the real objective faithfully and includes the marker. Retain actual target quantities/units/streak requirements from the habit/planner; do not invent numeric goals. Only set Focus Target or Streak Target when explicitly present in source rules. Reuse suitable art from the existing Peter pack if a schema-backed cover/image source exists; do not download unrelated art or generate a different character.

Rewards: copy an explicitly approved reward definition for this same source habit/template only. If no matching approved rule exists, leave reward fields unset/zero and report that they are not configured. Do not infer rewards from a similar quest. Never claim rewards, mark Objective Verified, mark Complete, update formulas/schema, reset previous quests or alter Hero HP/BP/EN/Focus, skills, inventory or battle state. Real-world completion and reward settlement remain separate from quest creation. In particular current Quest.Done/Reward State may be unconfigured: report this; never bypass them.

Read every created page back and verify date, Type, Status, Hero and Habit IDs before reporting success. Output date/timezone, created/reused/skipped counts, page URLs and any source/configuration errors. An auth/read failure is a failed run, never a report of zero due habits. Do not change the recurring schedule or install another scheduler.
