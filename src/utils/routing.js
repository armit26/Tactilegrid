export function getRoomCenter(room) {
  return {
    x: Math.round(room.x + room.width / 2),
    y: Math.round(room.y + room.height / 2),
  }
}

export function computeRoute(floorplan, startRoomId, endRoomId) {
  if (!floorplan?.rooms?.length || !startRoomId || !endRoomId || startRoomId === endRoomId) {
    return { points: [], steps: [], distanceMeters: 0 }
  }

  const start = floorplan.rooms.find((r) => r.id === startRoomId)
  const end = floorplan.rooms.find((r) => r.id === endRoomId)
  if (!start || !end) return { points: [], steps: [], distanceMeters: 0 }

  const startPt = getRoomCenter(start)
  const endPt = getRoomCenter(end)
  const corridor = floorplan.rooms.find((r) => r.type === 'corridor')

  let points = [startPt, endPt]

  if (corridor) {
    const isHorizontal = corridor.width >= corridor.height
    if (isHorizontal) {
      const cy = Math.round(corridor.y + corridor.height / 2)
      const clampedStartX = Math.max(corridor.x + 25, Math.min(corridor.x + corridor.width - 25, startPt.x))
      const clampedEndX = Math.max(corridor.x + 25, Math.min(corridor.x + corridor.width - 25, endPt.x))
      points = [
        startPt,
        { x: clampedStartX, y: cy },
        { x: clampedEndX, y: cy },
        endPt,
      ]
    } else {
      const cx = Math.round(corridor.x + corridor.width / 2)
      const clampedStartY = Math.max(corridor.y + 25, Math.min(corridor.y + corridor.height - 25, startPt.y))
      const clampedEndY = Math.max(corridor.y + 25, Math.min(corridor.y + corridor.height - 25, endPt.y))
      points = [
        startPt,
        { x: cx, y: clampedStartY },
        { x: cx, y: clampedEndY },
        endPt,
      ]
    }
  }

  let totalUnits = 0
  for (let i = 1; i < points.length; i++) {
    totalUnits += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  const distanceMeters = Math.max(3, Math.round(totalUnits * 0.045))

  const dx = endPt.x - startPt.x
  const dy = endPt.y - startPt.y
  const horizontalDir = Math.abs(dx) < 40 ? '' : dx > 0 ? 'East (right)' : 'West (left)'
  const entrySide = dy < 0 ? 'on your north side' : 'on your south side'

  const passedLandmarks = floorplan.rooms
    .filter((r) => r.id !== start.id && r.id !== end.id && r.type !== 'corridor')
    .filter((r) => {
      const rc = getRoomCenter(r)
      const minX = Math.min(startPt.x, endPt.x)
      const maxX = Math.max(startPt.x, endPt.x)
      return rc.x > minX + 30 && rc.x < maxX - 30
    })
    .slice(0, 2)
    .map((r) => r.name)

  const steps = [
    `Start at ${start.name}.`,
    corridor
      ? `Step out into ${corridor.name}${horizontalDir ? ` and follow the tactile guide ${horizontalDir}` : ''}.`
      : `Head toward ${end.name}.`,
    ...(passedLandmarks.length ? [`Pass ${passedLandmarks.join(' and ')} along the corridor.`] : []),
    `Turn into ${end.name} (${entrySide}). Total distance approx. ${distanceMeters} meters.`,
  ]

  return { points, steps, distanceMeters }
}

export function auditAccessibility(floorplan) {
  const rooms = floorplan?.rooms || []
  const exits = rooms.filter((r) => r.type === 'exit')
  const elevators = rooms.filter((r) => r.type === 'elevator')
  const restrooms = rooms.filter((r) => r.type === 'restroom')
  const corridors = rooms.filter((r) => r.type === 'corridor')

  const checks = [
    { label: 'Dual Emergency Exits', pass: exits.length >= 2, detail: `${exits.length} exit(s) mapped` },
    { label: 'Step-Free Elevator Access', pass: elevators.length >= 1, detail: elevators.length ? 'Elevator detected' : 'No elevator mapped' },
    { label: 'Wide Tactile Corridor', pass: corridors.some((c) => Math.min(c.width, c.height) >= 120), detail: corridors.length ? 'Clear spine path' : 'No corridor' },
    { label: 'Accessible Restroom', pass: restrooms.length >= 1, detail: restrooms.length ? 'Marked on plan' : 'Not marked' },
  ]

  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100)
  return { score, checks }
}
