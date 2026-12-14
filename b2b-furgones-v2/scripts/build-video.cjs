// Arma el reel con FFmpeg: tomas (HDR del iPhone a SDR), cierre, capas de texto con Fade In/Out y música.
// Uso: node scripts/build-video.cjs <carpeta con los .MOV> <salida.mp4>
const path = require("path");
const { spawnSync } = require("child_process");
const P = require("./plan.cjs");

const root = path.join(__dirname, "..");
const SRC = process.argv[2] || path.join(root, "assets", "video");
const OUT = process.argv[3] || path.join(root, "b2b-furgones-v2.mp4");
const MUSIC = path.join(root, "assets", "musica.mp3");
const png = (id) => path.join(root, "overlays", "png", id + ".png");
const f3 = (x) => x.toFixed(3);

const args = ["-y", "-hide_banner", "-loglevel", "error", "-stats"];
const fg = [];
let n = 0;

// 0: fondo del cierre (grafito, textura y marco punteado), todo el video
args.push("-loop", "1", "-framerate", "60", "-t", f3(P.TOTAL), "-i", png("o-bg"));
fg.push(`[0:v]format=yuv420p,setsar=1[bg]`);
n++;

// Tomas
const TONE = "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0," +
  "zscale=t=bt709:m=bt709:r=tv,format=yuv420p,eq=contrast=1.03:saturation=1.08";
const shotLabels = [];
for (const [clip, inPt, a, b] of P.SHOTS) {
  const dur = b - a;
  args.push("-ss", f3(inPt), "-t", f3(dur + 0.1), "-i", path.join(SRC, clip + ".MOV"));
  fg.push(`[${n}:v]${TONE},scale=1080:1920:flags=lanczos,fps=60,trim=duration=${f3(dur)},setpts=PTS-STARTPTS,setsar=1[s${n}]`);
  shotLabels.push(`[s${n}]`);
  n++;
}
const footDur = P.OUTRO + P.XFADE;
fg.push(`${shotLabels.join("")}concat=n=${shotLabels.length}:v=1:a=0,trim=duration=${f3(footDur)},format=yuva420p,` +
  `fade=t=out:st=${f3(P.OUTRO)}:d=${f3(P.XFADE)}:alpha=1[foot]`);
fg.push(`[bg][foot]overlay=eof_action=pass:format=auto[v0]`);

// Capas de texto
let cur = "v0";
let k = 0;
for (const [id, a, bRaw, opt = {}] of P.LAYERS) {
  if (id === "o-bg") continue;
  const b = bRaw == null ? P.TOTAL : bRaw;
  const dur = b - a;
  const fin = opt.fadeIn ?? P.FADE_IN;
  args.push("-loop", "1", "-framerate", "60", "-t", f3(dur), "-i", png(id));
  let chain = `[${n}:v]format=rgba`;
  if (fin > 0) chain += `,fade=t=in:st=0:d=${f3(fin)}:alpha=1`;
  if (bRaw != null) chain += `,fade=t=out:st=${f3(dur - P.FADE_OUT)}:d=${f3(P.FADE_OUT)}:alpha=1`;
  chain += `,setpts=PTS-STARTPTS+${f3(a)}/TB[l${k}]`;
  fg.push(chain);
  fg.push(`[${cur}][l${k}]overlay=eof_action=pass:format=auto[v${k + 1}]`);
  cur = `v${k + 1}`;
  n++; k++;
}
fg.push(`[${cur}]fade=t=out:st=${f3(P.TOTAL - P.END_BLACK)}:d=${f3(P.END_BLACK)},format=yuv420p[vout]`);

// Música: desde MUSIC_OFF, con entrada breve y salida suave (outro)
args.push("-ss", f3(P.MUSIC_OFF), "-t", f3(P.TOTAL), "-i", MUSIC);
fg.push(`[${n}:a]volume=${P.MUSIC_DB}dB,afade=t=in:st=0:d=0.15,afade=t=out:st=${f3(P.TOTAL - P.MUSIC_FADE)}:d=${f3(P.MUSIC_FADE)},` +
  `aresample=48000[aout]`);

args.push("-filter_complex", fg.join(";\n"), "-map", "[vout]", "-map", "[aout]",
  "-t", f3(P.TOTAL), "-r", "60",
  "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", OUT);

console.log(`tomas: ${P.SHOTS.length}, capas: ${k}, duración: ${P.TOTAL} s`);
const r = spawnSync("ffmpeg", args, { stdio: "inherit" });
process.exit(r.status);
