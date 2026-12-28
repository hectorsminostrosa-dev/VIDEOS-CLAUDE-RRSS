#!/bin/bash
# Mezcla: voz nivelada + 9 sonidos del pack. Uso: bash scripts/mezcla.sh  -> assets/mezcla.wav (29,6 s)
cd "$(dirname "$0")/.."; X=assets/sfx
# instante visual menos el silencio inicial de cada archivo (click 0,11 · data 0,05 · whoosh: pico 0,37 s después)
E=("whoosh.mp3 5.35 1.25 1.15 0.34" "pop.wav 4.02 0 0.55 0.30" "pop.wav 8.08 0 0.55 0.30" "data.wav 11.12 0 1.25 0.28" "click.wav 15.93 0 0.5 0.32" "click.wav 16.91 0 0.5 0.32" "whoosh.mp3 17.45 1.25 1.15 0.34" "pop.wav 25.38 0 0.55 0.30" "click.wav 26.95 0 0.5 0.34")
IN=(-i assets/voz-cruda.wav); F="[0:a]highpass=f=70,acompressor=threshold=-22dB:ratio=2.2:attack=8:release=140:makeup=1,loudnorm=I=-15.5:TP=-1.5:LRA=7,aresample=48000,apad=whole_dur=29.6[v];"; M="[v]"; i=1
for e in "${E[@]}"; do set -- $e; IN+=(-ss $3 -t $4 -i $X/$1); ms=$(python3 -c "print(int($2*1000+33))"); F+="[$i:a]aresample=48000,aformat=channel_layouts=mono,volume=$5,afade=out:st=$(python3 -c "print(max(0,$4-0.12))"):d=0.12,adelay=$ms[s$i];"; M+="[s$i]"; i=$((i+1)); done
ffmpeg -v error -y "${IN[@]}" -filter_complex "$F${M}amix=inputs=$i:normalize=0:duration=first,alimiter=limit=0.84:level=0,atrim=0:29.6,aformat=channel_layouts=stereo[o]" -map "[o]" -ar 48000 assets/mezcla.wav
ffmpeg -hide_banner -i assets/mezcla.wav -af ebur128=peak=true -f null - 2>&1 | grep -A14 Summary | grep -E "I:|Peak:"; ffprobe -v error -show_entries format=duration -of csv=p=0 assets/mezcla.wav
