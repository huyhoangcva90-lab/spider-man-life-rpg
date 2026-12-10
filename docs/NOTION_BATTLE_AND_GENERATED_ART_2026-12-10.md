# Notion battle and missing minion artwork

The main Battle view now reads the selected Hero mission and enemies from Notion. Explicit Hero targets take priority; mission targets are used when Hero has none. Current HP takes priority over the legacy HP field, including zero. Missing HP is shown as unknown. Refresh fetches fresh Notion state and never resets the encounter.

The standalone Battle Lab remains a local simulation and labels its reset button accordingly. It is no longer embedded in the main Battle screen. Combat buttons continue to use the existing Notion workflow; this change does not invent damage rules or a reward resolver.

Eleven previously missing minion artworks have new AI-generated comic concept illustrations and cards. They are marked FAN ART and are not official Marvel Snap artwork or verified game likenesses. Exact Notion page IDs determine their assignment. No boss art or gameplay values are changed. Existing Idle Pose attachments are preserved; generated images can fill empty attachments as static fallbacks, not animation rigs.

The reviewed manifest of nine official Snap cards remains separate. See `data/generated-minion-art.json` for assignments and `docs/design/generated-minion-art-prompts.json` for prompts. The audit now counts existing Idle Pose attachments, fixing five false missing-art reports. Of 323 records, 128 have a local asset and 195 have a portrait or attachment only; static images do not prove combat animations exist. Private expiring attachment URLs are never copied into the public registry.

Validation: 92 unit checks passed. Desktop and mobile browser checks verified Notion enemy HP, fresh reload with zero HP, no embedded demo, no browser exceptions or horizontal overflow, and no gameplay writes during testing. Personal-section regression and private packaging are checked separately.

Notion artwork sync: all 11 records were updated and read back successfully. Eight previously empty Idle Pose fields received static fallbacks; three existing attachments were preserved. Files are pinned to the asset commit through a working GitHub CDN. The sync tool runs dry by default, backs up before writing, checks identity/schema/edit timestamps, and refuses to replace unrelated existing image URLs.
