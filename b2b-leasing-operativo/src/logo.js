// Logo B2B Rental redibujado como vector (el archivo oficial disponible mide solo 220 px)
export const logoSVG = (rental = '#FFFFFF') => {
  const O = '#DD471E', G = '#5F5B5C', R = 54, r = 41, cx = [60, 152, 244], cy = 60; let s = '';
  // contorno exterior: unión de los tres círculos
  const dx = 46, dy = Math.sqrt(R * R - dx * dx);
  const y1 = cy - dy, y2 = cy + dy, a = `A${R} ${R} 0 0 1`, m = [106, 198];
  s += `<path d="M${m[0]} ${y1} ${a} ${m[1]} ${y1} A${R} ${R} 0 1 1 ${m[1]} ${y2} ${a} ${m[0]} ${y2} A${R} ${R} 0 1 1 ${m[0]} ${y1}Z" fill="none" stroke="${O}" stroke-width="4.2" stroke-linejoin="miter"/>`;
  cx.forEach((x, i) => {
    s += `<circle cx="${x}" cy="${cy}" r="${r + 3.4}" fill="${G}"/><circle cx="${x}" cy="${cy}" r="${r - .4}" fill="#4d4a4b" stroke="${O}" stroke-width="1.7"/>`;
    for (let k = 0; k < 60; k++) { const an = k * 6 * Math.PI / 180, l = k % 5 ? 3.2 : 6.5, q = r - 3.6; s += `<line x1="${x + Math.sin(an) * q}" y1="${cy - Math.cos(an) * q}" x2="${x + Math.sin(an) * (q - l)}" y2="${cy - Math.cos(an) * (q - l)}" stroke="#fff" stroke-opacity=".85" stroke-width="${k % 5 ? .8 : 1.5}"/>`; }
    s += `<text x="${x}" y="${cy + 20.5}" font-family="Montserrat" font-weight="800" font-size="58" fill="#fff" text-anchor="middle">${'B2B'[i]}</text>`;
  });
  s += `<rect x="163" y="121" width="6" height="27" fill="${O}"/><text x="174" y="146" font-family="Montserrat" font-weight="700" font-size="31.5" textLength="124" fill="${rental}">RENTAL</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 304 152" width="1216" height="608">${s}</svg>`;
};
