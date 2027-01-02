# Life Reset 6.6.2 visual reference

Checked 2026-10-27. This is a bounded reference audit, not an APK runtime test or a completed clone.

## Identity and evidence

- Package: `build.designand.riselife`; downloaded XAPK manifest: version **6.6.2**, code **26102312**, target SDK 36, minimum SDK 26.
- Local XAPK: `tools/reference-apks/life-reset-6.6.2.xapk`.
- Extracted base APK, JSON, drawable images and fonts: `tools/reference-apks/extracted-life-reset-6.6.2/` (ignored; no app installation or execution).
- Official [Google Play listing](https://play.google.com/store/apps/details?id=build.designand.riselife&hl=en), updated 2026-10-23. Current page includes mixed marketing screenshot generations. Several use an iPhone frame; they establish visual references, not proof of Android pixel equivalence.
- Public screenshot originals downloaded for reference only to `output/app-studies/reference/life-reset/play-01.png` through `play-16.png` (ignored).

## What the references show

The latest-looking marketing set (01–08) uses near-black/brown surfaces, cream text, vivid orange highlights, wide heavy sans headings, illustrated anime cards, thin beige borders, and square beveled controls. The current olive-and-white prototype is a different design direction.

- **02: Day screen.** Streak/trophy/XP chips, settings, DAY N/66 and day arrows; To-dos / Done / Skipped tabs; add button; full-width illustrated quests. Each card shows a streak badge, quantity, repeat and difficulty; quantity progress appears as a bottom bar.
- **03: Rating.** Current/day-1/day-66 selectors, level/XP panel with segmented orange bar, five attribute rows.
- **04: Insight.** Class/profile card, attribute columns, activity chart, suggestions, before/after comparison, course banner.
- **05: Season.** Division/progress, rewards, daily XP chart, leaderboard.
- **06: Achievements.** Four-column grid of locked/unlocked illustrated tiles.
- **07: Workout Tracker.** Session hero, time/sets/moves, start button, quick-start presets, recent sessions.
- **08: Friend profile.** Shared streak, profile/goal, activity and season totals.

Older-looking screenshots 09–16 use flatter black/white treatments but confirm structural patterns. Screenshot 16 shows a two-column Tools grid with illustrated tall cards and six bottom navigation icons. Screenshot 12 shows the same six icons: rising sun, bars, feather, shield, people, grid. Their exact current Android labels and order still require runtime observation; do not infer all labels solely from icons. Screenshot 15 also markets a distinct Fun mode with pixel-game scenery; it is not the same layout as ordinary illustrated Day quests.

## Local asset inventory useful for accurate implementation

The base APK has **2,113 PNG/WebP/JPG/font image candidates combined in the image/font scan**, including **42 TTF/OTF font files**. Assets are native Android resource names, not a Flutter bundle. The extraction folder retains the original paths.

Quest artwork previews, each verified as **576×282**:

```text
res/drawable/run_bg_men_2025.webp
res/drawable/pushup_bg_men_2025.webp
res/drawable/read_bg_men_2025.webp
res/drawable/meditate_bg_men_2025.webp
res/drawable/water_bg_men_2025.webp
```

Matching `*_women_2025`, `*_men_classic`, `*_women_original`, and `*_full_*` variants are present. Tool assets include `tool_focus_bg.webp` (941×1672), `tool_pomodoro_bg_2_men.webp` (320×568), book-summary, screen-blocker, workout, calorie, smart-alarm, breath and meditation backgrounds/icons. Achievement, journey, season and profile assets are also present.

Font families found under `res/font/`:

- `sohne_breit_*` for wide display typography; `sohne_*` for standard sans roles.
- Instrument Sans regular/medium/semibold/bold/variable.
- Crimson Text, Source Serif 4, Roboto medium numbers.

Söhne is a commercial font; inclusion inside a downloaded APK does not establish a license to redistribute it as a web font. Font identity is evidence for matching metrics, not an assertion of reuse rights. The extracted resource inventory is not an open-source license grant.

## Functional schema confirmed in the latest APK

- `assets/survey_flow_v6.json`: **49 pages**, starts at age, then gender/source/life-description/domain; contains task derivation, archetype, tone and follow-through rules.
- `assets/survey_flow_frames_v1.json`: separate path/program selection experiment, with baselines, routes, pages, paths and program profiles. Bundled presence does not establish which experiment is enabled for a visitor.
- `assets/image_mappings.json`: **854** image-name/URL mappings.
- Also present: exercise recommender, health benchmarks, insight tips, task social-proof counts and skip/fix/swap rules.
- Academy, habit courses, multilingual book summaries, meditation scripts and motivational card text are bundled for reference, but no paid text or audio was copied into a website in this audit.
- `xp_difficulty_ranges.json` explicitly identifies an experimental draft table. It cannot justify presenting the sample's fixed 10 XP / 100 XP thresholds as exact app behavior.

## Priority corrections to the current sample

Replace its green hero and generic quest list with the actual Day hierarchy and illustrated cards; add To-dos/Done/Skipped state and quantitative task logging; replace the fabricated level rule with explicit unverified/sample treatment; use the actual current-source typography proportions, colors and button shapes. Preserve the distinction between screenshot-matched screens and unobserved settings, onboarding variants, API services or subscription behavior.
