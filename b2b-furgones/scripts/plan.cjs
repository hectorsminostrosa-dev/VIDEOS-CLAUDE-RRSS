// Plan del reel B2B Rental "Furgones disponibles" (45 s, 1080x1920, 60 fps).
// Los cortes caen en compases de la canción (85,3 BPM, compás de 2,8145 s).
// La música parte en MUSIC_OFF: así el primer golpe fuerte (11,925 s de la pista) cae en 2,925 s del video.

const MUSIC_OFF = 9.0;
const BAR = 2.8145;
const B0 = 11.925 - MUSIC_OFF; // primer compás fuerte en tiempo de video
const bar = (k) => +(B0 + BAR * k).toFixed(3); // k puede ser medio compás (0.5)

const TOTAL = 45.0;
const OUTRO = bar(12); // 36,699 s: cambio de sección de la canción
const XFADE = 0.5; // fundido de la última toma al cierre

// Tomas: [clip, entrada dentro del clip (s), inicio en el video, fin en el video]
const SHOTS = [
  ["IMG_9061", 0.4, 0, bar(0)], // frente con patente B2B
  ["IMG_9064", 1.2, bar(0), bar(1)], // frente que gira a lateral
  ["IMG_9066", 1.4, bar(1), bar(1.5)], // rueda y costado
  ["IMG_9063", 3.0, bar(1.5), bar(2)], // tres cuartos frontal
  ["IMG_9065", 0.2, bar(2), bar(3)], // perfil lateral
  ["IMG_9068", 0.3, bar(3), bar(3.5)], // puertas traseras y patente
  ["IMG_9069", 2.6, bar(3.5), bar(4)], // trasera tres cuartos
  ["IMG_9082", 1.5, bar(4), bar(5)], // puertas abiertas, zona de carga
  ["IMG_9081", 1.0, bar(5), bar(6)], // carga por la puerta lateral
  ["IMG_9078", 2.5, bar(6), bar(6.5)], // puerta del conductor
  ["IMG_9073", 1.0, bar(6.5), bar(7)], // volante
  ["IMG_9093", 0.3, bar(7), bar(8)], // pantalla táctil
  ["IMG_9079", 2.5, bar(8), bar(8.5)], // consola
  ["IMG_9087", 1.5, bar(8.5), bar(9)], // asiento con mesa abatible
  ["IMG_9080", 0.1, bar(9), bar(10)], // fila de tres asientos
  ["IMG_9070", 1.8, bar(10), bar(11)], // trasera, se aleja
  ["IMG_9062", 0.9, bar(11), OUTRO + XFADE], // tres cuartos, se aleja (se funde con el cierre)
];

// Capas de texto: id, aparece, desaparece (null = hasta el final). Fade In 0,35 s y Fade Out 0,28 s.
const LAYERS = [
  ["grad", 0, OUTRO + XFADE, { fadeIn: 0 }], // degradados grafito arriba y abajo
  ["logo", 0, OUTRO + XFADE, { fadeIn: 0 }], // logo arriba a la derecha
  ["hook", 0, bar(0) + 1.45, { fadeIn: 0 }], // visible desde el primer cuadro (portada del reel)
  ["modelo", bar(2) + 0.2, bar(3) - 0.15],
  ["carga", bar(4) + 0.2, bar(6) - 0.2],
  ["cabina", bar(6) + 0.2, bar(8) - 0.15],
  ["ben1", bar(9) + 0.15, bar(11) - 0.2],
  ["ben2", bar(9) + 0.85, bar(11) - 0.2],
  ["ben3", bar(9) + 1.55, bar(11) - 0.2],
  ["modal", bar(11) + 0.15, OUTRO - 0.05],
  // Cierre
  ["o-bg", OUTRO, null, { fadeIn: XFADE }],
  ["o-logo", OUTRO + 0.35, null],
  ["o-title", OUTRO + 0.8, null],
  ["o-sub", OUTRO + 1.3, null],
  ["o-cta", OUTRO + 1.9, null],
  ["o-contact", OUTRO + 2.5, null],
];

const FADE_IN = 0.35;
const FADE_OUT = 0.28;
const END_BLACK = 0.5; // fundido a negro al final
const MUSIC_FADE = 2.7; // la música se apaga en los últimos 2,7 s
const MUSIC_DB = -3.5; // ganancia de la pista (sin voz)

module.exports = { MUSIC_OFF, BAR, bar, TOTAL, OUTRO, XFADE, SHOTS, LAYERS, FADE_IN, FADE_OUT, END_BLACK, MUSIC_FADE, MUSIC_DB };
