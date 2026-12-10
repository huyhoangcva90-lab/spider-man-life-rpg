# Reliability review — 2026-12-11

The starting suite passed 173 domain tests. New reproductions exposed failures outside those checks: duplicate personal refresh requests, cache quota errors being treated as failed Notion reads, and invalid cached collection types reaching the views. These were reproduced before fixes.

Personal refreshes now share one in-flight read. A mutation revision or explicit force request queues a fresh pass after an older read, so request coalescing cannot discard the readback after a save. Cache writes are best-effort observations: failure preserves confirmed live data and reports that the offline copy was not updated. Invalid cached collection types and null entries are normalized. The dated Habit action journal remains mandatory before a write; if it cannot be stored, the app reports that no change was sent to Notion. A confirmed Habit save is tested with a full read-cache while its durable action journal still works.

Calendar sources now distinguish all-date Notion records from selected-date Google and expanded Routine events. Changing the selected date clears only the date-scoped snapshots before requesting replacements. A failed read for the new date cannot leave the previous date's scoped events in the view. Same-day refresh failures can retain last-known events with the existing unavailable-source message. Calendar status/event GET requests have a 25-second deadline.

Validation: 181 domain tests pass. Browser checks cover Quest accept/readback at 1280/390/330px; corrupted and unwritable read-cache at 1280/390px across Habit/Quest/Time/Battle; and a date change followed by Google/Routine failures. The latter checks that old-date events disappear. Fixtures issue no writes to personal Notion. No personal database schema, rewards or combat state was changed in this pass.

Highest-value next milestones:

1. Complete a server-validated Battle action → effect → state → log flow, with authoritative costs and idempotent resolution. The current web move buttons provide visual previews; the preview is not a completed Notion combat action.
2. Add a Notion-backed calendar create/edit path. Current source events open at their source, while newly created local/ICS events remain on the device. Those local writes should not be presented as Notion sync.
3. Connect Quest objective evidence and claim-once rewards to the real Focus/Task/Habit/Mission records. Existing formula/automation configuration must be read and reconciled before enabling claims.
4. Finish the approved illustrated art pack when generation is available. The 24-scene brief and mappings for 13 current Habits/39 default illustration groups are ready; no new Spider-Man images have been produced or installed.

These milestones are separate from the fixes above; this review does not mark the whole system complete or claim end-to-end production mutation testing.
