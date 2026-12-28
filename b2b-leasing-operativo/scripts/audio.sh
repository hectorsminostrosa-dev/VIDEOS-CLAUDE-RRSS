#!/bin/bash
# Mezcla final: voz (sin editar, entra a los 0,35 s) + sonidos. Uso: bash scripts/audio.sh <salida.wav>
cd "$(dirname "$0")/.."; A=assets/sfx; T=25.6
# archivo inicio_recorte volumen momentos...
F=(); X=""; M="[0:a]"; n=1; I=(-i assets/voz.wav)
pon(){ local f=$1 ss=$2 v=$3 d=$4; shift 4; for t in "$@"; do I+=(-ss $ss -t $d -i $A/$f); ms=$(python3 -c "print(int($t*1000))"); X+="[$n:a]aresample=48000,aformat=channel_layouts=stereo,volume=$v,afade=t=out:st=$(python3 -c "print($d-.12)"):d=0.12,adelay=$ms|$ms[s$n];"; M+="[s$n]"; n=$((n+1)); done; }
pon whoosh.mp3 1.25 .40 1.15 4.34 14.18 18.48
pon click.wav 0.10 0.30 0.36 13.42 14.04 21.32
pon pop.wav 0 0.32 0.55 6.90 16.55 17.45
pon data.wav 0.05 .30 1.2 9.37
ffmpeg -v error -y "${I[@]}" -filter_complex "[0:a]aresample=48000,aformat=channel_layouts=stereo,adelay=350|350[v];${X}[v]${M#\[0:a\]}amix=inputs=$n:normalize=0,alimiter=limit=.84:level=0,apad=whole_dur=$T,atrim=0:$T[o]" -map "[o]" -c:a pcm_s16le "${1:-assets/mezcla.wav}"
