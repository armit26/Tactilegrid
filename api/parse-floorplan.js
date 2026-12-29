const VALID_TYPES = new Set(['room', 'corridor', 'exit', 'stairs', 'restroom', 'elevator'])
const MODEL_CANDIDATES = [
  'gemini-2.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-flash-latest',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
]

function clamp(num, min, max) {
  const n = Number(num)
  if (!Number.isFinite(n)) return min
  return Math.max(min, Math.min(max, Math.round(n)))
}

function normalizeBoundingBox(rooms) {
  if (!rooms.length) return rooms
  const minX = Math.min(...rooms.map((r) => r.x))
  const minY = Math.min(...rooms.map((r) => r.y))
  const maxX = Math.max(...rooms.map((r) => r.x + r.width))
  const maxY = Math.max(...rooms.map((r) => r.y + r.height))

  const spanX = Math.max(1, maxX - minX)
  const spanY = Math.max(1, maxY - minY)
  const targetW = 860
  const targetH = 780
  const scale = Math.min(targetW / spanX, targetH / spanY)

  const offsetX = Math.round((1000 - spanX * scale) / 2)
  const offsetY = Math.max(105, Math.round((1000 - spanY * scale) / 2) + 20)

  return rooms.map((r) => {
    const x = clamp(offsetX + (r.x - minX) * scale, 40, 910)
    const y = clamp(offsetY + (r.y - minY) * scale, 95, 910)
    const width = clamp(r.width * scale, 65, 960 - x)
    const height = clamp(r.height * scale, 60, 960 - y)
    return { ...r, x, y, width, height }
  })
}

function sanitizeFloorplan(raw, fallbackName = 'Uploaded Floorplan') {
  const rawRooms = Array.isArray(raw?.rooms) ? raw.rooms : []
  const cleanedRooms = rawRooms.slice(0, 24).map((r, idx) => {
    const x = clamp(r?.x ?? 80, 10, 920)
    const y = clamp(r?.y ?? 80, 10, 920)
    const width = clamp(r?.width ?? 160, 45, 990 - x)
    const height = clamp(r?.height ?? 140, 45, 990 - y)
    const type = VALID_TYPES.has(String(r?.type || '').toLowerCase())
      ? String(r.type).toLowerCase()
      : 'room'
    const name = String(r?.name || `Space ${idx + 1}`).trim().slice(0, 36)
    return {
      id: `u${idx + 1}`,
      name: name || `Space ${idx + 1}`,
      type,
      x,
      y,
      width,
      height,
    }
  })

  return {
    id: `uploaded-${Date.now()}`,
    name: String(raw?.name || fallbackName).trim().slice(0, 48) || fallbackName,
    category: 'AI Parsed Upload',
    gridWidth: 1000,
    gridHeight: 1000,
    rooms: normalizeBoundingBox(cleanedRooms),
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is missing on the server.' })
  }

  const { imageBase64, mimeType = 'image/jpeg', fileName = 'Uploaded Floorplan' } = req.body || {}
  if (!imageBase64) {
    return res.status(400).json({ error: 'No image data provided.' })
  }

  const prompt = `You are an architectural floorplan parser.
Analyze this 2D floorplan or campus map image (ignore any walls, hands, curtains, or frames around the poster) and extract its navigable spaces onto a normalized 0 to 1000 coordinate grid (top-left is x:0, y:0; bottom-right is x:1000, y:1000).

Return ONLY valid JSON matching this exact structure:
{
  "name": "Short title for this map",
  "rooms": [
    {
      "name": "Readable room, block, or zone label from the image",
      "type": "room | corridor | exit | stairs | restroom | elevator",
      "x": 100,
      "y": 120,
      "width": 220,
      "height": 180
    }
  ]
}

Rules:
- Stretch the map itself across x: 60..940 and y: 90..920 (ignore surrounding photo margins).
- Extract 5 to 16 main navigable spaces (rooms, blocks, corridors/walkways, gates/exits, stairs, elevators, restrooms).
- Use type "corridor" for hallways, lobbies, or walkways.
- Use type "exit" for main gates, entrances, or emergency exits.
- Keep separate room or building boxes cleanly spaced with minimal overlap.`

  const bodyPayload = JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType, data: imageBase64 } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.15,
      responseMimeType: 'application/json',
    },
  })

  try {
    let payload = null
    let usedModel = null
    let lastStatus = 502
    let lastDetails = ''

    for (const model of MODEL_CANDIDATES) {
      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: bodyPayload,
            signal: AbortSignal.timeout(15000),
          }
        )

        if (geminiRes.ok) {
          payload = await geminiRes.json()
          usedModel = model
          break
        }

        lastStatus = geminiRes.status
        lastDetails = await geminiRes.text()
        if (geminiRes.status === 400 || geminiRes.status === 401 || geminiRes.status === 403) {
          break
        }
      } catch (fetchErr) {
        lastStatus = 504
        lastDetails = fetchErr?.message || 'Model request timed out'
      }
    }

    if (!payload) {
      let cleanMsg = lastDetails.slice(0, 220)
      try {
        cleanMsg = JSON.parse(lastDetails)?.error?.message || cleanMsg
      } catch {
        // Keep raw snippet
      }
      return res.status(502).json({
        error: `Gemini Vision error (${lastStatus}): ${cleanMsg}`,
      })
    }

    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    const cleaned = rawText.replace(/^[\x60]+(?:json)?\s*/i, '').replace(/[\x60]+$/i, '').trim()
    const parsed = JSON.parse(cleaned)
    const floorplan = sanitizeFloorplan(parsed, fileName.replace(/\.[^.]+$/, ''))

    if (floorplan.rooms.length < 2) {
      return res.status(422).json({ error: 'Could not detect enough rooms in this image. Try a clearer 2D floorplan.' })
    }

    return res.status(200).json({ floorplan, model: usedModel })
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Failed to parse floorplan.' })
  }
}
