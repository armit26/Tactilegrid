const BRAILLE = {
  a:[1], b:[1,2], c:[1,4], d:[1,4,5], e:[1,5], f:[1,2,4], g:[1,2,4,5], h:[1,2,5], i:[2,4], j:[2,4,5],
  k:[1,3], l:[1,2,3], m:[1,3,4], n:[1,3,4,5], o:[1,3,5], p:[1,2,3,4], q:[1,2,3,4,5], r:[1,2,3,5], s:[2,3,4], t:[2,3,4,5],
  u:[1,3,6], v:[1,2,3,6], w:[2,4,5,6], x:[1,3,4,6], y:[1,3,4,5,6], z:[1,3,5,6], '-':[3,6], ' ':[]
}
const NUM_SIGN = [3,4,5,6]
const DIGITS = { '1':'a','2':'b','3':'c','4':'d','5':'e','6':'f','7':'g','8':'h','9':'i','0':'j' }
const DOT_POS = { 1:[0,0], 2:[0,6.5], 3:[0,13], 4:[6,0], 5:[6,6.5], 6:[6,13] }

const esc = (s = '') => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')

function toBrailleCells(text = '') {
  const clean = String(text).toLowerCase().replace(/[^a-z0-9\- ]/g, '').trim()
  const cells = []
  let inNum = false
  for (const ch of clean) {
    if (ch >= '0' && ch <= '9') {
      if (!inNum) { cells.push(NUM_SIGN); inNum = true }
      cells.push(BRAILLE[DIGITS[ch]])
    } else {
      inNum = false
      cells.push(BRAILLE[ch] || [])
    }
  }
  return cells
}

function renderBraille(text, cx, y, maxChars = 10, dotR = 2.4, step = 13.5) {
  const cells = toBrailleCells(String(text || '').slice(0, maxChars))
  if (!cells.length) return ''
  const startX = cx - ((cells.length - 1) * step + 6) / 2
  const dots = cells.map((c, i) => {
    const ox = startX + i * step
    return c.map((d) => `<circle cx="${(ox + DOT_POS[d][0]).toFixed(1)}" cy="${(y + DOT_POS[d][1]).toFixed(1)}" r="${dotR}" fill="#000"/>`).join('')
  }).join('')
  return `<g aria-label="Braille: ${esc(text)}">${dots}</g>`
}

function zoneFill(type) {
  if (type === 'exit') return 'url(#tg-exit)'
  if (type === 'stairs' || type === 'elevator') return 'url(#tg-vert)'
  if (type === 'restroom') return 'url(#tg-wc)'
  if (type === 'corridor') return '#F1F5F9'
  return '#FFFFFF'
}

export function generateBrailleSvg(floorplan, activeRoute = []) {
  if (!floorplan?.rooms?.length) return ''
  const gw = floorplan.gridWidth || 1000
  const gh = floorplan.gridHeight || 1000
  const pad = 60, headH = 115, footH = 105
  const svgW = gw + pad * 2, svgH = gh + headH + footH

  const roomsSvg = floorplan.rooms.map((r) => {
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2
    const maxChars = Math.max(4, Math.min(12, Math.floor((r.width - 20) / 14)))
    const name = r.name.length > 16 ? r.name.slice(0, 14) + '…' : r.name
    const sw = r.type === 'corridor' ? 3 : 6
    const dash = r.type === 'corridor' ? 'stroke-dasharray="12 6"' : ''
    const labelY = Math.max(r.y + 26, cy - 10)
    const brY = Math.min(r.y + r.height - 24, labelY + 11)
    return `<g>
      <rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" rx="6" fill="${zoneFill(r.type)}" stroke="#000" stroke-width="${sw}" ${dash}/>
      <text x="${cx}" y="${labelY}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${r.width < 150 ? 14 : 18}" font-weight="700" fill="#000">${esc(name)}</text>
      ${renderBraille(r.name, cx, brY, maxChars)}
    </g>`
  }).join('\n')

  let routeSvg = ''
  if (activeRoute.length >= 2) {
    const pts = activeRoute.map((p) => `${p.x},${p.y}`).join(' ')
    const s = activeRoute[0], e = activeRoute[activeRoute.length - 1]
    routeSvg = `<g>
      <polyline points="${pts}" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="${pts}" fill="none" stroke="#000" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="16 10"/>
      <circle cx="${s.x}" cy="${s.y}" r="14" fill="#000"/><circle cx="${s.x}" cy="${s.y}" r="5" fill="#fff"/>
      <circle cx="${e.x}" cy="${e.y}" r="16" fill="#fff" stroke="#000" stroke-width="6"/><circle cx="${e.x}" cy="${e.y}" r="5" fill="#000"/>
    </g>`
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}">
  <title>${esc(floorplan.name)} — TactileGrid Braille Map</title>
  <defs>
    <pattern id="tg-exit" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="16" stroke="#000" stroke-width="3"/></pattern>
    <pattern id="tg-vert" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3" fill="#000"/></pattern>
    <pattern id="tg-wc" width="14" height="14" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="14" stroke="#000" stroke-width="2"/></pattern>
  </defs>
  <rect width="${svgW}" height="${svgH}" fill="#fff"/>
  <rect x="${pad}" y="22" width="${gw}" height="72" fill="none" stroke="#000" stroke-width="4"/>
  <text x="${pad + 22}" y="54" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="#000">${esc(floorplan.name)}</text>
  <text x="${pad + 22}" y="79" font-family="monospace" font-size="13" fill="#000">TACTILEGRID · GRADE-1 BRAILLE · RAISED-LINE EMBOSSED SVG</text>
  <g transform="translate(${pad + gw - 58},58)"><polygon points="0,-22 -11,11 11,11" fill="#000"/><text x="18" y="6" font-family="monospace" font-size="19" font-weight="700">N</text></g>
  <g transform="translate(${pad},${headH})">
    <rect width="${gw}" height="${gh}" fill="#fff" stroke="#000" stroke-width="7"/>
    ${roomsSvg}
    ${routeSvg}
  </g>
  <g transform="translate(${pad},${headH + gh + 20})">
    <rect width="${gw}" height="64" fill="#fff" stroke="#000" stroke-width="3"/>
    <rect x="18" y="16" width="30" height="30" fill="url(#tg-exit)" stroke="#000" stroke-width="3"/><text x="58" y="37" font-family="monospace" font-size="14" font-weight="700">EXIT</text>
    <rect x="155" y="16" width="30" height="30" fill="url(#tg-vert)" stroke="#000" stroke-width="3"/><text x="195" y="37" font-family="monospace" font-size="14" font-weight="700">STAIRS/LIFT</text>
    <rect x="365" y="16" width="30" height="30" fill="url(#tg-wc)" stroke="#000" stroke-width="3"/><text x="405" y="37" font-family="monospace" font-size="14" font-weight="700">RESTROOM</text>
    <line x1="560" y1="31" x2="625" y2="31" stroke="#000" stroke-width="7" stroke-dasharray="14 8"/><text x="638" y="37" font-family="monospace" font-size="14" font-weight="700">ROUTE</text>
    <circle cx="775" cy="31" r="9" fill="#000"/><text x="795" y="37" font-family="monospace" font-size="14" font-weight="700">START</text>
    <circle cx="885" cy="31" r="10" fill="#fff" stroke="#000" stroke-width="4"/><text x="905" y="37" font-family="monospace" font-size="14" font-weight="700">DEST</text>
  </g>
</svg>`
}

export function downloadBrailleSvg(floorplan, activeRoute = []) {
  const svg = generateBrailleSvg(floorplan, activeRoute)
  if (!svg) return
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tactilegrid-${String(floorplan.id || 'map').replace(/[^a-z0-9-_]/gi, '-').toLowerCase()}-braille.svg`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
