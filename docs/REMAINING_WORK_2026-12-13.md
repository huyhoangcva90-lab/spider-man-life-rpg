# Follow-through — 2026-12-13

## Implemented

- Quest understands both boolean formulas and the canonical `Done` / `Not Done` strings. Acceptance rejects completed/archived source pages before a write. Archived source rows are excluded.
- Regular Quest detail now shows actual verified objectives, reward state, City Activity, collectible references and linked Game Logs. Daily keeps the separate QUEST INFO layout. There is no fabricated claim or local completion button.
- Collection loses its live indicator when its owner session/read fails while retaining the last confirmed data. Thumbnail failures fall back to the original resource, then a neutral glyph; they never alter ownership.
- Karen/Hermes daily quest generation is configured for 06:00 Asia/Ho_Chi_Minh, as selected by the user. See the operations runbook for actual job state and first-run limits.
- Original Cosmic files were found in the user's installed game. Read-only raw-deflate, XNB and Animator2d readers were checked against reader-method IL in ParisSerializers.dll. No game process or assembly method was executed.
- 49 exact Notion enemy identities now have original source artwork and source-timed poses, including all 31 extra Cosmic records and canonical bosses such as Thanos, Annihilus, Beetle and Master Mold. The previous proxies/generated stills are preserved on disk for provenance but are no longer selected for these identities. Master Mold uses its original static `Cutsceneidle` pose; one-frame source holds remain static. Other original strips use their actual frame durations and loop points.
- 16 original-map backdrops were composed from decoded Scene2d art layers, original textures, crop positions, anchors and parallax offsets. They are deterministic 16:9 still views, not AI paintings or full emulation of the source engine. Dynamic particles/shaders are omitted. The map manifest records source hashes and camera crops.
- A 16-stage Mission adaptation is prepared from actual serialized scene actor references and exact Notion identities. Friendly/background Galactus variants are excluded. Source actor types are grouped into at most six web waves; this is explicitly not the original spawn counts/order. The existing enemy HP, stats, skills and costs are reused. Read-only writer initialization checks passed for all 16 missions and all their waves using real Notion definitions, without committing any state.

## Existing checks preserved

The prior Harlow two-wave live test and loadout restoration have saved verification reports. They were checked rather than replayed: this pass does not spend the user's HP, BP or EN, change their selected mission, or equip a test loadout.

## Source configuration still relevant

The inspected Quest database's `Done` expression is the constant `"Not Done"`; `Reward State` is `"Not configured"`. Some objective formulas are intentionally gated pending the central Notion/agent setup. The UI now exposes these states faithfully. The daily creation job does not bypass them or settle rewards. A reward writer must be configured and verified separately before claiming this entire progression loop is live.

The overall Notion enemy catalog contains 323 rows. A portrait is not an animated rig: after the source import, the local registry has 167 combat sprites and 156 portrait-only records. No record lacks all artwork. This pass does not claim all 323 enemies have source-game animations.

## Verification

Targeted domain tests cover canonical formula states, rejected acceptance, collection session loss, source frame timing, exact actor mappings, published image formats, map identities and writer wave progression. Browser fixtures cover 330/390/1280 px, actual original actor rendering, Habit list/month/year, Daily Quest detail/history and Google/Time presentation, with writes blocked. Mission initialization QA is read-only, not a live victory test of every campaign.
