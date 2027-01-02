# Android references for the three independent study websites

Checked on 2026-10-27 (Asia/Ho_Chi_Minh). This is a source inventory, not a claim that the websites have been implemented or that Android-only functionality works in a browser.

## Downloaded and checked locally

The XAPK manifest was read from each ZIP without executing or installing the application. Package and version below are confirmed by that manifest; signing certificate authenticity has not been independently verified.

| App | Package | Version | Version code | Local file | Bytes |
| --- | --- | --- | --- | --- | --- |
| HelloHabit | com.studio.hellohabit | 3.6.1 | 580 | tools/reference-apks/hellohabit-3.6.1.xapk | 62163939 |
| Life Reset: 66 Day Habit | build.designand.riselife | 6.6.2 | 26102312 | tools/reference-apks/life-reset-6.6.2.xapk | 125356476 |

SHA256:

- HelloHabit: `5221f280f94115312ed40898965e1066d922b51a3a6fcebad7a1ce5ac2261d82`
- Life Reset: `869bc0759db731ff4c229b53819c1577343749d345cf35815b8035c02732c61c`

Download sources (normal releases, not pages advertising modified/unlocked applications):

- [HelloHabit APKPure](https://apkpure.net/hellohabit/com.studio.hellohabit/download)
- [Life Reset APKPure](https://apkpure.net/rise-66-days-life-reset/build.designand.riselife/download)

Both live pages showed 2026-10-24 as their publication date. Search-engine snapshots returned older versions, so versions were confirmed by fetching the current pages and reading the downloaded manifests. These are the newest versions available from these sources when checked, not a guarantee about every Google Play rollout or region.

## Current official versions rechecked for the interactive samples

Live Google Play page data was checked again on 2026-10-27. The app version arrays identify HelloHabit **3.6.1**, Life Reset **6.6.2**, and Sectograph **5.45**. The Sectograph data includes `[[["5.45"]]]`; this resolves the earlier uncertainty from stale mirror pages.

The version-specific [Sectograph 5.45 APKPure page](https://apkpure.net/sectograph-day-time-planner/prox.lab.calclock/download/5.45) lists version code **286**, publication date **2026-10-15**, and a normal XAPK download. That binary has not been downloaded or its manifest checked locally. The three sample sites are interactive studies, not a claim of complete APK feature parity.

## Earlier Sectograph mirror check (superseded for latest-version selection)

- Package: `prox.lab.calclock`.
- [Live Uptodown download page](https://sectograph.en.uptodown.com/android/download) showed **5.44.1**, dated **2026-09-26**, file type APK, 9.19 MB.
- Listed SHA256: `4ebecd7f0e7430370e5756d946972dcfe9daa586c2898cc46572ccfc638c1364` (publisher-page value, not a locally computed file hash).
- Listed certificate signature: `d3abfaedabb805e39b1328fbe5ef2d01` (not independently verified).
- APKPure live page still offered 5.40; a search snapshot of Uptodown showed 5.43.1. Neither stale page should establish the latest version.
- The initial Google Play text extraction showed update date 2026-10-15 without a version number. The subsequent live page-data check above confirms **5.45**; Uptodown 5.44.1 is therefore behind the current official release.
- No Sectograph binary was downloaded during this check. Uptodown presents an interactive download verification flow.

## Primary product references

- [HelloHabit on Google Play](https://play.google.com/store/apps/details?id=com.studio.hellohabit&hl=en)
- [HelloHabit web application](https://app.hellohabit.com/track)
- [HelloHabit tutorials](https://app.hellohabit.com/account/tutorial)
- [Life Reset on Google Play](https://play.google.com/store/apps/details?id=build.designand.riselife&hl=en)
- [Life Reset official site](https://www.lifereset.com/)
- [Sectograph on Google Play](https://play.google.com/store/apps/details?id=prox.lab.calclock&hl=en)

The three study websites should have independent data and navigation. Existing Spider Battle/Notion integration is a separate scope. Browser support for background reminders, Android widgets, Health Connect, calendar permissions, subscriptions, and account synchronization must be assessed explicitly; source availability alone does not establish feature parity.

Downloaded reference packages stay in the ignored reference directory and are not committed or included in website deployment archives.
