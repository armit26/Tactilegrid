/**
 * Raised-Line Braille SVG Exporter
 * Encodes TactileGrid's shared 0..1000 blueprint + activeRoute into an embossable SVG
 * with tactile zone patterns and Grade-1 Braille 6-dot cells.
 */

// Standard 6-dot Braille patterns (dot indices 1..6):
// [1, 4]
// [2, 5]
// [3, 6]
const BRAILLE_ALPHA = {
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  q: [1, 2, 3, 4, 5],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  v: [1, 2, 3, 6],
  w: [2, 4, 5, 6],
  x: [1, 3, 4, 6],
  y: [1, 3, 4, 5, 6],
  z: [1, 3, 5, 6],
  '-': [3, 6],
  ' ': [],
};

const NUMBER_SIGN = [3, 4, 5, 6];
const DIGIT_TO_LETTER = {
  1: 'a',
  2: 'b',
  3: 'c',
  4: 'd',
  5: 'e',
  6: 'f',
  7: 'g',
  8: 'h',
  9: 'i',
  0: 'j',
};

function textToBrailleCells(text = '') {
  const clean = String(text).toLowerCase().replace(/[^a-z0-9\- ]/g, '').trim();
  const cells = [];
  let inNumber = false;
  for (const ch of clean) {
    if (ch >= '0' && ch <= '9') {
      if (!inNumber) {
        cells.push(NUMBER_SIGN);
        inNumber = true;
      }
      cells.push(BRAILLE_ALPHA[DIGIT_TO_LETTER[ch]]);
    } else {
      inNumber = false;
      cells.push(BRAILLE_ALPHA[ch] || []);
    }
  }
  return cells;
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderBrailleSvg(text, cx, yTop, maxChars = 10, dotR = 2.5, cellStep = 14) {
  const shortText = String(text || '').slice(0, maxChars).trim();
  const cells = textToBrailleCells(shortText);
  if (cells.length === 0) return '';

  const totalWidth = (cells.length - 1) * cellStep + 6;
  const startX = cx - totalWidth / 2;
  const colGap = 6;
  const rowGap = 6.5;

  const dotCoords = {
    1: [0, 0],
    2: [0, rowGap],
    3: [0, rowGap * 2],
    4: [colGap, 0],
    5: [colGap, rowGap],
    6: [colGap, rowGap * 2],
  };

  let out = `<g aria-label="Braille: ${escapeXml(shortText)}">`;
  cells.forEach((dots, i) => {
    const ox = startX + i * cellStep;
    for (const d of dots) {
      const [dx, dy] = dotCoords[d];
      out += `<circle cx="${(ox + dx).toFixed(1)}" cy="${(yTop + dy).toFixed(1)}" r="${dotR}" fill="#000000" />`;
    }
  });
  out += `</g>`;
  return out;
}

function getZonePatternFill(type) {
  if (type === 'exit') return 'url(#tg-hatch-exit)';
  if (type === 'stairs' || type === 'elevator') return 'url(#tg-dots-vertical)';
  if (type === 'restroom') return 'url(#tg-ribs-restroom)';
  if (type === 'corridor') return '#F1F5F9';
  return '#FFFFFF';
}

export function generateBrailleSvg(floorplan, activeRoute = [], startRoomId = null, endRoomId = null) {
  if (!floorplan || !Array.isArray(floorplan.rooms)) return '';

  const gw = floorplan.gridWidth || 1000;
  const gh = floorplan.gridHeight || 1000;
  const marginX = 60;
  const headerH = 120;
  const footerH = 110;
  const svgW = gw + marginX * 2;
  const svgH = gh + headerH + footerH;

  const roomsMarkup = floorplan.rooms
    .map((room) => {
      const isStart = room.id === startRoomId;
      const isEnd = room.id === endRoomId;
      const strokeW = room.type === 'corridor' ? 3.5 : isStart || isEnd ? 8 : 6;
      const dash = room.type === 'corridor' ? 'stroke-dasharray="12 6"' : '';
      const fill = getZonePatternFill(room.type);
      const cx = room.x + room.width / 2;
      const cy = room.y + room.height / 2;
      const maxChars = Math.max(4, Math.min(12, Math.floor((room.width - 24) / 14)));
      const labelY = Math.max(room.y + 28, cy - 12);
      const brailleY = Math.min(room.y + room.height - 26, labelY + 12);

      const badge = isStart ? ' [START]' : isEnd ? ' [DEST]' : '';
      const shortName = room.name.length > 16 ? `${room.name.slice(0, 14)}…` : room.name;

      return `
    <g>
      <rect
        x="${room.x}" y="${room.y}"
        width="${room.width}" height="${room.height}"
        rx="6"
        fill="${fill}"
        stroke="#000000"
        stroke-width="${strokeW}"
        ${dash}
      />
      ${
        isStart || isEnd
          ? `<rect x="${room.x + 8}" y="${room.y + 8}" width="${Math.max(10, room.width - 16)}" height="${Math.max(10, room.height - 16)}" rx="3" fill="none" stroke="#000000" stroke-width="2.5" stroke-dasharray="6 4" />`
          : ''
      }
      <text
        x="${cx}" y="${labelY}"
        text-anchor="middle"
        font-family="Space Grotesk, Arial, sans-serif"
        font-size="${room.width < 160 ? 15 : 19}"
        font-weight="700"
        fill="#000000"
      >${escapeXml(shortName + badge)}</text>
      ${renderBrailleSvg(room.name, cx, brailleY, maxChars, 2.6, 14)}
    </g>`;
    })
    .join('\n');

  let routeMarkup = '';
  if (Array.isArray(activeRoute) && activeRoute.length >= 2) {
    const pts = activeRoute.map((p) => `${p.x},${p.y}`).join(' ');
    const startPt = activeRoute[0];
    const endPt = activeRoute[activeRoute.length - 1];
    routeMarkup = `
    <g aria-label="Tactile route path">
      <polyline points="${pts}" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="${pts}" fill="none" stroke="#000000" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="18 12" />
      <circle cx="${startPt.x}" cy="${startPt.y}" r="16" fill="#000000" />
      <circle cx="${startPt.x}" cy="${startPt.y}" r="6" fill="#FFFFFF" />
      <circle cx="${endPt.x}" cy="${endPt.y}" r="18" fill="#FFFFFF" stroke="#000000" stroke-width="7" />
      <circle cx="${endPt.x}" cy="${endPt.y}" r="6" fill="#000000" />
    </g>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" role="img" aria-labelledby="tg-title tg-desc">
  <title id="tg-title">${escapeXml(floorplan.name)} — TactileGrid Braille Map</title>
  <desc id="tg-desc">High-contrast raised-line floorplan with Grade-1 Braille labels and tactile zone textures ready for embossing or 3D printing.</desc>
  <defs>
    <pattern id="tg-hatch-exit" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="16" stroke="#000000" stroke-width="3" />
    </pattern>
    <pattern id="tg-dots-vertical" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="9" cy="9" r="3" fill="#000000" />
    </pattern>
    <pattern id="tg-ribs-restroom" width="14" height="14" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="14" stroke="#000000" stroke-width="2" />
    </pattern>
  </defs>

  <rect x="0" y="0" width="${svgW}" height="${svgH}" fill="#FFFFFF" />

  <!-- Header & Raised North Marker -->
  <g>
    <rect x="${marginX}" y="24" width="${gw}" height="74" fill="none" stroke="#000000" stroke-width="4" />
    <text x="${marginX + 24}" y="58" font-family="Space Grotesk, Arial, sans-serif" font-size="26" font-weight="700" fill="#000000">${escapeXml(floorplan.name)}</text>
    <text x="${marginX + 24}" y="83" font-family="JetBrains Mono, monospace" font-size="14" fill="#000000">TACTILEGRID EMBOSSABLE SVG · GRADE-1 BRAILLE · 1:1 NORMALIZED (${gw}x${gh})</text>
    <g transform="translate(${marginX + gw - 62}, 61)">
      <polygon points="0,-24 -12,12 12,12" fill="#000000" />
      <text x="20" y="6" font-family="JetBrains Mono, monospace" font-size="20" font-weight="700" fill="#000000">N</text>
    </g>
  </g>

  <!-- Main Blueprint Plate -->
  <g transform="translate(${marginX}, ${headerH})">
    <rect x="0" y="0" width="${gw}" height="${gh}" fill="#FFFFFF" stroke="#000000" stroke-width="8" />
    ${roomsMarkup}
    ${routeMarkup}
  </g>

  <!-- Tactile Legend Footer -->
  <g transform="translate(${marginX}, ${headerH + gh + 22})">
    <rect x="0" y="0" width="${gw}" height="68" fill="#FFFFFF" stroke="#000000" stroke-width="3" />
    <rect x="20" y="18" width="32" height="32" fill="url(#tg-hatch-exit)" stroke="#000000" stroke-width="3" />
    <text x="64" y="40" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700" fill="#000000">EXIT</text>

    <rect x="170" y="18" width="32" height="32" fill="url(#tg-dots-vertical)" stroke="#000000" stroke-width="3" />
    <text x="214" y="40" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700" fill="#000000">STAIRS / LIFT</text>

    <rect x="400" y="18" width="32" height="32" fill="url(#tg-ribs-restroom)" stroke="#000000" stroke-width="3" />
    <text x="444" y="40" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700" fill="#000000">RESTROOM</text>

    <line x1="600" y1="34" x2="670" y2="34" stroke="#000000" stroke-width="7" stroke-dasharray="14 8" />
    <text x="684" y="40" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700" fill="#000000">ACTIVE ROUTE</text>

    <circle cx="885" cy="34" r="10" fill="#000000" />
    <text x="905" y="40" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#000000">START</text>
  </g>
</svg>`;
}

export function downloadBrailleSvg(floorplan, activeRoute = [], startRoomId = null, endRoomId = null) {
  const svgString = generateBrailleSvg(floorplan, activeRoute, startRoomId, endRoomId);
  if (!svgString) return false;

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = String(floorplan.id || 'floorplan').replace(/[^a-z0-9-_]/gi, '-').toLowerCase();
  link.href = url;
  link.download = `tactilegrid-${slug}-braille.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}