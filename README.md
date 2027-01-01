# Ramdan Companion

A mobile-first prayer timetable and Quran reader. The entire web app, including fonts, the Madinah recording and the reading datasets, is in **dist/**. Serve that directory over HTTPS or on localhost. If serving the repository root, index.html opens dist/. No database, account or API credentials required.

## Using the app

- Tap the city to choose your location. Calgary and ISNA are examples until changed. Check the calculation method, local time zone and adjustments against your mosque. Unavailable polar times are not estimated. The Hijri calendar uses the device's Umm al-Qura implementation.
- Tap Adhan to choose prayers and play a preview. Sound and browser notifications need an active page, permission and supported hardware. Import the optional calendar file for ordinary reminders outside the app. Regenerate it after changing location or preferences.
- The Qibla bearing uses true north. Optional compass alignment depends on device calibration and magnetic declination.
- Tap Quran to read in the Madinah 1441 AH Hafs layout or adjustable large type. This is a digital reconstruction, not page scans. Search surahs, select a juz or enter a page. Tap words for English glosses and Arabic study notes. The reader offers verse-level Arabic commentary when word-specific notes are unavailable. Word glosses are aids, not a standalone translation. See [sources](CREDITS.md).
- Choose a Khitma start date and duration. Mark individual pages or a range. Preferences, saved words and reading progress stay in local browser storage. Clearing site data removes them.

## Development and checks

Use Node 22.14+ and run `node test.cjs` from the repo root. The shipped app works without installing packages. Run `npm ci` and `node build.mjs` to rebuild the bundled libraries, word alignments, metadata, fonts, icon subset and licence notices. The source of the interface is dist/app.js, dist/core.js, dist/style.css and dist/index.html. Increment the service worker cache version in dist/sw.js on each release.

To refresh commentary, place the three Quranpedia files linked in CREDITS.md one level above the project as meanings.gz, tafsir-book-2003.gz and english.json, respectively. Run `node context.cjs` and repeat the checks. Review changed data, versions and usage terms before release.

Checks cover sequence and completeness, numeric bounds and scheduling logic. They do not establish scholarly review of the commentary, precision against a mosque timetable or physical sensor accuracy.
