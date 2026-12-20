# Time inside the main Spider frame

## Scope

Test the actual main app route (`/?spiderApp=timetable&game=FIELD&tab=SYSTEMS`), rather than only the standalone Time document. Keep the circular clock and device composition. Phone dimensions refer to browser emulation, not physical phone testing.

## Findings and fixes

- A 390px phone leaves a 330px iframe; a 330px phone leaves a 270px iframe, with 255px content after its scrollbar. The TVA subtitle and logo could overlap the calendar button. A narrow-frame type rule removes the subtitle and reduces only the logo lettering; four toolbar targets remain 44px.
- The five-item outer dock was limited to 200px while its buttons extended past the right edge. Its phone grid now fits five equal touch targets, keeping the active label under its icon. The dock's location, the five destinations and reserved content clearance remain.
- A follow-up live check found the same crowding on secondary Time headers: Miss Minutes plus a long page title collided with calendar controls. On narrow secondary screens, redundant calendar/reset shortcuts are hidden; Back, More and the character remain, with an ellipsis for long titles. The main clock toolbar is unchanged.
- The fixed-width date input could also push Next day outside the clipped schedule panel. A responsive three-column date row now reserves both 44px arrow targets and lets only the date field shrink. Tests check child bounds inside the date bar, independently of page-level overflow.
- A CSS-hidden iframe still reports its document as visible. Time now checks its frame and hidden/inert ancestors before audio playback, including after asynchronous audio unlock. A shell-state observer stops active cues and resets the activity baseline when leaving Time, avoiding a delayed alert on return.

## Coverage

`tools/verify_time_main_shell.mjs` loads the full application with controlled source records. It checks 330×700, 390×844, 320×568 and 844×390, including the actual iframe viewport, dock bounds and touch sizes, title/control collisions, 24 hour labels, Sleep content, source title wrapping, event-detail bounds, greeting/active/boundary cues, leaving for Battle, returning to the same Time frame and unchanged clock coordinates. Source mutations are intercepted and prohibited.

`tests/tva-audio.test.mjs` additionally covers the CSS-hidden iframe resume race and immediately stopping an active voice. No audio consent, volume or system-mute setting is enabled by default. System-audio capture is unavailable; SFX verification checks actual Web Audio source starts rather than claiming physical speaker testing.
