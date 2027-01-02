# Ramadan & Prayer Times | 2027 simulation report

Run on January 1, 2027 with Node 24.24.0 and the pinned dependencies. This is a simulation on a finite geographic sample, not certification by a mosque or a guarantee for every physical location.

## Calgary: local reference check

Source: [Calgary Islamic Centre SW](https://cicsw.ca/#Prayer-times), live Masjidal widget, Monthly Calendar, Gregorian January and February 2027. The separate WordPress monthly page served 2025 dates and was excluded. No March to December 2027 data were available through the live calendar. Compared the 59 daily rows in both browser tables, Athan columns only, plus sunrise. App: Calgary preset (51.0447, -114.0719), America/Edmonton, North America (ISNA), standard Asr, automatic high-latitude rule, no offsets. September or summer behavior cannot be inferred from this sample.

|Event|Exact days of 59|App minus mosque, min|Mean absolute difference, min|Exact days Feb 8 to 28 (of 21)|
|---|---:|---:|---:|---:|
|Fajr|30|-4 to +1|0.78|4|
|Sunrise|58|0 to +1|0.02|21|
|Dhuhr|0|+1|1.00|0|
|Asr|50|-1 to 0|0.15|20|
|Maghrib|0|-2 to -1|1.39|0|
|Isha|9|-1 to +10|4.53|9|

For February 8 through February 28, Fajr was 0 to 4 minutes early. Maghrib was one minute early on 14 days and two minutes early on 7 days. For this period the mosque listed Fajr 90 minutes before sunrise. Isha was 90 minutes after Maghrib on all 59 days. These observations are not a confirmed year-round policy. The app calculates from solar angles in ISNA mode. A single fixed adjustment cannot reproduce the calendar. If following this mosque, use its Athan times for fasting. The app now links to the mosque in Calgary.

## Simulation scope and results

Install using npm ci. Run the following commands individually from the project root.

- node test.cjs: 10,950 city-days across built-in presets, 604 plan lengths, basic offsets and adjacent prayers, all verses and gloss positions.
- node world.cjs: 7,329 directory entries and eight targeted locations, including date-line and polar sites. 226 country or territory codes, 369 time zone identifiers. All 365 days of 2027, 2,678,005 schedules. Zero civil noon date failures and zero adjacent time reversals. 21,537 schedules had at least one missing event. Of 212,773 calendar Ramadan location-days, 177 lacked a usable fasting interval. Missing times are not counted as correct predictions. Time zone assignments were within geo-tz/all boundaries for the tested coordinates by design. In 35 cases the older directory time zone gave a different January or July local time. Confirm local conventions in Settings. GPS coordinates outside the directory are approximate.
- node methods.cjs: all 12 methods, 7,337 sample entries, 31 days from February 7 to March 9 inclusive, 2,729,364 schedules. Checked ordering of available times, minute boundaries, local noon date, interval consistency and Umm al-Qura Isha intervals. Each method had 196 to 203 unavailable fasts. The comparison windows overlap the annual tests. These are internal checks, not independent mosque validation.
- node solar.cjs: independent Astronomy Engine 2.1.19 solar crossings versus the app's refined Adhan JS calculation, same sample and dates, sea level. Default ISNA angles of 15 degrees, sunrise and sunset at -50/60 degrees, one-minute Dhuhr adjustment, standard Asr shadow at solar transit. The reference uses the same prescribed night-fraction rule (9,400 Fajr comparisons used a night cap), so this tests implementation rather than the religious choice of rule. 196 unavailable fasting pairs excluded.

|Event|Comparable rows|Absolute difference over 1 minute|Largest absolute difference, minutes|
|---|---:|---:|---:|
|Fajr or end of Suhoor|227251|1|1.110|
|Sunrise|227251|1|1.163|
|Dhuhr|227447|0|0.510|
|Asr|227229|2|3.691|
|Maghrib or Iftar|227251|2|1.109|
|Isha|227251|1|1.465|

Maxima rounded up to 0.001 min. Asr had 22 additional unpaired results. The largest Asr difference occurred at Alert, Nunavut, March 1. Use local guidance for high latitudes. Actual horizon, refraction, elevation and the local prayer convention can change the observed or adopted time. See [NOAA calculation notes](https://www.gml.noaa.gov/grad/solcalc/calcdetails.html), [high latitude conventions](https://praytimes.org/docs/calculation) and [Ramadan calendars](https://www.islamic-relief.org.uk/giving/islamic-giving/ramadan/ramadan-timetable/).

## Direction and reader

- The world test compares 64,800 one-degree grid centers plus the 7,337 sample entries to an independent east/north vector projection to the same Kaaba coordinates. Maximum circular error below 0.000001 degree. At the exact Kaaba, antipode and geographic poles the app does not supply a unique direction. A physical compass can disagree due to magnetic declination, calibration or orientation.
- node build.mjs checks against Quran.ws and quran-meta verse totals. node reader.cjs simulates all 604 pages with JSDOM, checking 77,432 rendered word controls and every verse marker. It opens the last word on each page, records all pages read and checks bookmark storage, large type, the juz selector and a bilingual example. The simulation stubs dialog and layout APIs. Desktop and phone-width browser layouts were separately spot-checked. This is not a scholarly validation of every gloss. Arabic verse commentary is supplied where an individual word explanation is not available.
- On-device compass, background restrictions, notifications and audio delivery still require real phone testing. Browser audio needs an active page.
