# Comic combat effects

Each allowlisted Notion Animation Effect selects a family of onomatopoeia: impact, kick, launch, barrage, web, pull, dodge, dash or swing. Words, burst silhouette and tilt vary per action; adjacent words avoid repeating. This is SVG/CSS presentation, with no generated bitmap dependency.

Cues follow the decoded animation timeline's hit or projectile events. Moves without such events use a motion cue within their duration. At most three cues are scheduled per action and three bursts can be visible. Replacing the action clears older bursts. Completed nodes are removed. Reduced-motion mode keeps a stationary readable caption with a short fade rather than pop/scale movement.

Randomness never selects damage, critical hits, misses, rewards or statuses. The confirmed Notion impact flag is forwarded into the native arena: unconfirmed/zero-damage melee contact uses a motion word instead of an impact burst. Existing HP and energy remain unchanged by presentation.

Validation: domain tests check strike/projectile timing, cue caps, non-repetition, unknown effects and suppression of false contact words. Browser checks cover five move families at desktop/mobile sizes and reduced motion, cleanup, stage bounds, unchanged fixture HP and zero API requests. The main app regression also checks that a mapped Notion skill produces a comic burst without changing its displayed HP.
