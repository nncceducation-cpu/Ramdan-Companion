# Ramdan Companion 1.0 mobile release candidate

Run npm ci in mobile, then node prepare.mjs android ios. The script copies the bundled reader and prayer app from ../dist and generates disposable native projects. The proposed identifier is ca.nncceducation.ramdancompanion. Verify availability and ownership before registration. No production signing credentials are in this repository.

Before using the manual Codemagic workflows, configure an App Store distribution certificate and matching profile, and an app-specific Android upload keystore with the reference ramdan_upload_keystore. Workflows produce artifacts only. Confirm the account agreements, store configuration and all declarations with the owner. The hosted preview is private. Use a publicly accessible privacy URL for the stores, such as a published copy of dist/privacy.html.

On real phones, check the audio stop control, orientation permissions, location denial and manual city selection. With notifications allowed, verify the ten-day queue is replaced on location, schedule or language changes and cleared when disabled. Confirm the foreground audio, short alerts and haptics in normal, silent and locked states. Operating-system reminders may be delayed by battery restrictions. No guarantee of locked-screen Athan playback.

## Listing draft
Ramdan Companion

Prayer times, Qibla direction, Madinah Quran and a personal Khitma plan.

Choose your city and prayer calculation method. View Gregorian and Hijri timetables with Ramadan Imsak and Iftar. Read the Madinah Mushaf or explore Arabic commentary, English verse translations and word roots where listed. Save pages and follow a personal reading plan. Choose a prayer alert for each prayer. Full recordings and custom vibration require the app to be active. Check local prayer and fasting times with your mosque.
