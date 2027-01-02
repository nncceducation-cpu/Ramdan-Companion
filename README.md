# Ramadan & Prayer Times

A mobile-first prayer timetable and Quran reader. The entire web app, including fonts, the Madinah recording and the reading datasets, is in **dist/**. Serve that directory over HTTPS or on localhost. If serving the repository root, index.html opens dist/. No database, account or API credentials required.

## Using the app

- Tap the city to choose your location. Calgary and ISNA are examples until changed. Check the calculation method, local time zone and adjustments against your mosque. Unavailable polar times are not estimated. The Hijri calendar uses the device's Umm al-Qura implementation.
- Choose English, Arabic, Urdu, French, Turkish or Indonesian in the header. Quran text and explanatory materials retain their source languages. Use Reading Quran for print, Quran with Tafseer for Arabic commentary and English translation below the page.
- The monthly timetable toggles between Gregorian and Hijri (Umm al-Qura). Select a date to see that day's schedule. Imsak means the configured Fajr time with no added buffer.
- Tap Alerts to choose prayers and preview the default or a per-prayer override. Available choices include three calls to prayer, two beeps and no sound. Choose a vibration pattern where supported. Sound and browser notifications need an active page, permission and supported hardware. Import the optional calendar file for ordinary reminders outside the app. Regenerate it after changing location or preferences.
- The Qibla bearing uses true north. Optional compass alignment depends on device calibration and magnetic declination.
- Tap Quran to read in the Madinah 1441 AH Hafs layout or adjustable large type. Print uses the King Fahd Complex vector edition with the original page ornaments. Wide screens open to a two-page spread. Choose Single page to enlarge it, or Large text to change type size. Swipe right to advance, or press the left arrow. Search surahs, select a juz or enter a page. Tap words for English glosses, Arabic explanations and, when listed, a root and dictionary form. Arabic dictionary glosses describe the stem, which can have multiple senses. The reader offers verse-level Arabic commentary when word-specific notes are unavailable. Word glosses are aids, not a standalone translation. See [sources](CREDITS.md).
- Choose a Khitma start date and duration. Mark individual pages or a range. Preferences, saved words and reading progress stay in local browser storage. Clearing site data removes them.

## Development and checks

Use Node 22.14+ and run `node test.cjs` from the repo root. The shipped app works without installing packages. Run `npm ci` and `node build.mjs` to rebuild the bundled libraries, word alignments, metadata, fonts, icon subset and licence notices. The source of the interface is dist/app.js, dist/core.js, dist/style.css and dist/index.html. Increment the service worker cache version in dist/sw.js on each release.

To rebuild the print and dictionary assets after the main build, run `node fetch-print.cjs`, `node make-print.mjs` and `node make-lexicon.cjs` in order. Then run `node reader.cjs`. The build verifies page hashes against the Quran.ws manifest and checks each verse reference, printed word and tap center. Five word segmentation cases and two spellings in Yusuf are handled explicitly. The service worker precaches the text, lexicon and the first spread, then stores additional print packs when opened. Without a downloaded pack, the reader falls back to the text layout.

To refresh commentary, place the three Quranpedia files linked in CREDITS.md one level above the project as meanings.gz, tafsir-book-2003.gz and english.json, respectively. Run `node context.cjs` and repeat the checks. Review changed data, versions and usage terms before release.

Checks cover sequence and completeness, numeric bounds and scheduling logic. They do not establish scholarly review of the commentary, precision against a mosque timetable or physical sensor accuracy.
Run `node alerts.cjs` for simulated prayer notifications, calendar boundaries, language selection and the 604 Tafseer pages. Actual delivery and vibration require device tests. See [privacy and disclaimer](dist/privacy.html).
