#!/bin/bash
# Pone una canción bajo la voz sin recodificar la imagen. Uso: bash scripts/musica.sh video.mp4 cancion.mp3 salida.mp4 [dB bajo la voz=18] [segundos de cierre sin voz=2.5]
set -e; V=$1; M=$2; O=$3; B=${4:-18}; C=${5:-2.5}
lufs(){ ffmpeg -nostdin -hide_banner "$@" -f null - 2>&1 | awk '/Summary/{s=1} s&&/I:/{print $2; exit}'; }
D=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$V" | tr -d ,)
P="atrim=0:$D,aresample=48000,aformat=channel_layouts=stereo,acompressor=threshold=-24dB:ratio=2:attack=20:release=250,equalizer=f=2500:t=q:w=1:g=-3"
LV=$(lufs -i "$V" -vn -af ebur128); LM=$(lufs -i "$M" -af "$P,ebur128")
G=$(python3 -c "print(round($LV-$B-($LM),2))"); X=$(python3 -c "print($D-$C)"); F=$(python3 -c "print($D-1.4)")
echo "voz $LV LUFS | canción $LM LUFS | ajuste $G dB | duración $D s"
# en la tarjeta de cierre (sin voz) la música sube 7 dB de a poco y sale con fade
ffmpeg -nostdin -v error -y -i "$V" -i "$M" -filter_complex "[1:a]$P,volume=${G}dB,volume='pow(10,7/20*clip((t-$X)/0.8,0,1))':eval=frame,afade=in:d=0.6,afade=out:st=$F:d=1.4[m];[0:a]aresample=48000,aformat=channel_layouts=stereo[v];[v][m]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.84:level=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O"
