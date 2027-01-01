# "Infinity Love" (Luminewave) unos 18 dB bajo la voz; sube cuando la voz termina (52,4 s). Su golpe final cae en el outro (54,4 s).
$env:Path = "D:\herramientas\ffmpeg\bin;" + $env:Path
$P = Split-Path $PSScriptRoot
$vol = "if(lt(t,52.4),0.17,if(lt(t,53.8),0.17+0.17*(t-52.4)/1.4,if(lt(t,54.6),0.34,if(lt(t,55.6),0.34+0.41*(t-54.6),0.75))))"
ffmpeg -v error -y -ss 15.9 -i "$P\_transcript\infinity-love.mp3" -t 60.4 -af "acompressor=threshold=-24dB:ratio=2:attack=30:release=400,equalizer=f=2500:t=q:w=1:g=-3,volume='$vol':eval=frame,alimiter=limit=0.7:level=disabled,afade=t=in:d=0.6,afade=t=out:st=58.9:d=1.5,aresample=48000" "$P\assets\musica.wav"
