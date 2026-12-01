#!/bin/sh
# Makes the notification sounds from the site's own adhan recording
# (/media/adhan/aaqib-azeez.mp3 — Aaqib Azeez, Atcovi, CC BY-SA 4.0, Wikimedia Commons;
#  credit is shown on /today/ and must also appear in the store listing / About text).
# Run from app/:  npm run sounds   (needs ffmpeg). Run it after `npx cap add android`.
#
#   iOS     → www/adhan.caf  : first 29 s with a 2 s fade (iOS plays at most 30 s,
#                              otherwise it silently falls back to the default sound).
#                              `npx cap sync ios` copies www/ into the app bundle.
#   Android → android/app/src/main/res/raw/adhan.mp3 : the full recording
#                              (channel "adhan-v1" in bridge/amn-native.js).
#   Android small icon → res/drawable/ic_stat_amn.png (white silhouette from /icons/monochrome-192.png)
#
# Fajr never uses this file (the recording has no «الصلاة خير من النوم»); see bridge/amn-native.js.
set -e
cd "$(dirname "$0")/.."
SRC=../media/adhan/aaqib-azeez.mp3
[ -f "$SRC" ] || { echo "missing $SRC"; exit 1; }

ffmpeg -y -loglevel error -i "$SRC" -t 29 -af "afade=t=out:st=27:d=2" -ac 1 -ar 22050 -c:a adpcm_ima_qt -f caf www/adhan.caf
echo "iOS sound:     www/adhan.caf ($(wc -c < www/adhan.caf) bytes)"

if [ -d android/app/src/main/res ]; then
  mkdir -p android/app/src/main/res/raw android/app/src/main/res/drawable
  cp "$SRC" android/app/src/main/res/raw/adhan.mp3
  cp ../icons/monochrome-192.png android/app/src/main/res/drawable/ic_stat_amn.png
  echo "Android sound: android/app/src/main/res/raw/adhan.mp3"
  echo "Android icon:  android/app/src/main/res/drawable/ic_stat_amn.png"
else
  echo "android/ not created yet — run 'npx cap add android' first, then this script again."
fi
