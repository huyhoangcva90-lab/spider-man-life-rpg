# Karen / Hermes Daily Quests

The user selected 06:00 every day in Vietnam. Existing SSH alias: `workstation`; existing profile: `karen`. No additional scheduler or public webhook was installed.

- Job ID: `b853a2cbf9cd`
- Name: Spider Daily Quests - 06:00 Vietnam
- Schedule: `0 6 * * *`
- Profile timezone: `Asia/Ho_Chi_Minh`
- Originally configured first execution: 2026-12-14 06:00 +07:00 (not proof of a successful run)
- Delivery: local job output only
- Skills: `notion`, `huyklgl-notion-workspace`
- Source instruction: [hermes-daily-quest.prompt.md](./hermes-daily-quest.prompt.md)

Initial preflight verified the running profile's cron heartbeat, one enabled job and the next execution timestamp. The profile's private integration credential successfully read all six existing Quest rows; no quest was created by that read. That historical preflight does not establish current runtime health or successful execution.

## Current verification and Today contract

On 2026-12-21, the existing `workstation` SSH alias resolved to 192.168.1.114 but port 22 timed out. Live cron status, execution history and the deployed prompt could not be read or updated. The prompt change in this repository is **prepared, not installed on Ubuntu**. Do not claim the 06:00 job has been repaired until the same job ID is edited and read back on the actual machine.

The live Notion query returned six active catalog records: five explicit samples/tests and one undated Available main quest. There were no dated Hermes assignments to repair or move into Today. No source records were changed.

The previous prompt created `Status=Available`, which the web correctly keeps outside Today. The revised source prompt assigns due Daily instances with `Status=Active`, `Date=today` in `Asia/Ho_Chi_Minh`, the correct Hero/Habit relations and the job's stable HERMES_DAILY_V1 marker. Samples are excluded before duplicate matching and never copied into real assignments. A reused current-day Available instance can be activated only if it has this job's exact marker and matching identity; completed and historical instances stay unchanged.

When SSH is reachable:

1. Read status, the existing job definition and its recent runs. Confirm one enabled job, `0 6 * * *`, timezone `Asia/Ho_Chi_Minh`, local-only output and the actual next run at 06:00 +07:00.
2. Read `hermes --profile karen cron edit --help` on the installed version. Update this same job's prompt from the source file; preserve the ID, schedule, skills and delivery. Read the saved definition back. Do not add a second job or scheduler.
3. If today's run was missed, execute this same job using its supported command and inspect the result. It must use the current local date and its duplicate guards, not bulk-create missed days or template tasks.
4. Independently query Notion: verify all reported created/activated IDs, source relations, Date, Type and Status. Check the main web's Today view and that samples remain in Samples. A run log alone is not proof of a Notion write.

The prompt requires current schemas and actual Habit Planner due decisions, one instance per due Habit, and duplicate checks by date/Hero/Habit plus a stable marker. It requires a readback after creation and stops on uncertain writes. It does not change HP/BP/EN, complete objectives, claim rewards, reset prior quests, modify schemas or send messages.

Status/history commands:

```sh
ssh workstation '~/.local/bin/hermes --profile karen cron status'
ssh workstation '~/.local/bin/hermes --profile karen cron runs b853a2cbf9cd'
```

Use the supported `hermes cron edit` command to change this same job. Do not add another daily job. Credentials stay in the user's existing private Hermes configuration and are not included in this repository.
