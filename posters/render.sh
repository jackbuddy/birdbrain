#!/bin/sh
# Render a preview PNG of each poster: sh posters/render.sh [numbers...]
cd "$(dirname "$0")"
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p previews
for n in ${@:-1 2 3 4 5 6 7 8 9 10 11 12 13}; do
  "$C" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=816,1056 \
    --virtual-time-budget=6000 --allow-file-access-from-files \
    --screenshot="$PWD/previews/poster-$(printf %02d $n).png" "file://$PWD/posters.html?p=$n" >/dev/null 2>&1
done
