# Sectograph 5.45: evidence for the web reconstruction

Checked 2026-10-27. Research only; no site code was changed by this audit. The APK was inspected as ZIP/binary resources and was never installed or executed.

## Package verification

- Package: `prox.lab.calclock`, version **5.45**, version code **286**.
- Both the outer XAPK manifest and decoded base APK AndroidManifest agree. Minimum SDK 29; target SDK 36.
- Local archive: `tools/reference-apks/sectograph-5.45.xapk` (ignored), **9,725,965 bytes**.
- SHA256: `43a562817dc8e996474a5e5d5c933117db247661f865f8223f33c016672b29fd`.
- [Version-specific APKPure page](https://apkpure.net/sectograph-day-time-planner/prox.lab.calclock/download/5.45), normal XAPK download, version code 286. Generic mirror download pages can be stale.
- [Official Google Play page](https://play.google.com/store/apps/details?id=prox.lab.calclock&hl=en).
- Extracted package: `tools/reference-apks/extracted-sectograph-5.45/` (ignored).

No independent signing-certificate verification was performed. A correct package/version in a manifest is not proof of signature authenticity.

## Visual evidence

Twelve Google Play image references were downloaded to `output/app-studies/reference/sectograph/` (ignored). Exact source URLs are in `image-sources.json`; the live listing snapshot is `google-play.html`.

| Local image | Confirmed visual evidence |
| --- | --- |
| play-01.png | Marketing illustration, not an app screen |
| play-02.png | Android home-screen circular widget |
| play-03.png | Light mobile main screen and color picker preview |
| play-04.png | Selected-event circular countdown detail and miniature daily radial charts |
| play-05.png | Older full-screen recurrence editor and repeat bottom sheet |
| play-06.png | Month grid with miniature radial charts and colored agenda blocks |
| play-07.png | Time-grid day view with side-by-side overlapping events |
| play-08.png | Dark mobile main screen |
| play-09.png | Light landscape/tablet layout: dial left, date/agenda right |
| play-10.png | Landscape selected-event countdown/detail |
| play-11.png | Circular Wear OS view with colored sectors |
| play-12.png | Circular Wear OS monochrome view |

**Important limit:** the example dates printed in these marketing screenshots are April 2024. They are official visual references currently carried by the listing, but are not proof that every screen is identical in runtime 5.45. Where current APK layout resources differ, prefer the current resource structure and mark the unresolved runtime detail.

## Layout direction supported by the references and 5.45 resources

The previous study-site dashboard is visibly unlike the Android main screen. Replace its desktop sidebar, generous dashboard title/eyebrow, card containers, date toolbar above the clock, and bottom mobile navigation.

The app uses a compact Material toolbar with hamburger navigation, title, refresh/integration/overflow actions. The main phone screen is dial-first. A small selected-date caption sits in the upper left; the calendar action is a blue circular button in the upper right. Left/right actions flank the dial. Hour-range selection sits at its lower left, and the return-to-current-time action at lower right. Beneath the dial is a date row with circular previous/next-day buttons and a centered date plus weekday. A compact event list fills the remaining height; each row has a colored initial/icon circle, title, duration/start/end time, and an overflow control. A circular add button floats at bottom right.

Landscape layout uses the same controls: dial on the left, selected-day header and agenda on the right. It is not a desktop dashboard with a permanently open left sidebar.

Current `activity_main.xml` confirms that structure. Resource dimensions include 50dp calendar/day buttons, a 40dp hour-range button, and an 18sp date / 14sp weekday pair. There is a sliding/drag handle above the day selector and a motion-layout host for the dial/agenda relationship.

Actual APK resource colors include:

- `colorPrimary`: `#54A9F1` (current APK, rather than the older promotional screenshot's shade of blue).
- `colorText_WT`: `#202020`; secondary light text `#8F8F8F`.
- Dark primary/background-related resource `colorPrimary_BT`: `#1C1E1F`; dark foreground `#E6E6E6`.

The APK bundles regular Roboto and custom hour-label variants. Web implementation should use a properly licensed Roboto source, rather than assume every extracted font file is cleared for redistribution.

## Dial semantics confirmed by the bundled help

The standard 12-hour view is a **rolling time window**, not a fixed AM/PM selection. Bundled help identifies a boundary behind the hour hand, normally two hours in 12-hour mode; shorter hour ranges reduce that past interval proportionally. Another help passage describes upcoming events up to twelve hours ahead. Those descriptions alone do not settle the exact collision/cutoff algorithm, so do not invent a precise boundary behavior and describe it as runtime-verified.

The current resource layout exposes hour ranges **1, 2, 4, 6, 12, 24**. Long press reveals choices; the help also describes pinching to change the range. Dragging the hour hand scrubs the displayed time. The add action can use that indicated time, and reset returns to the current time.

The clock has distinct hour and optional minute hands, a time-boundary marker, event sectors, free-interval arcs with duration text, central time/date/weekday, zero-duration event lines, outer-edge all-day events, and adjustable long-event flags. The 24-hour mode can additionally select a complete calendar day rather than a rolling period; the current layout includes a toggle beside the hour-range button.

The current study implementation lacks most of those elements, uses a fixed AM/PM half-day toggle, shortens event names to two words, and makes all colored sectors enter a generic modal. It therefore cannot be called an exact clone.

## Navigation, editing, and configuration

The current drawer resource groups calendar selection, settings, widget theme management, help, support, and app information, with a PRO footer. It does not use bottom tabs for clock/month/settings.

The older screenshot shows a full-screen editor; **5.45 layout resources show an integrated, expandable event-editor sheet**, with close/save/delete actions, a large name field, an all-day switch, separate start and end dates/times, a duration control, and a live dial preview. Current accessibility strings distinguish collapsing/expanding that sheet, showing the draft on the dial, and handling unsaved changes. A single date plus same-day-only time restriction in the old prototype is not equivalent.

The editor resources include calendar selection, event details, reminders, and recurrence controls. Month view is not just a numbered day grid: each day carries a miniature pie chart, with an agenda/time-grid section below. Day view includes parallel columns for overlaps.

The 5.45 settings strings cover numbering formats, noon-at-top rotation, hour/minute hands and graduation scales, sector opacity and rounded corners, overlap rendering, free-interval arcs, central area, event-list behavior, displayed past-event duration, default new-event duration, calendar/editor choice, language, calendar visibility, Outlook read-only account behavior/category colors, widget themes, backup/import, and Wear OS appearance. These settings require real effects when exposed on the web; inert switches must not imply equivalence.

## Reusable local evidence

`output/app-studies/reference/sectograph/analyze_apk.py` is a small read-only parser for Android string pools, simple table resources, and binary XML. Its generated files include:

- `AndroidManifest.xml.txt` — decoded base-manifest version/package/SDK facts.
- `resources-strings-en-vi.json` — English/default and Vietnamese functional labels/help.
- `resources-strings.json` — all simple resources, including colors and resource-name references.
- `res_layout_activity_main.xml.txt`, landscape variant, navigation layout, editor-container layout, current editor layout, and drawer-menu layout.

Help keys of special relevance are `faq_page_2`, `manual_page_4`, `manual_page_5`, `manual_page_6`, `manual_page_8`, `manual_page_8_2`, `manual_page_9`, and `activity_full_calendar_day_snackbar`. These are evidence for implementation behavior, not permission to publish the app's full help text or paid content.

Remaining verification gap: no Android runtime/emulator session was available in this audit, and no Google/Outlook account was connected. Full behavioral or pixel equivalence remains unverified until the actual 5.45 screens and transitions are observed at a known viewport/theme.
