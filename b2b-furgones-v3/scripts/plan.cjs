// Plan del reel B2B Rental "Furgones disponibles" v2 (45 s, 1080x1920, 60 fps).
// Música: "pretty please" (alisiabeats), 116 BPM, compás de 2,0687 s.
// La pista tiene una pausa suave desde 52,74 s: con MUSIC_OFF = 16,04 esa pausa cae justo en el cierre (36,7 s).

const MUSIC_OFF = 16.04;
const BAR = 2.0687;
const B0 = 3.09 + 7 * BAR - MUSIC_OFF; // primer compás completo en tiempo de video (1,531 s)
const bar = (k) => +(B0 + BAR * k).toFixed(3); // k puede ser medio compás (0.5)

const TOTAL = 45.0;
const OUTRO = bar(17); // 36,699 s: empieza la pausa de la canción
const XFADE = 0.5; // fundido de la última toma al cierre

// Tomas: [clip, entrada dentro del clip (s), inicio en el video, fin en el video]
const SHOTS = [
  ["IMG_9061", 0.4, 0, bar(1)], // frente con patente B2B
  ["IMG_9064", 1.2, bar(1), bar(2)], // frente que gira a lateral
  ["IMG_9066", 1.4, bar(2), bar(2.5)], // rueda y costado
  ["IMG_9063", 3.0, bar(2.5), bar(3)], // tres cuartos frontal
  ["IMG_9065", 0.2, bar(3), bar(4)], // perfil lateral
  ["IMG_9067", 2.0, bar(4), bar(4.5)], // tres cuartos, rueda delantera
  ["IMG_9068", 0.3, bar(4.5), bar(5)], // puertas traseras y patente
  ["IMG_9069", 2.6, bar(5), bar(5.5)], // trasera tres cuartos
  ["IMG_9071", 0.5, bar(5.5), bar(6)], // costado
  ["IMG_9082", 1.5, bar(6), bar(7)], // puertas abiertas, zona de carga
  ["IMG_9083", 0.5, bar(7), bar(7.5)], // piso de carga
  ["IMG_9081", 1.5, bar(7.5), bar(8)], // carga por la puerta lateral
  ["IMG_9078", 2.5, bar(8), bar(8.5)], // puerta del conductor
  ["IMG_9073", 1.0, bar(8.5), bar(9)], // volante
  ["IMG_9093", 0.3, bar(9), bar(10)], // pantalla táctil
  ["IMG_9094", 0.8, bar(10), bar(10.5)], // cuadro de instrumentos
  ["IMG_9079", 2.5, bar(10.5), bar(11)], // consola
  ["IMG_9087", 1.5, bar(11), bar(11.5)], // asiento con mesa abatible
  ["IMG_9074", 0.4, bar(11.5), bar(12)], // asientos delanteros desde la puerta del conductor (v3: reemplaza IMG_9084, que mostraba la sombra de quien graba)
  ["IMG_9080", 0.1, bar(12), bar(13)], // fila de tres asientos
  ["IMG_9070", 1.8, bar(13), bar(14)], // trasera, se aleja
  ["IMG_9064", 4.0, bar(14), bar(15)], // lateral
  ["IMG_9063", 0.3, bar(15), bar(16)], // frente de cerca, se aleja
  ["IMG_9062", 0.9, bar(16), OUTRO + XFADE], // tres cuartos, se aleja (se funde con el cierre)
];

// Capas de texto: id, aparece, desaparece (null = hasta el final). Fade In 0,35 s y Fade Out 0,28 s.
const LAYERS = [
  ["grad", 0, OUTRO + XFADE, { fadeIn: 0 }], // degradados grafito arriba y abajo
  ["logo", 0, OUTRO + XFADE, { fadeIn: 0 }], // logo arriba a la derecha
  ["hook", 0, bar(1) + 1.3, { fadeIn: 0 }], // visible desde el primer cuadro (portada del reel)
  ["modelo", bar(3) + 0.15, bar(4.5) - 0.1],
  ["carga", bar(6) + 0.15, bar(8) - 0.15],
  ["cabina", bar(8) + 0.15, bar(10) - 0.15],
  ["ben1", bar(12) + 0.15, bar(14) - 0.2],
  ["ben2", bar(12) + 0.75, bar(14) - 0.2],
  ["ben3", bar(12) + 1.35, bar(14) - 0.2],
  ["modal", bar(14) + 0.15, bar(16) - 0.15],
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
const MUSIC_DB = -5; // ganancia de la pista (sin voz)

module.exports = { MUSIC_OFF, BAR, bar, TOTAL, OUTRO, XFADE, SHOTS, LAYERS, FADE_IN, FADE_OUT, END_BLACK, MUSIC_FADE, MUSIC_DB };
