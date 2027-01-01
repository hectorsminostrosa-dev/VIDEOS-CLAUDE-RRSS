# Cámara lenta (60 % de velocidad) con cuadros intermedios a 60 fps, y mezcla de voz y música.
$env:Path = "D:\herramientas\ffmpeg\bin;" + $env:Path
$P = Split-Path $PSScriptRoot
$O = "D:\Centro\psi fran"
# nombre, archivo, desde (s del clip), dura (s del clip)
$L = @(
  @("1-saludar", "SALUDAR", "1.05", "5.65"),
  @("2-moverse", "CONVERSAR MOVERSE", "8.3", "4.6"),
  @("3-tocar", "TOCAR DARLE FORMA", "3", "4.3"),
  @("4-jugando", "JUGANDO", "19.1", "4.4"),
  @("5-llorar", "LLORAR", "4.6", "5.7"),
  @("6-livianos", "LLORAR", "15.6", "2.9"),
  @("7-abrazo", "ABRAZO", "0.9", "5.0")
)
# minterpolate usa un solo núcleo: se procesan todos a la vez
$jobs = foreach ($c in $L) {
  Start-Job -ArgumentList $P, $O, $c[0], $c[1], $c[2], $c[3], $env:Path -ScriptBlock {
    param($P, $O, $n, $f, $ss, $t, $path); $env:Path = $path
    ffmpeg -v error -y -ss $ss -t $t -i "$O\$f.mp4" -an -vf "minterpolate=fps=100:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,setpts=PTS/0.6,fps=60,format=yuv420p" -c:v libx264 -crf 14 -preset fast -g 30 "$P\assets\video\$n.mp4"
    "$n $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$P\assets\video\$n.mp4")"
  }
}
$jobs | Wait-Job | Receive-Job