#!/bin/sh
# Renders scripts/og/og.html to the link-preview images in src/app (macOS, Google Chrome).
cd "$(dirname "$0")"
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$C" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --virtual-time-budget=6000 --allow-file-access-from-files --screenshot="$PWD/og.png" "file://$PWD/og.html" >/dev/null 2>&1
sips -s format jpeg -s formatOptions 88 og.png --out ../../src/app/opengraph-image.jpg >/dev/null
cp ../../src/app/opengraph-image.jpg ../../src/app/twitter-image.jpg
rm og.png
