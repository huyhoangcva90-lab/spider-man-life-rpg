# Time activity feedback verification

## Live baseline

The deployed site loaded three real Google events from the existing 12-calendar connection. Inspected the desktop and a 390×844 phone viewport. Both retained the round clock, visible Miss Minutes and readable event details. Found that opening elapsed activities still used the generic waiting reaction; the scheduler had no reaction when one timed activity became another.

## Fix

- Event details now use source timestamps: Upcoming → waiting/open cue; Active → running/confirm cue; Ended → review/stamp cue. Ended means the scheduled interval elapsed; it does not complete a task or grant rewards.
- When the actual current activity changes, Miss Minutes and SFX react together. A near-boundary timer supplements the 30-second clock refresh so a start/end need not wait for the next polling interval.
- Detail reactions take priority over the background panel to prevent simultaneous competing cues. Start/end notifications are deduplicated. Initial load, changing the viewed day and source refresh do not generate false start alerts.
- The assistant reads “Active · [source title]” or “Next · [source title]”. No clock CSS or dimensions were changed.
- Reduced-motion users receive a static pose that returns to its base state after the reaction duration.

## Reproducible checks

`tools/verify_time_activity_feedback.mjs` runs controlled calendar records at widths 330, 390 and 1280. It opens all three phases, crosses a start boundary with details open, crosses an end into a gap, starts the next activity and mutes automatic feedback. Checks actual Web Audio source starts and non-zero samples, exactly one cue per boundary, one character instance, unchanged clock geometry, 24 hour labels, no overflow and no source writes.

Existing composition tests verify greetings, event open/close and successful/failed refresh feedback. Audio tests cover startup silence, asynchronous unlock, mute cancellation and hidden-document silence. The Miss Minutes suite covers nine motions, 16 directions, one atlas request and reduced motion.

Phone checks use responsive browser emulation. This is not testing on physical Android/iOS hardware. System-audio capture was unavailable in this session, so audio verification uses the Web Audio playback/sample checks rather than a claim of listening through a phone speaker.
