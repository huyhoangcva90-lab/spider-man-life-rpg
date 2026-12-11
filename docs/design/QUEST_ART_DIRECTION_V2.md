# Quest art direction v2

Owner direction: replace the old app illustrations with AI-made Spider-Man scene illustrations, keeping a consistent art director across Quest. Daily Quest keeps its existing illustration and uses the supplied Quest Info reference for layout.

## Shared direction

- Deep ink navy `#0c1928`, panel blue `#182e46`, Spider red `#db4550`, cyan frame `#76d9ef`, warm paper text `#edf2ed`, verified green `#a5e58b`.
- Archivo for quest titles; Spider Personal for readable body text. Text, targets and controls stay live HTML, never baked into art.
- Graphic novel scenes: clean ink contours, painterly cel shading, navy/teal shadows, restrained amber light and subtle paper grain. Keep consistent adult Spider-Man suit, mask and proportions across the set.
- 3:2 scene master; title and action safe zones follow `spider-habit-art-pack-v1.json`. No image text, frame, badges or UI. Deliverable illustrations must be inspected in the card and detail crops before installation.

## Daily Quest exception

Quest Info window with thin cyan ornament, centered Daily Quest title, green Goals heading, separate target/verification rows, restrained clock motif, and an existing illustration strip below the objectives. Buttons have their own footer so the image cannot cover them. The same window appears in the detail dialog. Existing cover URLs and bundled scene fallback remain intact.

Only canonical `Type = Daily` records receive this presentation; the Habit list stays separate. Focus, Habit, Task, Planner and Mission verification come from existing Quest formula booleans. Target amounts are shown without fabricated numerical progress. An unknown check remains “Chưa xác nhận”. No sample push-up/run goals, countdown, penalty, deadline or reward is invented from the reference.

## Image-generation status

Retried built-in image generation for the first study illustration on 2026-12-11. It was rejected at output with `moderation_blocked`; no new image was produced or installed. The existing 24-scene art brief remains pending. This UI change is not a claim that the requested AI illustration pack is finished.

Prompt used (built-in imagegen, no CLI fallback):

> Landscape 3:2 illustration for a Spider-Man habit/quest app. Adult Spider-Man in his classic fully covering red-and-blue suit and mask, seated at an apartment desk, studying a book and taking notes; warm desk lamp, books and distant New York buildings. Polished hand-inked graphic novel, clean contours, painterly cel shading, navy/teal shadows, restrained amber highlights, subtle paper texture. Head/hands within x45–85%, y12–60%. Simple dark lower third for live UI. No lettering, captions, numbers, interface, border, watermarks or added logos. 1536×1024.

## Validation

184 domain checks pass. Browser fixtures at 1280, 390 and 330px verify Daily and regular Quest filtering, detail switching, image decoding, separate image/goal/action rectangles, no horizontal overflow, and Status-only acceptance/readback. No completion or reward is written by the design. A separate read-only check loaded six real Quest records, including one Daily Quest, with all eight API responses returning 200, no JavaScript errors and no horizontal overflow. It made no personal Notion writes.
