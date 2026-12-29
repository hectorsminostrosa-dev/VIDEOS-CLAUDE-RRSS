#!/bin/bash
# Recorta, estabiliza (vidstab, 2 pasadas) y pasa a 1920x1080 / 30 fps los videos de la carpeta "PROSIGA VIDEOS" de Drive.
# Uso: bash scripts/preparar-clips.sh <carpeta con los originales>
S="$1"; O="$(dirname "$0")/../assets/video"; T=$(mktemp -d)
ENC="-an -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p -g 15 -movflags +faststart"
FIT="scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080"
# firme: nombre archivo inicio duración velocidad(setpts) filtro-previo
firme(){ ffmpeg -nostdin -v error -y -ss $3 -t $4 -i "$S/$2" -vf "${6:+$6,}$FIT,setpts=$5*(PTS-STARTPTS),fps=30" $ENC "$O/$1.mp4"; echo "$1 ok"; }
# estable: nombre archivo inicio duración suavizado zoom velocidad
estable(){ ffmpeg -nostdin -v error -y -ss $3 -t $4 -i "$S/$2" -vf "$FIT,fps=30" -an -c:v libx264 -preset ultrafast -crf 8 "$T/$1.mp4"
  ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabdetect=shakiness=9:accuracy=15:stepsize=4:result=$T/$1.trf" -f null -
  ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabtransform=input=$T/$1.trf:smoothing=$5:optzoom=1:zoom=$6:interpol=bicubic:crop=black,unsharp=5:5:0.5${7:+,$7}" $ENC "$O/$1.mp4"; echo "$1 ok"; }
export -f firme estable; export S O T ENC FIT
xargs -P 4 -I{} bash -c '{}' <<'L'
firme plano 5310730_Architect_Location_3840x2160.mp4 5 3.4 1.2
firme subestacion 0_Background_Power_3840x2160.mp4 1.5 2.6 1.2
firme inspectora 0_Adult_Blue_3840x2160.mp4 0.4 2.6 1.2
firme eolica 6574070_Green_Energy_Charging_3840x2160.mp4 1 2.6 1.2 crop=2140:1204:0:700
firme solar 6674744_Pv_Panels_Bani_3840x2160.mov 0.5 3 1
firme ruta 6.3.MP4 5 3.4 1
firme costa WhatsApp_Video_2025-08-01_at_12.37.26.mp4 57 3 1
estable obrero 0_Construction_Worker_3840x2160.mp4 1 3 30 1
estable maquina WhatsApp_Video_2026-08-10_at_09.21.05.mp4 0.4 3 30 2
estable camioneta 3.4.MP4 0 2.55 60 1
estable camioneta-obra 3.5.MP4 0 4.4 60 1
estable inspector 3.4.MP4 5.6 3.2 60 1
estable excavadora 3.5.MP4 20.6 3.6 60 1
estable camionetas-aereo 3.5.MP4 43.4 3.4 60 1
estable valle 3.5.MP4 35 2.9 60 1
estable asfalto 6.6.mp4 6.2 3.6 60 2
estable canal VID_20261020_084458893.mp4 0 2 60 1
L
rm -rf "$T"
