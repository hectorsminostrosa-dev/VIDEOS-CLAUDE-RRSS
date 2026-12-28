#!/bin/bash
# Une los cuadros con la mezcla de audio. Uso: bash scripts/unir.sh <carpeta de cuadros> <salida.mp4>
cd "$(dirname "$0")/.."; ffmpeg -nostdin -v error -y -framerate 60 -i "$1/f_%05d.jpg" -i assets/mezcla.wav -vf "scale=1080:1920:out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -t 29.6 -movflags +faststart "$2"
