# Time · TVA device composition

This revision follows the request for a stronger TVA device layout and a more visible Miss Minutes. It supersedes the earlier requirement that the TVA treatment preserve every classic screen coordinate. The circular Sectograph clock, event sectors, real source data and outer Spider navigation remain.

## Composition

- Brown TemPad housing, inset olive instrument screen, amber controls and a separate paper-toned schedule panel. Responsive: two panels on desktop, stacked device screens on mobile.
- Miss Minutes has a dedicated operator portrait beside the schedule, twice the previous sprite size on desktop. Her status reflects the actual calendar read state. She remains available on secondary Time pages.
- Opening an activity moves the same animated character into its detail window. Closing returns her to the operator panel. One controller, one atlas request, no additional character download; reduced-motion and hidden-tab pause remain active.
- The clock center stays time/date. Sleep stays behind event sectors. Hour labels are painted last and the complete Sleep readout retains its height.
- Sound remains opt-in; calendar reads on startup do not start audio.

## Validation

Seven screenshot cases: desktop 1280×720 and 1280×900, mobile 390×844 and 330×700, tablet 820×500, dark desktop and an empty day. All retain 24 hour labels, full Sleep content and no horizontal overflow or side-control/gap-label collisions. Example calendar records are fixtures, not the owner's private calendar.

Composition tests cover greeting, event-open/close reactions, calendar refresh success/failure, single operator instance, circular clock and no startup audio. Atlas/motion tests verify one request, nine animations, 16 look directions and reduced motion. Existing clock-layering and sound-consent tests pass. These UI tests make no source-data writes.

Preview screenshots: `/life-reset/time/tva-kit/device/index.html`. The previous before/after gallery remains a historical record of the earlier legibility fix.
