# Battle writer V4

The web sends intent. A Cloudflare Durable Object keyed by the fixed Hero serializes live turns, persists their randomly resolved before/after plan, writes Notion, reads it back, then marks Game Log Applied. Vercel does not calculate damage and no longer creates Draft Skill Used requests.

## Notion records

Hero `V4 Battle State` stores the current battle instance, individual enemy HP/barriers/effects/cooldowns, Hero runtime, skill/attribute/stat snapshots and the local day (UTC+7). Hero HP, Energy, BP, Focus, Barrier, status and turn are mirrored in actual Notion properties in one page patch. Enemy catalog Max HP, ATK, DEF and shared Current HP remain templates; game reads project each instance's HP from Hero's current battle. Multiple instances can therefore take damage independently.

Game Log stores Source Event Key `combat-v4:<action UUID>`, canonical intent, raw before properties, resulting state, RNG rolls, direct/counter/tick damage, resource deltas and result. Events are created as `Other` / `Processing`, never legacy `Skill Used` / `Draft`. The old request submitter remains only as historical/test code; production and dev routes never call it.

One durable active operation prevents competing actions. Duplicate UUIDs return the original receipt and cannot change payload. Each retry compares current Notion fields with the exact before/after plan, applies absolute values, and refuses an unrelated external change. Lost log creation responses are recovered by Source Event Key; an uncertain missing result blocks rather than creating another log. Transport failures schedule the same plan again, without rerolling or subtracting twice. Reconcile conflicts stay blocked for inspection; there is no automatic rollback or force overwrite.

## Supported playable scope

Regular Basic/Active/Finisher/Ultimate/Signature turns, single enemy/area/self targets, hit/dodge/crit, Physical/Magical/Hybrid/True/None, defense, barrier, BP/Focus cost, cooldown, enemy skill response, victory/defeat and a wait turn. Effects: Webbed, Shock, Stun, Bleed, Burn, Poison, Regeneration. Unknown rules, effect parameter overrides and resistance coefficients fail before any HP/resource write. Reactions/off-turn gadgets, phase-specific boss selection, equipment modifiers and automatic rewards are not implemented in this writer; do not describe those as complete.

EN is converted to BP only before starting a battle; rate comes from the existing BP Rate V4 formula. Basic attacks do not grant BP. Wait advances enemy response, ticks and cooldowns without charging skill BP. Retreat closes the instance; prepare a new instance before converting or restarting. No automatic daily resource grant or healing is introduced.

Setup copies missing BP costs from the existing Suggested BP Cost V4 formula and explicitly stores an initial V4 Scaling Rate of 1 (Power + attribute × rate) on equipped skills. This is an initial configurable balance choice. Existing nonempty costs/rates are preserved. Broken Hero defense/accuracy/dodge/crit-damage formulas are repaired to use live Attributes → Combat Stat Key values with the same original coefficients. Stable Battle ID reads V4 Battle Instance ID. Setup never changes live HP/resources or enables combat by itself.

## Deploy

1. `node --test --test-reporter=dot tests/*.test.mjs tests/battle-lab/*.test.mjs`
2. `node tools/v4-live-check.mjs` reads real Notion and simulates the equipped skills with QA-only BP; it does not write HP/resources. `--configure` backs up schema in ignored `.private-backups` and repairs metadata only.
3. `wrangler whoami`: requires Workers scripts and Durable Objects deployment permissions. The owner authorized Workers Write / Workers Scripts Write; verify the current token with `wrangler whoami` before a future deployment.
4. `wrangler deploy --config wrangler.battle.jsonc --dry-run`
5. `wrangler secret put NOTION_API_KEY --config wrangler.battle.jsonc` using the existing owner integration, through stdin; never print or commit it. Deploy `wrangler deploy --config wrangler.battle.jsonc`.
6. Set the returned HTTPS workers.dev origin in `data/battle-writer.json.endpoint` (or server BATTLE_WRITER_URL). Verify `/health` reports ready. No secret is stored in this public JSON.
7. Deploy the web, reuse the existing Gambit session, then choose Prepare V4 → convert EN → Start. Clicking a skill now goes through the durable writer and only plays the hit after Applied and fresh Notion readback.

Worker authorization validates the existing private Gambit session on every request, fail closed if anonymous auth stops returning 401. Its Notion integration stays in Cloudflare secrets. No credentials are stored in the durable operation journal or sent to the browser. Worker endpoints expose only fixed-Hero intents and receipts, no generic Notion proxy.

## Verification

Unit/fault-injection tests cover resource limits, stale turns, cooldowns, AoE/independent targets, controlled wait, DoT, unsupported rules, duplicate UUIDs, competing operations, process restart after lost HP response, lost creation response, lost receipt write and external edits during reconciliation. Real-data QA covers the equipped Spider Shock and Web Trap against Maggia Thug without changing their live HP/resources.

Cloudflare references: [transactional storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) and [persistent alarms](https://developers.cloudflare.com/durable-objects/api/alarms/).

## Confirmed production turn — 2026-12-11

Worker deployed at `https://spider-battle-v4.huyhoangcva90.workers.dev`; `/health` ready and anonymous `/command` rejected with 401. The web configuration points at this origin; Notion credentials remain server-side.

Used the owner’s authenticated web UI to initialize, convert 2 EN into 4 BP, start, and press Spider Shock against Maggia Thug. Read back the real Notion Hero/runtime and [Applied Live Game Log](https://www.notion.so/433d787636c68107b2dbe3f12f857f3d): Hero 100→96 HP, enemy instance 60→4 HP (48 direct + 8 Shock), BP 4→1, EN 10→8 from conversion, Turn 0→1. No balance restoration or artificial rollback was performed. Enemy catalog template Current HP is unchanged; the battle-specific HP is stored in V4 Battle State and projected into the web.

Spider Shock was missing animation metadata; linked it to `native-special` (reused area special animation). Visual metadata changes no Power/cost/effect configuration. A workerd/SQLite smoke test also verified persistent alarm execution and caught/fixed unsupported `redirect: error`; Worker Notion requests now use `manual` and reject non-success responses.
