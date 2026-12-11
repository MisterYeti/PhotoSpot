#!/bin/sh
# Rasterizes public/favicon.svg into the PNG icons required by iOS / the manifest (macOS only: uses qlmanage + sips).
set -e
cd "$(dirname "$0")/../public"
tmp=$(mktemp -d)
qlmanage -t -s 1024 -o "$tmp" favicon.svg >/dev/null 2>&1
src="$tmp/favicon.svg.png"
sips -z 512 512 "$src" --out icon-512.png >/dev/null
cp icon-512.png icon-512-maskable.png
sips -z 192 192 "$src" --out icon-192.png >/dev/null
sips -z 180 180 "$src" --out apple-touch-icon.png >/dev/null
rm -rf "$tmp"
echo "icons OK"
