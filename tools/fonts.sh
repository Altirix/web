#!/usr/bin/env bash
# Makes the Maple Mono Normal files in src/assets/fonts/. Run it from the repo root after a
# version change. Needs curl, unzip and Python with fonttools and brotli
# (pip install fonttools brotli).
#
# Source: Maple Mono Normal, the upstream build with the conventional glyph variants frozen on
# (a plain @ and &), SIL Open Font License 1.1 with no Reserved Font Name. Upright 400, 500 and
# 700 only: the italic uses cursive letters, which the site does not use.
#
# Writes woff2 for the pages and woff for the link-preview images (satori cannot read woff2).
# Kept: Latin, punctuation, currency signs, arrows and a few maths signs, the same ranges as
# Balance. Ligatures (calt, liga) are dropped so code and numbers show as typed.
set -euo pipefail

version='v7.9'
sha256='3197324b7e25d6bc3e77dc0d5978f19a6d649a3b2f4cb8308ac3c60cb911e43c'
out='src/assets/fonts'

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
curl -fsSL -o "$work/font.zip" \
  "https://github.com/subframe7536/maple-font/releases/download/$version/MapleMonoNormal-Woff2.zip"
echo "$sha256  $work/font.zip" | sha256sum -c --quiet
unzip -q "$work/font.zip" -d "$work"

unicodes='U+0020-007E,U+00A0-017F,U+0218-021B,U+02C6-02C7,U+02D8-02DD,U+2000-206F,U+20A0-20C0,'\
'U+2116,U+2122,U+2190-2195,U+21A9-21AA,U+2212,U+2215,U+2248,U+2260,U+2264-2265,U+FFFD'

mkdir -p "$out"
for pair in 400:Regular 500:Medium 700:Bold; do
  for flavor in woff2 woff; do
    pyftsubset "$work/MapleMonoNormal-${pair#*:}.ttf.woff2" --unicodes="$unicodes" \
      --layout-features='kern,ccmp,locl,mark,mkmk,tnum,case' --flavor="$flavor" \
      --output-file="$out/maple-mono-normal-${pair%%:*}.$flavor"
  done
done
cp "$work/LICENSE.txt" "$out/OFL-MapleMonoNormal.txt"
