/**
 * TactileGrid — Shared Normalized Blueprint Contract & Route Engine
 * All coordinates are normalized to 0..1000 space (top-left origin).
 * Strictly fictional sample data (no real people, IDs, or addresses).
 */

export const ROOM_TYPE_META = {
  room: {
    label: 'Room',
    color: '#2563EB',
    padColor: '#DBEAFE',
    wallColor: '#1E40AF',
    tactileFill: '#0F1F40',
    tactileStroke: '#60A5FA',
    wallHeight: 7.2,
    freq: 392,
  },
  corridor: {
    label: 'Corridor',
    color: '#64748B',
    padColor: '#E2E8F0',
    wallColor: '#94A3B8',
    tactileFill: '#111827',
    tactileStroke: '#CBD5E1',
    wallHeight: 1.4,
    freq: 261.63,
  },
  exit: {
    label: 'Exit',
    color: '#10B981',
    padColor: '#D1FAE5',
    wallColor: '#047857',
    tactileFill: '#052E23',
    tactileStroke: '#34D399',
    wallHeight: 5.5,
    freq: 523.25,
  },
  stairs: {
    label: 'Stairs',
    color: '#F59E0B',
    padColor: '#FEF3C7',
    wallColor: '#B45309',
    tactileFill: '#312004',
    tactileStroke: '#FBBF24',
    wallHeight: 6.4,
    freq: 440,
  },
  elevator: {
    label: 'Elevator',
    color: '#D97706',
    padColor: '#FDE68A',
    wallColor: '#92400E',
    tactileFill: '#331E06',
    tactileStroke: '#FCD34D',
    wallHeight: 8.6,
    freq: 493.88,
  },
  restroom: {
    label: 'Restroom',
    color: '#0891B2',
    padColor: '#CFFAFE',
    wallColor: '#0E7490',
    tactileFill: '#062632',
    tactileStroke: '#22D3EE',
    wallHeight: 6.2,
    freq: 349.23,
  },
};

export const SAMPLE_FLOORPLANS = [
  {
    id: 'campus-block-fictional',
    shortLabel: 'Campus Block',
    name: 'Innovation Block — Level 3 (Sample)',
    subtitle: 'Academic Building · 10 Zones',
    gridWidth: 1000,
    gridHeight: 1000,
    defaultStartId: 'cb-exit-main',
    defaultEndId: 'cb-lab-302',
    rooms: [
      { id: 'cb-exit-north', name: 'North Exit', type: 'exit', x: 390, y: 40, width: 220, height: 110 },
      { id: 'cb-hall-a', name: 'Lecture Hall A', type: 'room', x: 60, y: 120, width: 310, height: 240 },
      { id: 'cb-lab-302', name: 'Robotics Lab 302', type: 'room', x: 630, y: 120, width: 310, height: 240 },
      { id: 'cb-corridor', name: 'Central Corridor', type: 'corridor', x: 390, y: 150, width: 220, height: 670 },
      { id: 'cb-study', name: 'Study Commons', type: 'room', x: 60, y: 380, width: 310, height: 210 },
      { id: 'cb-elevator', name: 'Elevator Core', type: 'elevator', x: 630, y: 380, width: 150, height: 140 },
      { id: 'cb-stairs', name: 'East Stairs', type: 'stairs', x: 790, y: 380, width: 150, height: 140 },
      { id: 'cb-lab-301', name: 'Design Lab 301', type: 'room', x: 60, y: 610, width: 310, height: 210 },
      { id: 'cb-restroom', name: 'Restrooms', type: 'restroom', x: 630, y: 540, width: 310, height: 220 },
      { id: 'cb-exit-main', name: 'Main Entrance', type: 'exit', x: 390, y: 820, width: 220, height: 140 },
    ],
  },
  {
    id: 'metro-station-fictional',
    shortLabel: 'Metro Station',
    name: 'Harbor Line — Concourse (Sample)',
    subtitle: 'Transit Hub · 10 Zones',
    gridWidth: 1000,
    gridHeight: 1000,
    defaultStartId: 'ms-exit-west',
    defaultEndId: 'ms-platform-n',
    rooms: [
      { id: 'ms-platform-n', name: 'North Platform', type: 'corridor', x: 100, y: 50, width: 800, height: 170 },
      { id: 'ms-lift', name: 'Platform Lift', type: 'elevator', x: 420, y: 230, width: 160, height: 130 },
      { id: 'ms-stairs', name: 'Escalator / Stairs', type: 'stairs', x: 610, y: 230, width: 200, height: 130 },
      { id: 'ms-help', name: 'Help Desk', type: 'room', x: 190, y: 230, width: 200, height: 130 },
      { id: 'ms-ticket-hall', name: 'Ticket Hall', type: 'corridor', x: 170, y: 380, width: 660, height: 240 },
      { id: 'ms-exit-west', name: 'West Street Gate', type: 'exit', x: 30, y: 420, width: 130, height: 160 },
      { id: 'ms-exit-east', name: 'East Plaza Gate', type: 'exit', x: 840, y: 420, width: 130, height: 160 },
      { id: 'ms-fare', name: 'Fare Office', type: 'room', x: 170, y: 640, width: 240, height: 160 },
      { id: 'ms-restroom', name: 'Restrooms', type: 'restroom', x: 590, y: 640, width: 240, height: 160 },
      { id: 'ms-platform-s', name: 'South Passage', type: 'corridor', x: 170, y: 820, width: 660, height: 120 },
    ],
  },
  {
    id: 'hospital-wing-fictional',
    shortLabel: 'Hospital Wing',
    name: 'Outpatient East — Ground (Sample)',
    subtitle: 'Medical Clinic · 10 Zones',
    gridWidth: 1000,
    gridHeight: 1000,
    defaultStartId: 'hw-exit-main',
    defaultEndId: 'hw-imaging',
    rooms: [
      { id: 'hw-imaging', name: 'Imaging Suite', type: 'room', x: 60, y: 70, width: 320, height: 220 },
      { id: 'hw-exit-amb', name: 'Ambulance Exit', type: 'exit', x: 420, y: 50, width: 160, height: 130 },
      { id: 'hw-elevator', name: 'Elevator Bank', type: 'elevator', x: 620, y: 70, width: 160, height: 150 },
      { id: 'hw-restroom', name: 'Restrooms', type: 'restroom', x: 790, y: 70, width: 150, height: 220 },
      { id: 'hw-corridor', name: 'East Corridor', type: 'corridor', x: 60, y: 310, width: 880, height: 160 },
      { id: 'hw-triage', name: 'Triage Bay', type: 'room', x: 60, y: 490, width: 270, height: 220 },
      { id: 'hw-waiting', name: 'Waiting Lounge', type: 'room', x: 350, y: 490, width: 290, height: 220 },
      { id: 'hw-pharmacy', name: 'Pharmacy', type: 'room', x: 660, y: 490, width: 280, height: 220 },
      { id: 'hw-reception', name: 'Reception Desk', type: 'room', x: 350, y: 730, width: 290, height: 110 },
      { id: 'hw-exit-main', name: 'Main Lobby Exit', type: 'exit', x: 370, y: 860, width: 250, height: 100 },
    ],
  },
];

function getCenter(room) {
  return {
    x: room.x + room.width / 2,
    y: room.y + room.height / 2,
  };
}

function getRectGap(a, b) {
  const dx = Math.max(0, Math.max(a.x - (b.x + b.width), b.x - (a.x + a.width)));
  const dy = Math.max(0, Math.max(a.y - (b.y + b.height), b.y - (a.y + a.height)));
  return Math.hypot(dx, dy);
}

function getSharedPortal(a, b) {
  const overlapXStart = Math.max(a.x, b.x);
  const overlapXEnd = Math.min(a.x + a.width, b.x + b.width);
  const overlapYStart = Math.max(a.y, b.y);
  const overlapYEnd = Math.min(a.y + a.height, b.y + b.height);

  // Horizontal edge adjacency
  if (overlapXEnd - overlapXStart >= 24) {
    const midX = (overlapXStart + overlapXEnd) / 2;
    const edgeY = a.y < b.y ? (a.y + a.height + b.y) / 2 : (b.y + b.height + a.y) / 2;
    return { x: midX, y: edgeY };
  }
  // Vertical edge adjacency
  if (overlapYEnd - overlapYStart >= 24) {
    const midY = (overlapYStart + overlapYEnd) / 2;
    const edgeX = a.x < b.x ? (a.x + a.width + b.x) / 2 : (b.x + b.width + a.x) / 2;
    return { x: edgeX, y: midY };
  }
  const ca = getCenter(a);
  const cb = getCenter(b);
  return { x: (ca.x + cb.x) / 2, y: (ca.y + cb.y) / 2 };
}

function compassDirection(dx, dy) {
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle >= -45 && angle < 45) return 'east';
  if (angle >= 45 && angle < 135) return 'south';
  if (angle >= -135 && angle < -45) return 'north';
  return 'west';
}

function relativeTurn(prevVec, nextVec) {
  const cross = prevVec.x * nextVec.y - prevVec.y * nextVec.x;
  const dot = prevVec.x * nextVec.x + prevVec.y * nextVec.y;
  const angle = (Math.atan2(cross, dot) * 180) / Math.PI;
  if (Math.abs(angle) < 28) return 'continue straight';
  return angle > 0 ? 'turn right' : 'turn left';
}

function dedupePoints(points) {
  const out = [];
  for (const pt of points) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 14) {
      out.push({ x: Math.round(pt.x), y: Math.round(pt.y) });
    }
  }
  return out;
}

function findNearbyLandmark(rooms, point, excludeIds) {
  let best = null;
  let bestDist = 260;
  for (const r of rooms) {
    if (excludeIds.has(r.id)) continue;
    if (!['elevator', 'stairs', 'restroom', 'exit'].includes(r.type) && !/desk|reception/i.test(r.name)) {
      continue;
    }
    const c = getCenter(r);
    const d = Math.hypot(c.x - point.x, c.y - point.y);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

/**
 * Shortest-path router + plain-language landmark instruction generator.
 * Works on ANY floorplan matching the shared 0..1000 contract.
 */
export function computeRoute(floorplan, startRoomId, endRoomId) {
  if (!floorplan || !Array.isArray(floorplan.rooms) || floorplan.rooms.length === 0) {
    return { routePoints: [], instructions: [], distanceMeters: 0, roomPath: [] };
  }

  const rooms = floorplan.rooms;
  const startRoom = rooms.find((r) => r.id === startRoomId);
  const endRoom = rooms.find((r) => r.id === endRoomId);

  if (!startRoom || !endRoom) {
    return { routePoints: [], instructions: [], distanceMeters: 0, roomPath: [] };
  }

  if (startRoom.id === endRoom.id) {
    const c = getCenter(startRoom);
    return {
      routePoints: [{ x: Math.round(c.x), y: Math.round(c.y) }],
      instructions: [`You are already at ${startRoom.name}.`],
      distanceMeters: 0,
      roomPath: [startRoom],
    };
  }

  // Build adjacency graph weighted to prefer corridors
  const adj = new Map();
  for (const r of rooms) adj.set(r.id, []);

  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i];
      const b = rooms[j];
      const gap = getRectGap(a, b);
      // Connect rooms within 55 blueprint units (walls/doorways)
      if (gap <= 55) {
        const ca = getCenter(a);
        const cb = getCenter(b);
        const baseDist = Math.hypot(ca.x - cb.x, ca.y - cb.y);
        const corridorBonus = a.type === 'corridor' || b.type === 'corridor' ? 0.62 : 1.05;
        const w = baseDist * corridorBonus + gap * 1.5;
        adj.get(a.id).push({ id: b.id, weight: w });
        adj.get(b.id).push({ id: a.id, weight: w });
      }
    }
  }

  // Dijkstra shortest path
  const dist = new Map();
  const prev = new Map();
  const unvisited = new Set(rooms.map((r) => r.id));
  for (const r of rooms) dist.set(r.id, Infinity);
  dist.set(startRoom.id, 0);

  while (unvisited.size > 0) {
    let currId = null;
    let best = Infinity;
    for (const id of unvisited) {
      if (dist.get(id) < best) {
        best = dist.get(id);
        currId = id;
      }
    }
    if (currId === null || currId === endRoom.id || best === Infinity) break;
    unvisited.delete(currId);

    for (const edge of adj.get(currId) || []) {
      if (!unvisited.has(edge.id)) continue;
      const alt = best + edge.weight;
      if (alt < dist.get(edge.id)) {
        dist.set(edge.id, alt);
        prev.set(edge.id, currId);
      }
    }
  }

  const roomPath = [];
  if (prev.has(endRoom.id)) {
    let cur = endRoom.id;
    while (cur) {
      const r = rooms.find((item) => item.id === cur);
      if (r) roomPath.unshift(r);
      cur = prev.get(cur);
    }
  } else {
    // Graceful fallback if rooms are disconnected (e.g. sparse uploaded image)
    roomPath.push(startRoom, endRoom);
  }

  // Convert room path into crisp waypoint polyline routed through shared portals & corridor spines
  const rawPoints = [getCenter(roomPath[0])];
  for (let i = 0; i < roomPath.length - 1; i++) {
    const a = roomPath[i];
    const b = roomPath[i + 1];
    const portal = getSharedPortal(a, b);

    // If entering/leaving a corridor, add an orthogonal projection along the corridor centerline
    if (a.type === 'corridor' && b.type !== 'corridor') {
      const isVertical = a.height >= a.width;
      const spine = isVertical
        ? { x: a.x + a.width / 2, y: portal.y }
        : { x: portal.x, y: a.y + a.height / 2 };
      rawPoints.push(spine);
    }

    rawPoints.push(portal);

    if (b.type === 'corridor' && a.type !== 'corridor') {
      const isVertical = b.height >= b.width;
      const spine = isVertical
        ? { x: b.x + b.width / 2, y: portal.y }
        : { x: portal.x, y: b.y + b.height / 2 };
      rawPoints.push(spine);
    }
  }
  rawPoints.push(getCenter(roomPath[roomPath.length - 1]));

  const routePoints = dedupePoints(rawPoints);

  // Calculate approximate real-world meters (1000 units ~ 40m floorplate)
  let totalUnits = 0;
  for (let i = 0; i < routePoints.length - 1; i++) {
    totalUnits += Math.hypot(
      routePoints[i + 1].x - routePoints[i].x,
      routePoints[i + 1].y - routePoints[i].y
    );
  }
  const distanceMeters = Math.max(4, Math.round(totalUnits * 0.04));

  // Build plain-language landmark instructions
  const instructions = [];
  const usedLandmarks = new Set([startRoom.id, endRoom.id]);
  instructions.push(`Start at ${startRoom.name} (${ROOM_TYPE_META[startRoom.type]?.label || 'Zone'}).`);

  if (roomPath.length === 2) {
    const ca = getCenter(startRoom);
    const cb = getCenter(endRoom);
    const dir = compassDirection(cb.x - ca.x, cb.y - ca.y);
    instructions.push(`Head ${dir} approximately ${distanceMeters} meters directly to ${endRoom.name}.`);
  } else {
    for (let i = 1; i < roomPath.length - 1; i++) {
      const prevRoom = roomPath[i - 1];
      const currRoom = roomPath[i];
      const nextRoom = roomPath[i + 1];

      const p0 = getCenter(prevRoom);
      const p1 = getCenter(currRoom);
      const p2 = getCenter(nextRoom);

      const v1 = { x: p1.x - p0.x, y: p1.y - p0.y };
      const v2 = { x: p2.x - p1.x, y: p2.y - p1.y };
      const dir = compassDirection(v1.x, v1.y);
      const turn = relativeTurn(v1, v2);
      const segMeters = Math.max(3, Math.round(Math.hypot(v1.x, v1.y) * 0.04));

      const nearby = findNearbyLandmark(rooms, p1, new Set([...usedLandmarks, currRoom.id]));
      let landmarkText = '';
      if (nearby) {
        landmarkText = ` near ${nearby.name}`;
        usedLandmarks.add(nearby.id);
      }

      if (currRoom.type === 'corridor') {
        instructions.push(
          `Walk ${dir} through ${currRoom.name} (~${segMeters}m)${landmarkText}, then ${turn} toward ${nextRoom.name}.`
        );
      } else {
        instructions.push(
          `Pass through ${currRoom.name} heading ${dir} (~${segMeters}m)${landmarkText}, then ${turn}.`
        );
      }
    }
  }

  instructions.push(
    `Arrive at ${endRoom.name}. Total estimated distance: ~${distanceMeters} meters.`
  );

  return { routePoints, instructions, distanceMeters, roomPath };
}