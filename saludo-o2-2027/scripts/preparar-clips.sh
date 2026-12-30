#!/bin/bash
# Inserts verticales (1080x1920, 30 fps) desde el material original de los videos institucionales de PROSIGA y ORBE.
# Uso: bash scripts/preparar-clips.sh <video de Pablo> <originales PROSIGA> <originales ORBE> [patrón]
V="$1"; P="$2"; G="$3"; O="$(dirname "$0")/../assets/video"; T=$(mktemp -d)
ENC="-an -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -g 15 -movflags +faststart"
# clip: nombre carpeta(P|G) archivo inicio duración K posición-horizontal(0 a 1) estabilizar(0|1)
clip(){ local D="$P"; [ $2 = G ] && D="$G"; local C="crop=trunc(ih*9/16/2)*2:ih:(iw-ow)*$7:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.4"
  if [ $8 = 1 ]; then ffmpeg -nostdin -v error -y -ss $4 -t $5 -i "$D/$3" -vf "fps=30,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080" -an -c:v libx264 -preset ultrafast -crf 8 "$T/$1.mp4"
    ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabdetect=shakiness=8:accuracy=15:stepsize=4:result=$T/$1.trf" -f null -
    ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabtransform=input=$T/$1.trf:smoothing=45:optzoom=1:zoom=1:interpol=bicubic:crop=black,select='not(mod(n\,$6))',setpts=N/30/TB,$C" -r 30 $ENC "$O/$1.mp4"
  else ffmpeg -nostdin -v error -y -ss $4 -t $5 -i "$D/$3" -vf "fps=30,select='not(mod(n\,$6))',setpts=N/30/TB,$C" -r 30 $ENC "$O/$1.mp4"; fi; echo "$1 ok"; }
export -f clip; export P G O T ENC
grep -E "^clip (${4:-.*}) " <<'L' | xargs -P 4 -I{} bash -c '{}'
clip p-subestacion P 0_Background_Power_3840x2160.mp4 1.5 6 2 0.62 0
clip p-inspectora P 0_Adult_Blue_3840x2160.mp4 0.4 5 2 0.45 0
clip p-eolica P 6574070_Green_Energy_Charging_3840x2160.mp4 1 4 2 0.3 0
clip p-ruta P 6.3.MP4 5 6 2 0.45 0
clip p-asfalto P 6.6.mp4 6.2 3 1 0.35 1
clip p-camioneta P 3.4.MP4 0 2.5 1 0.12 1
clip p-costa P WhatsApp_Video_2025-08-01_at_12.37.26.mp4 17 6 2 0.5 0
clip p-plano P 5310730_Architect_Location_3840x2160.mp4 5 3 1 0.5 0
clip p-solar P 6674744_Pv_Panels_Bani_3840x2160.mov 0.5 5 2 0.4 0
clip g-cordillera G DJI_20260903121055_0010_D.MP4 20 9 3 0.42 0
clip g-salar G DJI_20260821144104_0002_D.MP4 2.2 7 2 0.25 0
clip g-humedal G DJI_20261022150042_0001_D.MP4 26 7 2 0.5 0
clip g-plantines G DJI_20260928144319_0005_D.MP4 1.6 5 1 0.5 0
clip g-camioneta G DJI_20260928142820_0005_D.MP4 2.0 9 2 0.42 0
clip g-industria G DJI_20261022150228_0002_D.MP4 9.5 9 3 0.2 0
clip g-cerro G DJI_20260903120619_0001_D.MP4 2.8 5 1 0.35 0
clip g-muestreo G WhatsApp_Video_2026_04_30_at_13.54.28.mp4 0.2 3 1 0.5 0
L
[ -z "$4" ] && ffmpeg -nostdin -v error -y -i "$V" -vf "fps=30" -r 30 -an -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p -g 15 -movflags +faststart "$O/pablo.mp4" && ffmpeg -nostdin -v error -y -i "$V" -vn -ar 48000 "$O/../voz.wav" && echo pablo ok
