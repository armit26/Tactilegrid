import { useEffect, useMemo, useRef, useState } from 'react'

const TYPE_STYLES = {
  standard: {
    bg: '#F4F3EE',
    grid: '#E5E2D9',
    room: '#FFFFFF',
    corridor: '#ECE9E1',
    exit: '#DCFCE7',
    stairs: '#FEF3C7',
    elevator: '#FFEDD5',
    restroom: '#CCFBF1',
    border: '#1C1917',
    text: '#1C1917',
    labelBg: 'rgba(255, 255, 255, 0.90)',
    route: '#2563EB',
    start: '#059669',
    end: '#EA580C',
  },
  highContrast: {
    bg: '#09090B',
    grid: '#27272A',
    room: '#18181B',
    corridor: '#27272A',
    exit: '#064E3B',
    stairs: '#78350F',
    elevator: '#7C2D12',
    restroom: '#134E4A',
    border: '#FACC15',
    text: '#FEF08A',
    labelBg: 'rgba(9, 9, 11, 0.90)',
    route: '#38BDF8',
    start: '#4ADE80',
    end: '#FB923C',
  },
}

function getWrappedLines(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let current = ''
  for (const word of words) {
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, 3)
}

export default function TactileCanvas({
  floorplan,
  startRoomId,
  endRoomId,
  activeRoute = [],
  voiceEnabled = true,
  highContrast = false,
  onSelectRoom,
}) {
  const containerRef = useRef(null)
  const canvasRef = useRef(null)
  const audioCtxRef = useRef(null)
  const lastRoomRef = useRef(null)
  const lastBuzzRef = useRef(0)
  const pointerDownPos = useRef(null)

  const [hoveredRoom, setHoveredRoom] = useState(null)
  const [cursorGrid, setCursorGrid] = useState(null)
  const [wallHit, setWallHit] = useState(false)

  // Draw corridors first, then larger blocks underneath smaller blocks
  const orderedRooms = useMemo(() => {
    return [...(floorplan?.rooms || [])].sort((a, b) => {
      if (a.type === 'corridor' && b.type !== 'corridor') return -1
      if (b.type === 'corridor' && a.type !== 'corridor') return 1
      return b.width * b.height - a.width * a.height
    })
  }, [floorplan])

  // Reset hover pill & audio tracker whenever user switches or uploads a map
  useEffect(() => {
    setHoveredRoom(null)
    setCursorGrid(null)
    setWallHit(false)
    lastRoomRef.current = null
  }, [floorplan?.id])

  const playTone = (freq, duration = 0.055, type = 'sine', gainVal = 0.08) => {
    if (!voiceEnabled) return
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx()
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') ctx.resume()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.value = freq
      gain.gain.setValueAtTime(gainVal, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + duration)
    } catch {
      // Ignore audio autoplay blocks until user interacts
    }
  }

  const speakText = (text) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = 1.08
    window.speechSynthesis.speak(utter)
  }

  const clientToGrid = (clientX, clientY) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 1000
    const y = ((clientY - rect.top) / rect.height) * 1000
    return { x, y }
  }

  // Hit-test topmost (smallest / non-corridor) room first
  const findRoomAt = (gx, gy) => {
    for (let i = orderedRooms.length - 1; i >= 0; i--) {
      const r = orderedRooms[i]
      if (gx >= r.x && gx <= r.x + r.width && gy >= r.y && gy <= r.y + r.height) {
        return r
      }
    }
    return null
  }

  const isNearWall = (gx, gy, room) => {
    if (!room) return true
    const edgeThreshold = 14
    return (
      gx - room.x < edgeThreshold ||
      room.x + room.width - gx < edgeThreshold ||
      gy - room.y < edgeThreshold ||
      room.y + room.height - gy < edgeThreshold
    )
  }

  const handlePointerMove = (e) => {
    const pt = clientToGrid(e.clientX, e.clientY)
    if (!pt) return
    setCursorGrid(pt)

    const room = findRoomAt(pt.x, pt.y)
    setHoveredRoom(room || null)

    const hittingWall = isNearWall(pt.x, pt.y, room)
    setWallHit(hittingWall)

    const now = Date.now()
    if (hittingWall && now - lastBuzzRef.current > 210) {
      lastBuzzRef.current = now
      playTone(105, 0.045, 'sawtooth', 0.05)
      navigator.vibrate?.(20)
    }

    if (room && room.id !== lastRoomRef.current) {
      lastRoomRef.current = room.id
      playTone(room.type === 'exit' ? 760 : 520, 0.07, 'triangle', 0.06)
      speakText(`${room.name}. ${room.type === 'exit' ? 'Emergency exit.' : ''}`)
    } else if (!room) {
      lastRoomRef.current = null
    }
  }

  const handlePointerDown = (e) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY }
    handlePointerMove(e)
  }

  const handlePointerUp = (e) => {
    if (!pointerDownPos.current) return
    const dist = Math.hypot(e.clientX - pointerDownPos.current.x, e.clientY - pointerDownPos.current.y)
    pointerDownPos.current = null
    if (dist < 10) {
      const pt = clientToGrid(e.clientX, e.clientY)
      if (!pt) return
      const room = findRoomAt(pt.x, pt.y)
      if (room && onSelectRoom) onSelectRoom(room)
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const draw = () => {
      const rect = container.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const size = Math.max(300, Math.min(rect.width, rect.height || rect.width))
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)

      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const w = rect.width
      const h = rect.height
      const sx = w / 1000
      const sy = h / 1000
      const theme = highContrast ? TYPE_STYLES.highContrast : TYPE_STYLES.standard

      ctx.fillStyle = theme.bg
      ctx.fillRect(0, 0, w, h)

      // Subtle architectural grid
      ctx.strokeStyle = theme.grid
      ctx.lineWidth = 1
      for (let g = 0; g <= 1000; g += 50) {
        ctx.beginPath()
        ctx.moveTo(g * sx, 0)
        ctx.lineTo(g * sx, h)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, g * sy)
        ctx.lineTo(w, g * sy)
        ctx.stroke()
      }

      // Pass 1: Room fills & borders
      orderedRooms.forEach((room) => {
        const rx = room.x * sx
        const ry = room.y * sy
        const rw = room.width * sx
        const rh = room.height * sy
        const isStart = room.id === startRoomId
        const isEnd = room.id === endRoomId
        const isHovered = hoveredRoom?.id === room.id

        ctx.fillStyle = theme[room.type] || theme.room
        ctx.fillRect(rx, ry, rw, rh)

        if (room.type === 'corridor') {
          ctx.fillStyle = highContrast ? 'rgba(250,204,21,0.22)' : 'rgba(28,25,23,0.14)'
          for (let dx = rx + 12; dx < rx + rw - 8; dx += 18) {
            for (let dy = ry + 12; dy < ry + rh - 8; dy += 18) {
              ctx.beginPath()
              ctx.arc(dx, dy, 1.5, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        }

        ctx.strokeStyle = isStart ? theme.start : isEnd ? theme.end : theme.border
        ctx.lineWidth = isStart || isEnd ? 4 : isHovered ? 3.5 : room.type === 'corridor' ? 1.5 : 2.5
        ctx.strokeRect(rx, ry, rw, rh)
      })

      // Pass 2: Active Route underneath labels
      if (activeRoute.length >= 2) {
        ctx.strokeStyle = theme.route
        ctx.lineWidth = 4.5
        ctx.setLineDash([10, 6])
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        activeRoute.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(pt.x * sx, pt.y * sy)
          else ctx.lineTo(pt.x * sx, pt.y * sy)
        })
        ctx.stroke()
        ctx.setLineDash([])

        const first = activeRoute[0]
        const last = activeRoute[activeRoute.length - 1]
        ctx.fillStyle = theme.start
        ctx.beginPath()
        ctx.arc(first.x * sx, first.y * sy, 7, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = theme.end
        ctx.beginPath()
        ctx.arc(last.x * sx, last.y * sy, 7, 0, Math.PI * 2)
        ctx.fill()
      }

      // Pass 3: Room Labels clipped cleanly inside each room box
      orderedRooms.forEach((room) => {
        const rx = room.x * sx
        const ry = room.y * sy
        const rw = room.width * sx
        const rh = room.height * sy
        const isStart = room.id === startRoomId
        const isEnd = room.id === endRoomId

        const baseSize = Math.max(9.5, Math.min(12.5, size * 0.021))
        const fontSize = Math.max(8, Math.min(baseSize, rw / 7.2, rh / 3.4))
        const lineHeight = fontSize + 3

        ctx.save()
        ctx.beginPath()
        ctx.rect(rx + 2, ry + 2, Math.max(0, rw - 4), Math.max(0, rh - 4))
        ctx.clip()

        ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        const lines = getWrappedLines(ctx, room.name, Math.max(28, rw - 12))
        const maxLineWidth = Math.max(...lines.map((l) => ctx.measureText(l).width), 24)
        const extraBadgeH = isStart || isEnd ? 13 : 0
        const blockHeight = lines.length * lineHeight + extraBadgeH
        const cx = rx + rw / 2
        const cy = ry + rh / 2

        const pillW = Math.min(rw - 6, maxLineWidth + 10)
        const pillH = Math.min(rh - 6, blockHeight + 6)
        ctx.fillStyle = theme.labelBg
        ctx.fillRect(cx - pillW / 2, cy - pillH / 2, pillW, pillH)

        const startY = cy - blockHeight / 2 + lineHeight / 2
        ctx.fillStyle = theme.text
        lines.forEach((line, idx) => {
          ctx.fillText(line, cx, startY + idx * lineHeight)
        })

        if (isStart || isEnd) {
          ctx.fillStyle = isStart ? theme.start : theme.end
          ctx.font = `700 ${Math.max(8, fontSize - 1.5)}px ui-monospace, monospace`
          ctx.fillText(isStart ? 'START' : 'DEST', cx, startY + lines.length * lineHeight + 1)
        }

        ctx.restore()
      })

      // Live tactile probe halo
      if (cursorGrid) {
        ctx.beginPath()
        ctx.arc(cursorGrid.x * sx, cursorGrid.y * sy, wallHit ? 14 : 10, 0, Math.PI * 2)
        ctx.strokeStyle = wallHit ? '#EF4444' : theme.route
        ctx.lineWidth = 2.5
        ctx.stroke()
      }
    }

    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(container)
    return () => ro.disconnect()
  }, [orderedRooms, startRoomId, endRoomId, activeRoute, highContrast, hoveredRoom, cursorGrid, wallHit])

  return (
    <div ref={containerRef} className="relative h-full min-h-[480px] w-full select-none overflow-hidden rounded-xl border border-neutral-300">
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setCursorGrid(null)
          setHoveredRoom(null)
          setWallHit(false)
        }}
        className="h-full w-full touch-none cursor-crosshair"
      />
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        <span className="rounded-md border border-neutral-900/15 bg-white/95 px-2.5 py-1 font-mono text-xs font-semibold text-neutral-900 shadow-xs">
          {hoveredRoom ? `${hoveredRoom.name} (${hoveredRoom.type})` : 'Drag across map to hear rooms & feel walls'}
        </span>
        {wallHit && (
          <span className="rounded-md bg-red-600 px-2 py-1 font-mono text-[11px] font-bold text-white">
            WALL BOUNDARY
          </span>
        )}
      </div>
    </div>
  )
}
