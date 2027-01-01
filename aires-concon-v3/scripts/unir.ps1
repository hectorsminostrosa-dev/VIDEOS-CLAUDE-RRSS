# v3 = video del PPT (v2) + disolución cruzada de 1 s + video "Mall Plaza Concon" con su audio.
# El video del PPT se corta en 170,5 s, justo antes de su fundido final a blanco; la disolución va de 169,5 a 170,5 s.
# Uso (desde la carpeta aires-concon-v3): powershell -ExecutionPolicy Bypass -File scripts\unir.ps1
$env:Path = "D:\herramientas\ffmpeg\bin;" + $env:Path
$ppt  = "..\aires-concon-v2\aires-concon-v2.mp4"
$clip = "assets\video\mall-plaza-concon.mp4"
$OFF  = 169.5   # inicio de la disolución
$DUR  = 1.0     # duración de la disolución
$fc = "[0:v]trim=0:$($OFF + $DUR),setpts=PTS-STARTPTS,fps=60,format=yuv420p,settb=AVTB[a];" +
      "[1:v]scale=1920:1080:flags=lanczos,setsar=1,fps=60,format=yuv420p,setpts=PTS-STARTPTS,settb=AVTB[b];" +
      "[a][b]xfade=transition=fade:duration=$($DUR):offset=$OFF[v];" +
      "[0:a]atrim=0:$OFF,asetpts=PTS-STARTPTS,aresample=48000[sa];" +
      "[1:a]aresample=48000,asetpts=PTS-STARTPTS[ca];" +
      "[sa][ca]concat=n=2:v=0:a=1[aud]"
ffmpeg -v error -stats -y -i $ppt -i $clip -filter_complex $fc -map "[v]" -map "[aud]" `
  -c:v libx264 -preset medium -crf 18 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart aires-concon-v3.mp4
