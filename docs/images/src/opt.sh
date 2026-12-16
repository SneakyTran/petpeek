#!/bin/sh
# Shrink a rendered PNG to a 256-colour palette in place (needs ffmpeg). usage: sh opt.sh name.png
cd "$(dirname "$0")/.." || exit 1
ffmpeg -v error -y -i "$1" -filter_complex "[0:v]split[a][b];[a]palettegen=max_colors=256:reserve_transparent=1:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:alpha_threshold=128" -pix_fmt pal8 "tmp_$1" && mv "tmp_$1" "$1"
ls -l "$1" | awk '{print $5, $9}'
