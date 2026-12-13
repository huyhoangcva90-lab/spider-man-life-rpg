# Peter Life illustration pack

The app uses civilian Peter Parker for everyday habits: glasses for studying and quiet work, no glasses for exercise, sleeping, shower or skincare. The same adult face and brown hair recur across the pack. Queens apartments, red-brick buildings, fire escapes, parks and the Manhattan skyline place the activities in New York.

The first six-panel reference was generated with Antigravity. ChatGPT image generation uses that same reference for the remaining sheets when Antigravity's image quota is unavailable. Original prompts and panel order are in [peter-life-v3-prompts.json](./peter-life-v3-prompts.json). Runtime assets and their sizes are recorded in `life-reset/assets/peter-life-v3/manifest.json`.

## Coverage and routing

- All 39 existing Habit 66 activity keys have individual illustrations.
- The 13 current Notion habits route by stable page ID, so renaming a habit preserves its image. New habits use name matching and a bundled default scene.
- Quest scenes have separate study, science lab, recovery, training, Queens patrol, Chinatown, community and workshop art. Custom external covers retain precedence; bundled legacy covers use the new scene art.
- Habit lists request 96px WebP thumbnails. Details and Quest cards request separate optimized WebP files, with lazy image decoding on lists. Art has no embedded titles, counters or buttons.
- Daily Quest keeps the existing goals panel. Its illustration appears below the goals and actions. Images do not change completion state, counters or Notion write behavior.

## Rebuild

Set `SHARP_MODULE` to an installed Sharp module entry point if Sharp is not available through normal Node module resolution. Run:

```powershell
node tools/build-habit-art.mjs output/peter-life-v3
```

The builder requires actual raster files for all nine sheets, decodes them before emitting assets, and refuses missing sheets. Generated source sheets and CLI logs remain local; publish the optimized assets and the non-sensitive prompt specification only.
