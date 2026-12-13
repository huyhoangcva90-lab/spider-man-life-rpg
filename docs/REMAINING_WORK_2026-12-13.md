# Follow-through — 2026-12-13

## Implemented

- Quest understands both boolean formulas and the canonical `Done` / `Not Done` strings. Acceptance rejects completed/archived source pages before a write. Archived source rows are excluded.
- Regular Quest detail now shows actual verified objectives, reward state, City Activity, collectible references and linked Game Logs. Daily keeps the separate QUEST INFO layout. The check opens a bottom sheet. Cancel makes no writes; partial quantities stay Active. Completion/curated rewards are settled by the existing serialized V4 Worker, with durable plans, semantic one-claim receipts and Notion readback.
- Collection loses its live indicator when its owner session/read fails while retaining the last confirmed data. Thumbnail failures fall back to the original resource, then a neutral glyph; they never alter ownership.
- Karen/Hermes daily quest generation is configured for 06:00 Asia/Ho_Chi_Minh, as selected by the user. See the operations runbook for actual job state and first-run limits.
- Original Cosmic files were found in the user's installed game. Read-only raw-deflate, XNB and Animator2d readers were checked against reader-method IL in ParisSerializers.dll. No game process or assembly method was executed.
- 49 exact Notion enemy identities now have original source artwork and source-timed poses, including all 31 extra Cosmic records and canonical bosses such as Thanos, Annihilus, Beetle and Master Mold. The previous proxies/generated stills are preserved on disk for provenance but are no longer selected for these identities. Master Mold uses its original static `Cutsceneidle` pose; one-frame source holds remain static. Other original strips use their actual frame durations and loop points.
- 16 original-map backdrops were composed from decoded Scene2d art layers, original textures, crop positions, anchors and parallax offsets. They are deterministic 16:9 still views, not AI paintings or full emulation of the source engine. Dynamic particles/shaders are omitted. The map manifest records source hashes and camera crops.
- A 16-stage Mission adaptation is imported into Notion and linked to the 16 original maps from actual serialized scene actor references and exact Notion identities. Friendly/background Galactus variants are excluded. Source actor types are grouped into at most six web waves; this is explicitly not the original spawn counts/order. The existing enemy HP, stats, skills and costs are reused. Read-only writer initialization checks passed for all 16 missions and all their waves using real Notion definitions, without committing any state.

## Existing checks preserved

The prior Harlow two-wave live test and loadout restoration have saved verification reports. They were checked rather than replayed: this pass does not spend the user's HP, BP or EN, change their selected mission, or equip a test loadout.

## Source configuration still relevant

The placeholder Done/Reward State formulas were replaced with status/semantic receipt formulas and read back. Additive Quest fields hold Target Amount, Current Amount, Progress Unit, Difficulty, Repeat Frequency/Unit and Completed At. Five explicit Focus Target values were copied as minute targets; no screenshot quantities or difficulty were invented. The web writer verifies actual Task checkboxes, dated Daily Habit relations, Planner targets, Mission/final-wave evidence and streaks. A manual focus declaration is explicitly labelled. It changes only configured rewards and completion metadata, never HP/BP/EN. Existing unverified objectives remain blocked. The Hermes 06:00 creation job copies source quantities/schedules but does not also settle rewards.

Original imports were read back from Notion: 49 actor sprite/idle/pose records, 16 maps and all 16 Mission map/wave relations match the manifests. The map catalog snapshot was refreshed. Quest writer domain tests cover partial progress, absolute retries, semantic duplicate claims and changes outside the writer. Browser interaction fixtures pass Cancel → partial → Complete at 330/390/1280 px. A fixture test is distinct from a real authenticated live claim; see the live QA report for its result.

The overall Notion enemy catalog contains 323 rows. A portrait is not an animated rig: after the source import, the local registry has 167 combat sprites and 156 portrait-only records. No record lacks all artwork. This pass does not claim all 323 enemies have source-game animations.

## Verification

Targeted domain tests cover canonical formula states, rejected acceptance, collection session loss, source frame timing, exact actor mappings, published image formats, map identities and writer wave progression. Browser fixtures cover 330/390/1280 px, actual original actor rendering, Habit list/month/year, Daily Quest detail/history and Google/Time presentation, with writes blocked. Mission initialization QA is read-only, not a live victory test of every campaign.

## Authenticated live Quest QA

On the deployed web with the existing owner session, a clearly labelled zero-reward QA Quest was exercised: Cancel left 0/2 unchanged; partial save persisted 1/2 with Status Active; Complete persisted 2/2, Status Complete, Done and Reward State Claimed. The check appeared and the card moved to the completed-today section after the Applied receipt. Notion readback verified exactly two Applied logs (one progress, one semantic claim), all six reward deltas and HP/BP/EN deltas zero. Hero remained HP 80, BP 1, EN 2. The QA Quest was archived after verification; its audit receipts remain. No real-world Habit was falsely checked. Private detailed evidence: output/quest-live-qa-verified.json.
