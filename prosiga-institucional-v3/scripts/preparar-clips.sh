#!/bin/bash
# Recorta, acelera y estabiliza (vidstab, 2 pasadas) los videos de la carpeta "PROSIGA VIDEOS" de Drive: 1920x1080, 30 fps.
# Uso: bash scripts/preparar-clips.sh <carpeta con los originales>   (los temporales quedan en la carpeta temporal del sistema)
S="$1"; O="$(dirname "$0")/../assets/video"; T=$(mktemp -d)
ENC="-an -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p -g 15 -movflags +faststart"
FIT="scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080"
# K = toma 1 de cada K cuadros reales y los reproduce a 30 fps (25 fps con K=1: 1,2x; 30 fps con K=2: 2x)
# firme: nombre archivo inicio duración fps-origen K filtro-previo
firme(){ ffmpeg -nostdin -v error -y -ss $3 -t $4 -i "$S/$2" -vf "fps=$5,select='not(mod(n\,$6))',setpts=N/30/TB,${7:+$7,}$FIT" -r 30 $ENC "$O/$1.mp4"; echo "$1 ok"; }
# estable: nombre archivo inicio duración fps-origen K suavizado zoom
estable(){ ffmpeg -nostdin -v error -y -ss $3 -t $4 -i "$S/$2" -vf "fps=$5,$FIT" -an -c:v libx264 -preset ultrafast -crf 8 "$T/$1.mp4"
  ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabdetect=shakiness=9:accuracy=15:stepsize=4:result=$T/$1.trf" -f null -
  ffmpeg -nostdin -v error -y -i "$T/$1.mp4" -vf "vidstabtransform=input=$T/$1.trf:smoothing=$7:optzoom=1:zoom=$8:interpol=bicubic:crop=black,unsharp=5:5:0.5,select='not(mod(n\,$6))',setpts=N/30/TB" -r 30 $ENC "$O/$1.mp4"; echo "$1 ok"; }
export -f firme estable; export S O T ENC FIT
# segundo argumento opcional: solo las tomas cuyo nombre calce con ese patrón
grep -E "^[a-z]+ (${2:-.*}) " <<'L' | xargs -P 4 -I{} bash -c '{}'
firme plano 5310730_Architect_Location_3840x2160.mp4 5 3 25 1
firme plano-2 5310730_Architect_Location_3840x2160.mp4 26 2 25 1
firme subestacion 0_Background_Power_3840x2160.mp4 1.5 4 25 2
firme subestacion-2 0_Background_Power_3840x2160.mp4 10 4 25 2
firme inspectora 0_Adult_Blue_3840x2160.mp4 0.4 2.4 25 1
firme inspectora-2 0_Adult_Blue_3840x2160.mp4 7.5 4 25 2
firme eolica 6574070_Green_Energy_Charging_3840x2160.mp4 1 2 25 1 crop=2140:1204:0:700
firme solar 6674744_Pv_Panels_Bani_3840x2160.mov 0.5 3.4 30 2
firme solar-2 6674744_Pv_Panels_Bani_3840x2160.mov 7 2 30 1
firme ruta 6.3.MP4 5 4 30 2
firme ruta-2 6.3.MP4 16 3.4 30 2
firme ruta-3 6.4.MP4 1.5 3.5 30 2
firme costa WhatsApp_Video_2025-08-01_at_12.37.26.mp4 57 3.4 30 2
firme costa-2 WhatsApp_Video_2025-08-01_at_12.37.26.mp4 17 3.4 30 2
estable obrero 0_Construction_Worker_3840x2160.mp4 1 4 50 2 50 1
estable maquina WhatsApp_Video_2026-08-10_at_09.21.05.mp4 0.4 2.4 30 1 30 2
estable camioneta 3.4.MP4 0 2.55 30 1 60 1
estable camioneta-obra 3.5.MP4 0 4.2 30 2 60 1
estable camion 3.5.MP4 8 3 30 2 60 1
estable inspector 3.4.MP4 5.6 3 30 1 60 1
estable excavadora 3.5.MP4 20.6 4 30 2 60 1
estable excavadora-2 3.5.MP4 16 3 30 2 60 1
estable camionetas-aereo 3.5.MP4 43.4 3.4 30 1 60 1
estable valle 3.5.MP4 35 2.9 30 1 60 1
estable valle-2 3.5.MP4 27.6 2 30 1 60 1
estable valle-3 3.5.MP4 39.2 3 30 1 60 1
estable asfalto 6.6.mp4 6.2 2.6 30 1 60 2
estable asfalto-2 6.6.mp4 14.6 2.6 30 1 60 2
estable canal VID_20261020_084458893.mp4 0 2 30 1 60 1
firme fondo-ruta 6.3.MP4 9 2.6 30 1
firme fondo-eolica 6574070_Green_Energy_Charging_3840x2160.mp4 3 3 25 1 crop=2140:1204:0:700
firme fondo-torres 0_Background_Power_3840x2160.mp4 12.5 3 25 1
firme fondo-plano 5310730_Architect_Location_3840x2160.mp4 30 3 25 1
firme fondo-subestacion 0_Background_Power_3840x2160.mp4 5 3 25 1
estable canal-2 VID_20261020_084458893.mp4 3 1.6 30 1 60 1
L
