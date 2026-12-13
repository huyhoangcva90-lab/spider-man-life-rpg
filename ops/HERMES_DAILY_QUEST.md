# Karen / Hermes Daily Quests

The user selected 06:00 every day in Vietnam. Existing SSH alias: `workstation`; existing profile: `karen`. No additional scheduler or public webhook was installed.

- Job ID: `b853a2cbf9cd`
- Name: Spider Daily Quests - 06:00 Vietnam
- Schedule: `0 6 * * *`
- Profile timezone: `Asia/Ho_Chi_Minh`
- First scheduled execution: 2026-12-14 06:00 +07:00
- Delivery: local job output only
- Skills: `notion`, `huyklgl-notion-workspace`
- Source instruction: [hermes-daily-quest.prompt.md](./hermes-daily-quest.prompt.md)

Verified the running profile's cron heartbeat, one enabled job and the next execution timestamp. The profile's private integration credential successfully read all six existing Quest rows during preflight; no quest was created by that read. The first scheduled agent execution has not occurred yet.

The prompt requires current schemas and actual Habit Planner due decisions, one instance per due Habit, and duplicate checks by date/Hero/Habit plus a stable marker. It requires a readback after creation and stops on uncertain writes. It does not change HP/BP/EN, complete objectives, claim rewards, reset prior quests, modify schemas or send messages.

Status/history commands:

```sh
ssh workstation '~/.local/bin/hermes --profile karen cron status'
ssh workstation '~/.local/bin/hermes --profile karen cron runs b853a2cbf9cd'
```

Use the supported `hermes cron edit` command to change this same job. Do not add another daily job. Credentials stay in the user's existing private Hermes configuration and are not included in this repository.
