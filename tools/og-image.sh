#!/bin/bash
# Renders tools/og-image.html → assets/og-image.png (1200x630) for link previews.
cd "$(dirname "$0")/.."
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --allow-file-access-from-files --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=4000 --screenshot="$PWD/assets/og-image.png" "file://$PWD/tools/og-image.html" 2>/dev/null
sips -g pixelWidth -g pixelHeight assets/og-image.png | tail -2
sips -s format jpeg -s formatOptions 88 assets/og-image.png --out assets/og-image.jpg >/dev/null && rm assets/og-image.png
