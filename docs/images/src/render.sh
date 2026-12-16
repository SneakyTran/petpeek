#!/bin/sh
# Render one README image with headless Edge (Git Bash on Windows).
# usage: sh render.sh page.html[#variant] out.png W H [t]   (t = transparent background)
# SCALE=1|2 (default 2). Then run: sh opt.sh out.png
#
#   sh render.sh banner.html banner.png 1280 420 && sh opt.sh banner.png
#   sh render.sh species.html species.png 1280 330 && sh opt.sh species.png
#   sh render.sh colours.html colours.png 1280 420 && sh opt.sh colours.png
#   sh render.sh furniture.html furniture.png 1280 330 && sh opt.sh furniture.png
#   for f in desktop stack sling dizzy menu furniture; do sh render.sh "feature.html#$f" "feat-$f.png" 400 280 && sh opt.sh "feat-$f.png"; done
#   SCALE=1 sh render.sh settings-shot.html settings.png 1000 1180 && sh opt.sh settings.png
# settings-shot.html = settings.html + stubbed window.settings (re-copy if settings.html changes).
# landing.png = 1440x900 screenshot of docs/site/index.html, scaled to 1200 px wide.
SRC=$(cd "$(dirname "$0")" && pwd -W)
EDGE=${EDGE:-"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"}
PROFILE=${EDGE_PROFILE:-"$(cygpath -w "${TMPDIR:-/tmp}")\\petpeek-edge"}
BG=""; [ "$5" = "t" ] && BG="--default-background-color=00000000"
"$EDGE" --headless --user-data-dir="$PROFILE" --no-first-run --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=${SCALE:-2} $BG --virtual-time-budget=6000 \
  --screenshot="$SRC/../$2" --window-size=$3,$4 "file:///$SRC/$1" 2>&1 | grep -i written
