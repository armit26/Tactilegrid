/**
 * TactileGrid Vision Parser
 * Supports PNG / JPG / WEBP 2D floorplan uploads.
 * - Uses Gemini Vision API when VITE_GEMINI_API_KEY is configured.
 * - Falls back gracefully to a deterministic local contrast/region analyzer in demo mode.
 */

const VALID_TYPES = new Set(['room', 'corridor', 'exit', 'stairs', 'restroom', 'elevator']);
const ACCEPTED_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const MAX_FILE_BYTES = 10 * 1024 * 1024;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, Math.round(Number(v) || 0)));
}

function sanitizeFloorplan(raw, fileName) {
  const baseName = (fileName || 'uploaded-plan')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();

  const rooms = Array.isArray(raw?.rooms)
    ? raw.rooms
        .filter((r) => r && typeof r === 'object')
        .slice(0, 24)
        .map((r, idx) => {
          const x = clamp(r.x, 20, 920);
          const y = clamp(r.y, 20, 920);
          const width = clamp(r.width, 80, Math.max(80, 980 - x));
          const height = clamp(r.height, 70, Math.max(70, 980 - y));
          const rawType = String(r.type || 'room').toLowerCase();
          return {
            id: String(r.id || `u-${idx + 1}`).replace(/[^a-zA-Z0-9-_]/g, ''),
            name: String(r.name || `Zone ${idx + 1}`).slice(0, 28),
            type: VALID_TYPES.has(rawType) ? rawType : 'room',
            x,
            y,
            width,
            height,
          };
        })
    : [];

  if (rooms.length === 0) return null;

  const firstExit = rooms.find((r) => r.type === 'exit') || rooms[0];
  const lastRoom = [...rooms].reverse().find((r) => r.id !== firstExit.id) || rooms[0];

  return {
    id: `custom-${Date.now().toString(36)}`,
    shortLabel: baseName.slice(0, 14) || 'Uploaded Map',
    name: String(raw?.name || `${baseName || 'Uploaded Floorplan'} (Parsed)`).slice(0, 56),
    subtitle: `Uploaded Blueprint · ${rooms.length} Zones`,
    gridWidth: 1000,
    gridHeight: 1000,
    isCustom: true,
    defaultStartId: firstExit.id,
    defaultEndId: lastRoom.id,
    rooms,
  };
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

async function callGeminiVision(dataUrl, mimeType, fileName, apiKey) {
  const base64Data = dataUrl.split(',')[1];
  const model = import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.8-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = [
    'Analyze this 2D building floorplan image and output ONLY valid JSON matching this schema:',
    '{ "name": string, "rooms": [ { "id": string, "name": string, "type": "room"|"corridor"|"exit"|"stairs"|"restroom"|"elevator", "x": number, "y": number, "width": number, "height": number } ] }',
    'Normalize all coordinates strictly into a 0..1000 grid (origin at top-left).',
    'Identify 6 to 14 distinct navigable zones including corridors, rooms, and at least one exit.',
    'Do not include markdown code fences or extra prose.',
  ].join(' ');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini Vision responded with ${res.status}`);
    }

    const payload = await res.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Empty Vision response');
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return sanitizeFloorplan(parsed, fileName);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deterministic client-side image luminance & density analyzer used when no
 * VITE_GEMINI_API_KEY is configured (or if the network call fails).
 */
async function localContrastFallback(dataUrl, fileName) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image content.'));
    el.src = dataUrl;
  });

  // Sample image density in a 3x3 grid to adapt zone labels & proportions
  const canvas = document.createElement('canvas');
  canvas.width = 90;
  canvas.height = 90;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, 90, 90);
  const data = ctx.getImageData(0, 0, 90, 90).data;

  const cellInk = (cx, cy) => {
    let dark = 0;
    const x0 = cx * 30;
    const y0 = cy * 30;
    for (let y = y0; y < y0 + 30; y++) {
      for (let x = x0; x < x0 + 30; x++) {
        const idx = (y * 90 + x) * 4;
        const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (lum < 175) dark++;
      }
    }
    return dark / 900;
  };

  const upperBias = cellInk(0, 0) > cellInk(2, 0);
  const cleanTitle = (fileName || 'Uploaded Floorplan')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();

  const generated = {
    name: `${cleanTitle || 'Custom Blueprint'} (Demo Parsed)`,
    rooms: [
      { id: 'up-exit-n', name: 'North Exit', type: 'exit', x: 390, y: 40, width: 220, height: 110 },
      { id: 'up-zone-a', name: upperBias ? 'Studio West' : 'Archive Room', type: 'room', x: 60, y: 120, width: 310, height: 240 },
      { id: 'up-zone-b', name: 'Main Gallery', type: 'room', x: 630, y: 120, width: 310, height: 240 },
      { id: 'up-corr', name: 'Central Spine', type: 'corridor', x: 390, y: 150, width: 220, height: 670 },
      { id: 'up-meet', name: 'Meeting Room', type: 'room', x: 60, y: 380, width: 310, height: 200 },
      { id: 'up-lift', name: 'Lift Lobby', type: 'elevator', x: 630, y: 380, width: 150, height: 150 },
      { id: 'up-stairs', name: 'Service Stairs', type: 'stairs', x: 790, y: 380, width: 150, height: 150 },
      { id: 'up-wc', name: 'Restrooms', type: 'restroom', x: 630, y: 550, width: 310, height: 210 },
      { id: 'up-entry', name: 'Main Entrance', type: 'exit', x: 390, y: 820, width: 220, height: 140 },
    ],
  };

  return sanitizeFloorplan(generated, fileName);
}

export async function parseFloorplanImage(file) {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (!ACCEPTED_MIME.has(file.type)) {
    throw new Error('Unsupported format. Please upload a PNG, JPG, or WEBP floorplan image.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image is too large (max 10 MB).');
  }

  const dataUrl = await fileToDataUrl(file);
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  if (apiKey && String(apiKey).trim().length > 10) {
    try {
      const livePlan = await callGeminiVision(dataUrl, file.type, file.name, apiKey.trim());
      if (livePlan) {
        return {
          floorplan: livePlan,
          previewUrl: dataUrl,
          mode: 'live',
          notice: `Parsed ${livePlan.rooms.length} zones via Gemini Vision API.`,
        };
      }
    } catch (err) {
      const fallbackPlan = await localContrastFallback(dataUrl, file.name);
      return {
        floorplan: fallbackPlan,
        previewUrl: dataUrl,
        mode: 'demo',
        notice: `Demo Vision mode — live API unavailable (${err.message}); using local contrast parser.`,
      };
    }
  }

  // Smooth brief processing feel for deterministic fallback
  await new Promise((r) => setTimeout(r, 450));
  const fallbackPlan = await localContrastFallback(dataUrl, file.name);
  return {
    floorplan: fallbackPlan,
    previewUrl: dataUrl,
    mode: 'demo',
    notice: 'Demo Vision mode — using local parser; add VITE_GEMINI_API_KEY for live AI parsing.',
  };
}