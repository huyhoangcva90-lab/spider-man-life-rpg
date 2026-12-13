# Quest and collection review — 2026-12-13

The fixed Spider frame and five primary destinations remain. Different tasks need different density: Habit uses compact icon rows and history grids; Quest uses larger illustrated cards; Time uses an activity dial. Sharing navy surfaces, ivory controls, borders and typography keeps these screens related without turning every activity into an image card.

## Quest

Daily and other quests now share one illustrated card grid. A small DAILY QUEST label identifies daily records. The large Solo Leveling-inspired QUEST INFO panel appears inside the daily quest detail, preserving goals, confirmed progress and existing Notion actions. This avoids placing a large decorative panel above every other quest.

Hermes on the user's Ubuntu workstation owns recurring quest creation. The web reads those Notion records and does not implement another daily reset or reward scheduler.

## Collection

The Hero screen links to a separate collection destination inside the existing shell. The previous BACKPACKS route incorrectly displayed enemies; it now uses the actual memento database. Categories cover mementos, inventory, Spider-Verse, suits, gadgets, medals and the existing bestiary.

The source audit found 99 mementos, 98 Spider-Verse profiles, 80 suits, 56 gadgets, 37 medals and zero inventory rows: 370 records total. Notion currently marks all 99 mementos collected, 74 suits and 10 gadgets unlocked, and all 37 medals locked. These are source values, not demonstration unlocks. Spider-Verse eligibility is not treated as ownership. Gadget charge capacity is not shown as an inventory quantity.

Locked tiles use a question mark and an inspectable requirement, inspired by the user's achievement reference. Search, category and state filters, progressive loading and a detail dialog support larger collections. Live reads use the existing authenticated Notion path; the last saved gameplay projection is clearly labeled when a live owner session is unavailable. The saved projection excludes private file permission wrappers and personal Daily/Habit data.

All 370 records have usable existing art. One malformed Superior Spider-Man image was matched to the existing local artwork by exact page ID. No additional AGY generation was needed. Local 240 px WebP gallery thumbnails total approximately 3.26 MB across all 370 items; only visible unlocked/reference tiles request them. Detail dialogs retain the original full image.

## References and validation

- User-provided Habit 66 cards and achievement grid: card hierarchy and locked collection presentation.
- [Solo Leveling official Codex guide](https://guide.netmarble.com/sololv/97): separate collectible categories and acquisition-driven entries.
- [Genshin official archive introduction](https://www.hoyolab.com/article/77138): separate inventory categories from archive browsing.

These are interface references, not claims that commercial APK source was copied. Notion remains authoritative for ownership, rewards and quantities.

Unit checks cover record projection, unknown ownership, archived rows and safe artwork URLs. Read-only browser fixtures exercise Hero-to-collection navigation, locked medal inspection, daily quest detail, Habit list/month/year and Time on 330, 390 and 1280 px viewports. Fixtures block game-state writes; this change does not test live combat mutations.
