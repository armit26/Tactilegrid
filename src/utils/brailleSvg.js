const BRAILLE_MAP = {
  a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5],
  f: [1, 2, 4], g: [1, 2, 4, 5], h: [1, 2, 5], i: [2, 4], j: [2, 4, 5],
  k: [1, 3], l: [1, 2, 3], m: [1, 3, 4], n: [1, 3, 4, 5], o: [1, 3, 5],
  p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5], s: [2, 3, 4], t: [2, 3, 4, 5],
  u: [1, 3, 6], v: [1, 2, 3, 6], w: [2, 4, 5, 6], x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6],
  '0': [2, 4, 5], '1': [1], '2': [1, 2], '3': [1, 4], '4': [1, 4, 5],
  '5': [1, 5], '6': [1, 2, 4], '7': [1, 2, 4, 5], '8': [1, 2, 5], '9': [2, 4],
  ' ': [],
}

const DOT_COORDS = {
  1: [0, 0], 2: [0, 7], 3: [0, 14],
  4: [7, 0], 5: [7, 7], 6: [7, 14],
}

function renderBrailleDots(text, startX, startY, maxChars = 16) {
  const clean = text.toLowerCase().replace(/[^a-z0-9 ]/g, '').slice(0, maxChars)
  let svg = ''
  for (let i = 0; i < clean.length; i++) {
    const dots = BRAILLE_MAP[clean[i]] || []
    const cx = startX + i * 16
    for (const d of dots) {
      const [dx, dy] = DOT_COORDS[d]
      svg += `<circle cx="${cx + dx}" cy="${startY + dy}" r="2.4" fill="#111111" />`
    }
  }
  return svg
}

export function downloadBrailleSvg(floorplan, activeRoute = []) {
  if (!floorplan?.rooms?.length) return

  const roomElements = floorplan.rooms
    .map((room, idx) => {
      const code = `R${idx + 1}`
      const isExit = room.type === 'exit'
      const isCorridor = room.type === 'corridor'
      const fill = isCorridor ? 'url(#tactile-dots)' : isExit ? 'url(#tactile-hatch)' : '#FFFFFF'
      const strokeW = isCorridor ? 3 : 6
      const labelX = room.x + 16
      const labelY = room.y + 32

      return `
        <g>
          <rect x="${room.x}" y="${room.y}" width="${room.width}" height="${room.height}"
            fill="${fill}" stroke="#111111" stroke-width="${strokeW}" rx="4" />
          <text x="${labelX}" y="${labelY}" font-family="monospace" font-size="16" font-weight="700" fill="#111111">
            ${code} ${room.name.slice(0, 18)}
          </text>
          ${renderBrailleDots(code, labelX, labelY + 14, 6)}
        </g>
      `
    })
    .join('\n')

  const routeSvg =
    activeRoute.length >= 2
      ? `<polyline points="${activeRoute.map((p) => `${p.x},${p.y}`).join(' ')}"
          fill="none" stroke="#111111" stroke-width="8" stroke-dasharray="14 10" stroke-linecap="round" stroke-linejoin="round" />`
      : ''

  const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1120" width="1000" height="1120">
  <defs>
    <pattern id="tactile-dots" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="9" cy="9" r="2" fill="#111111" />
    </pattern>
    <pattern id="tactile-hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="14" stroke="#111111" stroke-width="3" />
    </pattern>
  </defs>
  <rect width="1000" height="1120" fill="#FFFFFF" />
  <text x="40" y="54" font-family="sans-serif" font-size="28" font-weight="700" fill="#111111">
    TACTILEGRID — ${floorplan.name}
  </text>
  ${renderBrailleDots(floorplan.name, 40, 72, 26)}
  <g transform="translate(0, 80)">
    ${roomElements}
    ${routeSvg}
  </g>
  <text x="40" y="1095" font-family="monospace" font-size="15" fill="#111111">
    LEGEND: Solid Thick Line = Wall | Dotted = Corridor | Hatched = Emergency Exit | Dashed = Active Route
  </text>
</svg>`

  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `TactileGrid_${floorplan.id}.svg`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
