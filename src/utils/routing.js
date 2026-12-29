const center = (r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })

function compassDir(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'East (right)' : 'West (left)'
  return dy >= 0 ? 'South (down)' : 'North (up)'
}

export function computeRoute(floorplan, startId, endId) {
  const rooms = floorplan?.rooms || []
  const start = rooms.find((r) => r.id === startId) || rooms[0]
  const end = rooms.find((r) => r.id === endId) || rooms[rooms.length - 1]
  if (!start || !end || start.id === end.id) {
    return { points: start ? [center(start)] : [], steps: ['Select two different spaces to compute a route.'], distanceMeters: 0 }
  }

  const sC = center(start)
  const eC = center(end)
  const corridor = rooms.find((r) => r.type === 'corridor')
  const directDist = Math.hypot(eC.x - sC.x, eC.y - sC.y)

  let points = []
  let steps = []

  // Direct route if spaces are close or no corridor exists
  if (!corridor || start.id === corridor.id || end.id === corridor.id || directDist < 240) {
    points = [sC, eC]
    steps = [
      `Start at ${start.name}.`,
      `Head ${compassDir(sC, eC)} directly toward ${end.name}.`,
    ]
  } else {
    const cC = center(corridor)
    const horizontal = corridor.width >= corridor.height
    const p1 = horizontal ? { x: sC.x, y: cC.y } : { x: cC.x, y: sC.y }
    const p2 = horizontal ? { x: eC.x, y: cC.y } : { x: cC.x, y: eC.y }
    points = [sC, p1, p2, eC]

    const passed = rooms.filter((r) => {
      if (r.id === start.id || r.id === end.id || r.id === corridor.id) return false
      const rc = center(r)
      if (horizontal) return rc.x > Math.min(p1.x, p2.x) && rc.x < Math.max(p1.x, p2.x)
      return rc.y > Math.min(p1.y, p2.y) && rc.y < Math.max(p1.y, p2.y)
    })

    steps = [
      `Start at ${start.name}.`,
      `Enter ${corridor.name} and follow the tactile guide ${compassDir(p1, p2)}.`,
    ]
    if (passed.length) {
      steps.push(`Pass ${passed.slice(0, 3).map((r) => r.name).join(', ')} along the path.`)
    }
    steps.push(`Turn into ${end.name}.`)
  }

  let pxDist = 0
  for (let i = 1; i < points.length; i++) {
    pxDist += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  const distanceMeters = Math.max(2, Math.round(pxDist * 0.05))
  steps[steps.length - 1] += ` Total distance approx. ${distanceMeters} meters.`

  return { points, steps, distanceMeters }
}

export function auditAccessibility(floorplan) {
  const rooms = floorplan?.rooms || []
  const exits = rooms.filter((r) => r.type === 'exit')
  const corridors = rooms.filter((r) => r.type === 'corridor')
  const elevators = rooms.filter((r) => r.type === 'elevator')
  const stairs = rooms.filter((r) => r.type === 'stairs')
  const restrooms = rooms.filter((r) => r.type === 'restroom')

  const checks = [
    {
      label: 'Mapped Exit / Entry',
      pass: exits.length >= 1,
      detail: exits.length >= 2 ? `${exits.length} exit(s) mapped` : exits.length === 1 ? '1 exit mapped' : 'None detected',
    },
    {
      label: 'Step-Free Path',
      pass: elevators.length >= 1 || stairs.length === 0,
      detail: elevators.length >= 1 ? 'Elevator detected' : stairs.length === 0 ? 'Single-level / no stairs' : 'Stairs only',
    },
    {
      label: 'Navigable Corridor',
      pass: corridors.length >= 1 && corridors.some((c) => Math.min(c.width, c.height) >= 60),
      detail: corridors.length >= 1 ? 'Clear spine path' : 'Direct room layout',
    },
    {
      label: 'Accessible Restroom',
      pass: restrooms.length >= 1,
      detail: restrooms.length >= 1 ? 'Marked on plan' : 'Not labeled on map',
    },
  ]

  const passedCount = checks.filter((c) => c.pass).length
  const score = Math.round((passedCount / checks.length) * 100)
  return { score, checks }
}
