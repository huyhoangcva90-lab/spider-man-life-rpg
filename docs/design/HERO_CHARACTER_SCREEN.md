# Hero character screen — 2026-12-13

The Hero profile is now a character-select screen inside the existing Tracker frame and five-button navigation. A large animated Spider-Man stands out against a New York pixel backdrop; confirmed equipment can supply its own character artwork. HP is a bounded meter, Battle Point is a separate counter, and Focus/EN/EXP retain their actual Notion values. Missing values remain unknown. There is no invented combat-power rating, rarity, level cap or XP target.

The right-hand equipment grid opens the existing suit, skill, map and badge editors. Each actual Skill Slot relation appears below the character stage; clicking a selected skill opens that skill's inspector. Preview clicks do not equip or spend resources. Existing explicit equip confirmation and Notion readback remain in place.

## References actually inspected

- [Honkai: Star Rail character panel introduction](https://www.hoyolab.com/article/4992964): separation of a prominent character and readable build details. Referenced as a UI study; its APK/code was not decompiled.
- [Marvel Future Fight character/gear overview](https://www.bluestacks.com/blog/game-guides/marvel-future-fight/marvel-future-fight-game-mechanics.html) and [official character screen reference](https://forum.netmarble.com/futurefight_en/view/85/538191): character emphasis and access to uniform/skill information. Referenced screenshots and product explanations; no commercial game code/assets were imported.
- [Shattered Pixel Dungeon official v4.0.3 release](https://github.com/00-Evan/shattered-pixel-dungeon/releases/tag/v4.0.3): downloaded and opened the actual Android APK, inspected its `assets/interfaces/` resources, and read the original [WndHero.java](https://github.com/00-Evan/shattered-pixel-dungeon/blob/master/core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/windows/WndHero.java) for separation of stats, talents and inspectable buffs. No source or artwork from this game was copied into the app.

The old locally stored `ShatteredPD-v4.0.3-Android.apk` lacked its ZIP central directory. The verified download is stored separately as `output/apk-references/shattered-pd/ShatteredPD-v4.0.3-verified.apk` and excluded from this commit.

- Package size: 30,529,891 bytes, matching the official release asset size.
- Local SHA256: `ACFDC61AABD69CE02D75B21C5B07EB1519F6A001F1C65B13E876E6CE5AC2961D`.
- APK UI inventory includes `hero_icons.png`, `boss_hp.png`, `buffs.png`, `chrome.png` and `menu_pane.png`.

## Implementation decisions

- Palette: navy `#0c1c2b`, slate `#142b3c`, paper `#f2e5c8`, suit red `#cf514c`, web blue `#63c4d5`.
- Type: existing Spider UI display face, Be Vietnam Pro for readable Vietnamese, restrained Silkscreen for level notation.
- Use the selected Notion map's pixel background when present; the existing East River pixel map is the New York fallback. No new rendering library or production dependency.
- Stop sprite loading when a selected suit provides usable portrait artwork; switch back to the original animated sprite if the artwork fails to load.
- Selected records from the latest game view remain inspectable even when the collection cache is older.

## Validation

Unit tests cover true HP/BP, unknown/stale HP, selected relations, art URL safety, escaping, stale catalogs, and unchanged equip writes. The browser fixture suite checks widths 1280, 390 and 330, the animated portrait, quick skill inspection, equipment navigation, horizontal overflow and JavaScript errors, with gameplay writes blocked.

The current anonymous public game projection can omit BP, Focus, suit and map selections. Those fields display `—` or an unselected state until the source supplies them; the design does not substitute simulated values.
