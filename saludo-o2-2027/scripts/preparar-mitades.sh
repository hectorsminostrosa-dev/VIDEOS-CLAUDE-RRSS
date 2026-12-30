#!/bin/bash
# Tomas largas para las mitades de la intro y el cierre (1080x1040). Uso: bash scripts/preparar-mitades.sh <originales PROSIGA> <originales ORBE>
O="$(dirname "$0")/../assets/video"; F="scale=1080:1040:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1040"; E="-an -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -g 15 -movflags +faststart"
ffmpeg -nostdin -v error -y -ss 57 -t 5 -i "$1/WhatsApp_Video_2025-08-01_at_12.37.26.mp4" -vf "fps=30,$F" $E $O/m-ip.mp4 &
ffmpeg -nostdin -v error -y -ss 20 -t 10 -i "$2/DJI_20260903121055_0010_D.MP4" -vf "fps=30,select='not(mod(n\,2))',setpts=N/30/TB,$F" -r 30 $E $O/m-ig.mp4 &
ffmpeg -nostdin -v error -y -ss 1 -t 11 -i "$1/0_Background_Power_3840x2160.mp4" -vf "fps=25,setpts=N/30/TB,$F" -r 30 $E $O/m-op.mp4 &
ffmpeg -nostdin -v error -y -ss 2.2 -t 9.2 -i "$2/DJI_20260821144104_0002_D.MP4" -vf "fps=30,$F" $E $O/m-og.mp4 & wait
