import { useMemo, useState } from 'react'
import {
  Accessibility,
  AlertCircle,
  Box,
  CheckCircle2,
  Download,
  Eye,
  Hand,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Navigation,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react'
import Floorplan3D from './components/Floorplan3D'
import TactileCanvas from './components/TactileCanvas'
import { SAMPLE_FLOORPLANS } from './data/sampleFloorplans'
import { auditAccessibility, computeRoute } from './utils/routing'
import { downloadBrailleSvg } from './utils/brailleSvg'

function compressImageToBase64(file, maxSide = 1024) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const width = Math.max(1, Math.round(img.width * scale))
      const height = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0, width, height)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
      const base64 = dataUrl.split(',')[1]
      resolve({ base64, dataUrl, mimeType: 'image/jpeg' })
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not read image file. Please upload a PNG or JPG floorplan.'))
    }
    img.src = objectUrl
  })
}

export default function App() {
  const [floorplans, setFloorplans] = useState(SAMPLE_FLOORPLANS)
  const [selectedMapId, setSelectedMapId] = useState(SAMPLE_FLOORPLANS[0].id)
  const [viewMode, setViewMode] = useState('tactile') // '3d' | 'tactile'
  const [startRoomId, setStartRoomId] = useState('r1')
  const [endRoomId, setEndRoomId] = useState('r8')
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [highContrast, setHighContrast] = useState(false)
  const [selectingTarget, setSelectingTarget] = useState('end')
  const [isParsing, setIsParsing] = useState(false)
  const [statusBanner, setStatusBanner] = useState(null) // { type: 'info' | 'error', text: string }

  const floorplan = useMemo(
    () => floorplans.find((m) => m.id === selectedMapId) || floorplans[0],
    [floorplans, selectedMapId]
  )

  const pickDefaultEndpoints = (mapObj) => {
    if (!mapObj?.rooms?.length) return
    const firstRoom = mapObj.rooms.find((r) => r.type === 'room') || mapObj.rooms[0]
    const firstExit =
      mapObj.rooms.find((r) => r.type === 'exit' && r.id !== firstRoom.id) ||
      mapObj.rooms.find((r) => r.id !== firstRoom.id) ||
      firstRoom
    setStartRoomId(firstRoom.id)
    setEndRoomId(firstExit.id)
  }

  const handleMapChange = (newId) => {
    setSelectedMapId(newId)
    const next = floorplans.find((m) => m.id === newId)
    if (next) pickDefaultEndpoints(next)
  }

  const { points: activeRoute, steps, distanceMeters } = useMemo(
    () => computeRoute(floorplan, startRoomId, endRoomId),
    [floorplan, startRoomId, endRoomId]
  )

  const audit = useMemo(() => auditAccessibility(floorplan), [floorplan])

  const handleSelectRoom = (room) => {
    if (!room) return
    if (selectingTarget === 'start') {
      setStartRoomId(room.id)
      setSelectingTarget('end')
    } else {
      setEndRoomId(room.id)
      setSelectingTarget('start')
    }
  }

  const speakDirections = () => {
    if (!('speechSynthesis' in window) || !steps.length) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(steps.join(' '))
    utter.rate = 1.02
    window.speechSynthesis.speak(utter)
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setStatusBanner({ type: 'error', text: 'Please select a PNG, JPG, or WebP floorplan image.' })
      return
    }

    setIsParsing(true)
    setStatusBanner({ type: 'info', text: `Analyzing "${file.name}" with Gemini Vision…` })

    try {
      const { base64, dataUrl, mimeType } = await compressImageToBase64(file)
      const res = await fetch('/api/parse-floorplan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType, fileName: file.name }),
      })

      const data = await res.json()
      if (!res.ok || !data?.floorplan) {
        throw new Error(data?.error || 'Vision parsing failed. Try a clearer 2D floorplan.')
      }

      const parsedMap = { ...data.floorplan, sourceImageUrl: dataUrl }
      setFloorplans((prev) => [parsedMap, ...prev])
      setSelectedMapId(parsedMap.id)
      pickDefaultEndpoints(parsedMap)
      setStatusBanner({
        type: 'info',
        text: `Mapped "${parsedMap.name}" — ${parsedMap.rooms.length} spaces extracted by Gemini Vision.`,
      })
    } catch (err) {
      setStatusBanner({ type: 'error', text: err?.message || 'Upload failed.' })
    } finally {
      setIsParsing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-neutral-900">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-20 border-b border-neutral-300 bg-[#F5F4F0]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 text-white">
              <Accessibility className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-neutral-950">TactileGrid</h1>
              <p className="font-mono text-[11px] uppercase tracking-wider text-neutral-500">
                2D Floorplan → 3D Explorer & Tactile Voice Map
              </p>
            </div>
          </div>

          {/* Dual Mode Switcher */}
          <div className="flex items-center rounded-lg border border-neutral-300 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === '3d' ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D Explorer
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tactile')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'tactile' ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              Tactile & Voice
            </button>
          </div>

          {/* Primary Actions */}
          <div className="flex items-center gap-2">
            <label
              className={`flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 ${
                isParsing ? 'cursor-wait opacity-70' : 'cursor-pointer hover:bg-neutral-100'
              }`}
            >
              {isParsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {isParsing ? 'Parsing…' : 'Upload 2D Map'}
              <input
                type="file"
                accept="image/*"
                disabled={isParsing}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => downloadBrailleSvg(floorplan, activeRoute)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" />
              Braille SVG
            </button>
          </div>
        </div>
      </header>

      {statusBanner && (
        <div className="mx-auto max-w-7xl px-4 pt-3">
          <div
            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
              statusBanner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-blue-200 bg-blue-50 text-blue-900'
            }`}
          >
            <span className="flex items-center gap-2">
              {statusBanner.type === 'error' ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
              ) : isParsing ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-600" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              )}
              {statusBanner.text}
            </span>
            {!isParsing && (
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="ml-3 shrink-0 font-semibold underline"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Studio Workspace */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        {/* Left Control Rail */}
        <aside className="space-y-4 lg:col-span-4">
          {/* Map & Route Controls */}
          <section className="rounded-xl border border-neutral-300 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Blueprint & Route
              </span>
              <span className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[10px] text-neutral-600">
                {floorplan.sourceImageUrl ? 'Gemini Vision JSON' : 'Fictional Sample Data'}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Floorplan</label>
                <select
                  value={selectedMapId}
                  onChange={(e) => handleMapChange(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 bg-neutral-50 px-2.5 py-2 text-sm font-medium text-neutral-900"
                >
                  {floorplans.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.category}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <MapPin className="h-3 w-3" /> Start
                  </label>
                  <select
                    value={startRoomId}
                    onChange={(e) => setStartRoomId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-xs font-medium"
                  >
                    {floorplan.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-orange-700">
                    <Navigation className="h-3 w-3" /> Destination
                  </label>
                  <select
                    value={endRoomId}
                    onChange={(e) => setEndRoomId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-xs font-medium"
                  >
                    {floorplan.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    voiceEnabled
                      ? 'border-neutral-900 bg-neutral-900 text-white'
                      : 'border-neutral-300 bg-white text-neutral-700'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {voiceEnabled ? 'Voice & Buzz On' : 'Audio Muted'}
                </button>
                <button
                  type="button"
                  onClick={() => setHighContrast((c) => !c)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    highContrast
                      ? 'border-yellow-500 bg-neutral-950 text-yellow-300'
                      : 'border-neutral-300 bg-white text-neutral-700'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {highContrast ? 'High Contrast' : 'Paper Mode'}
                </button>
              </div>
            </div>
          </section>

          {/* Original Upload Reference (when user uploads a 2D image) */}
          {floorplan.sourceImageUrl && (
            <section className="rounded-xl border border-neutral-300 bg-white p-3">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                <ImageIcon className="h-3.5 w-3.5" />
                Original 2D Source
              </div>
              <img
                src={floorplan.sourceImageUrl}
                alt="Uploaded 2D floorplan"
                className="max-h-36 w-full rounded-lg border border-neutral-200 object-contain bg-neutral-50"
              />
            </section>
          )}

          {/* Landmark Voice Directions */}
          <section className="rounded-xl border border-neutral-300 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Landmark Directions ({distanceMeters}m)
              </span>
              <button
                type="button"
                onClick={speakDirections}
                disabled={!steps.length}
                className="flex items-center gap-1 rounded-md bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-800 hover:bg-neutral-200 disabled:opacity-40"
              >
                <Volume2 className="h-3.5 w-3.5" /> Read Aloud
              </button>
            </div>
            {steps.length ? (
              <ol className="space-y-1.5 text-xs text-neutral-700">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono font-bold text-blue-600">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-neutral-500">Pick two different spaces to calculate a route.</p>
            )}
          </section>

          {/* Accessibility Readiness Card */}
          <section className="rounded-xl border border-neutral-300 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Accessibility Audit
              </span>
              <span className={`rounded-full ${audit.score >= 75 ? "bg-emerald-100 text-emerald-800" : audit.score >= 50 ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"} px-2.5 py-0.5 font-mono text-xs font-bold`}>
                {audit.score}% Ready
              </span>
            </div>
            <ul className="space-y-1.5 text-xs">
              {audit.checks.map((c) => (
                <li key={c.label} className="flex items-center justify-between text-neutral-700">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className={`h-3.5 w-3.5 ${c.pass ? 'text-emerald-600' : 'text-neutral-300'}`} />
                    {c.label}
                  </span>
                  <span className="font-mono text-[11px] text-neutral-500">{c.detail}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        {/* Right Main Viewport */}
        <section className="lg:col-span-8">
          <div className="h-full min-h-[520px] rounded-xl border border-neutral-300 bg-white p-3">
            {viewMode === '3d' ? (
              <Floorplan3D
                floorplan={floorplan}
                startRoomId={startRoomId}
                endRoomId={endRoomId}
                activeRoute={activeRoute}
                onSelectRoom={handleSelectRoom}
              />
            ) : (
              <TactileCanvas
                floorplan={floorplan}
                startRoomId={startRoomId}
                endRoomId={endRoomId}
                activeRoute={activeRoute}
                voiceEnabled={voiceEnabled}
                highContrast={highContrast}
                onSelectRoom={handleSelectRoom}
              />
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
