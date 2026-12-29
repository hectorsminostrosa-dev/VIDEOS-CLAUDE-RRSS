#!/bin/bash
# Recorta, acelera y estabiliza los videos de la carpeta "orbe" de Drive. Uso: bash scripts/preparar-clips.sh <originales> [patrón de nombres]
S="$1"; O="$(dirname "$0")/../assets/video"; T=$(mktemp -d)
ENC="-an -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -g 15 -movflags +faststart"
H="scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080"; V="scale=560:800:force_original_aspect_ratio=increase:flags=lanczos,crop=560:800,unsharp=5:5:0.5"
# firme: nombre archivo inicio duración K (toma 1 de cada K cuadros) [filtro previo]
firme(){ ffmpeg -nostdin -v error -y -ss $3 -t $4 -i "$S/$2" -vf "fps=30,select='not(mod(n\,$5))',setpts=N/30/TB,${6:+$6,}$H" -r 30 $ENC "$O/$1.mp4"; echo "$1 ok"; }
# estable: nombre archivo inicio duración K formato(H|V) zoom
estable(){ local F="$H"; [ "$6" = V ] && F="$V"; ffmpeg -nostdin -v error -y -ss $3 -t $4 -i "$S/$2" -vf "fps=30,$F" -an -c:v libx264 -preset ultrafast -crf 8 "$T/$1.mp4"
  ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabdetect=shakiness=8:accuracy=15:stepsize=4:result=$T/$1.trf" -f null -
  ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabtransform=input=$T/$1.trf:smoothing=45:optzoom=1:zoom=$7:interpol=bicubic:crop=black,select='not(mod(n\,$5))',setpts=N/30/TB" -r 30 $ENC "$O/$1.mp4"; echo "$1 ok"; }
export -f firme estable; export S O T ENC H V
grep -E "^[a-z]+ (${2:-.*}) " <<'L' | xargs -P 4 -I{} bash -c '{}'
firme cordillera DJI_20260903121055_0010_D.MP4 20 15.6 3
firme personas-cerro DJI_20260903120619_0001_D.MP4 2.3 4.1 1
firme cenital-1 DJI_20260925102354_0012_D.MP4 18 3.6 1
firme cenital-2 DJI_20260925102437_0013_D.MP4 4 2.8 1
firme cenital-3 DJI_20260925102512_0014_D.MP4 18 3 1
firme industria DJI_20261022150228_0002_D.MP4 9.5 12 3
firme humedal-1 DJI_20261022150042_0001_D.MP4 26 6.6 2
firme salar-dron DJI_20260821144104_0002_D.MP4 2.2 8 2
estable loma DJI_20260903121012_0009_D.MP4 2.2 4.4 1 H 1
firme humedal-2 DJI_20261022150312_0003_D.MP4 24 6 2
firme salar-dron-2 DJI_20260821144104_0002_D.MP4 9.8 6.2 2
firme camioneta DJI_20260928142732_0004_D.MP4 9.6 7.8 2
firme plantines DJI_20260928144319_0005_D.MP4 1.6 3.6 1
firme cerro-plantado DJI_20260903121012_0009_D.MP4 11.6 3.2 1
firme arqueo-3 DJI_0213_00000916.mp4 0.9 2.9 1
estable arqueo-2 DJI_0188_00001483.mp4 11.6 3.4 1 H 1
firme arqueo-1 DJI_0184_00000000.mp4 14 4.6 2
firme industria-2 DJI_20261022150228_0002_D.MP4 24 10.2 2
firme orbe-camioneta DJI_20260928142820_0005_D.MP4 2.0 8.4 2
L
