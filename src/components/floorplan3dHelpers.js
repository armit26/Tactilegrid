import * as THREE from 'three';

export const SCALE = 0.08;

export const TYPE_STYLE = {
  room: { pad: 0xdbeafe, wall: 0x2563eb, wallOpacity: 0.48, wallH: 6.4, edge: 0x1e3a8a, wallThick: 0.9 },
  corridor: { pad: 0xe2e8f0, wall: 0x64748b, wallOpacity: 0.34, wallH: 1.2, edge: 0x475569, wallThick: 0.55 },
  exit: { pad: 0xa7f3d0, wall: 0x10b981, wallOpacity: 0.62, wallH: 5.0, edge: 0x065f46, wallThick: 0.9 },
  stairs: { pad: 0xfde68a, wall: 0xf59e0b, wallOpacity: 0.64, wallH: 5.8, edge: 0x92400e, wallThick: 0.85 },
  elevator: { pad: 0xfcd34d, wall: 0xd97706, wallOpacity: 0.72, wallH: 7.8, edge: 0x78350f, wallThick: 0.95 },
  restroom: { pad: 0xa5f3fc, wall: 0x0891b2, wallOpacity: 0.56, wallH: 5.4, edge: 0x155e75, wallThick: 0.85 },
};

export const LEGEND_ITEMS = [
  { key: 'room', label: 'Room', swatch: '#2563EB' },
  { key: 'corridor', label: 'Corridor', swatch: '#94A3B8' },
  { key: 'exit', label: 'Exit / Start', swatch: '#10B981' },
  { key: 'stairs', label: 'Stairs / Lift', swatch: '#F59E0B' },
  { key: 'restroom', label: 'Restroom', swatch: '#0891B2' },
];

export const CAMERA_PRESETS = {
  isometric: { pos: new THREE.Vector3(54, 56, 66), target: new THREE.Vector3(0, 0, 0) },
  topDown: { pos: new THREE.Vector3(0, 108, 0.01), target: new THREE.Vector3(0, 0, 0) },
  reset: { pos: new THREE.Vector3(50, 52, 64), target: new THREE.Vector3(0, 0, 0) },
};

export const WALL_MODES = [
  { id: 'solid', label: 'Solid', mult: 1.0, opScale: 1.0 },
  { id: 'low', label: 'Low', mult: 0.4, opScale: 0.92 },
  { id: 'xray', label: 'X-Ray', mult: 0.85, opScale: 0.2 },
];

export function createLabelSprite(text, tagText, accentHex) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const dpr = 2;
  const padX = 14;
  const fontMain = '700 20px "Space Grotesk", system-ui, sans-serif';
  const fontTag = '700 12px "JetBrains Mono", monospace';

  ctx.font = fontMain;
  const mainW = ctx.measureText(text).width;
  ctx.font = fontTag;
  const tagW = tagText ? ctx.measureText(tagText).width + 16 : 0;

  const boxW = Math.max(96, Math.ceil(mainW + tagW + padX * 2));
  const boxH = 40;

  canvas.width = boxW * dpr;
  canvas.height = boxH * dpr;
  ctx.scale(dpr, dpr);

  const r = 6;
  ctx.fillStyle = tagText ? '#141B2D' : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = tagText ? accentHex : '#141B2D';
  ctx.lineWidth = tagText ? 2.4 : 1.5;

  ctx.beginPath();
  ctx.moveTo(r, 1);
  ctx.lineTo(boxW - r, 1);
  ctx.quadraticCurveTo(boxW - 1, 1, boxW - 1, r);
  ctx.lineTo(boxW - 1, boxH - r);
  ctx.quadraticCurveTo(boxW - 1, boxH - 1, boxW - r, boxH - 1);
  ctx.lineTo(r, boxH - 1);
  ctx.quadraticCurveTo(1, boxH - 1, 1, boxH - r);
  ctx.lineTo(1, r);
  ctx.quadraticCurveTo(1, 1, r, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(padX - 3, boxH / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = fontMain;
  ctx.fillStyle = tagText ? '#FFFFFF' : '#141B2D';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(text, padX + 7, boxH / 2 + 0.5);

  if (tagText) {
    ctx.font = fontTag;
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'right';
    ctx.fillText(tagText, boxW - padX + 4, boxH / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 1,
    depthTest: false,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  const worldScale = 0.072;
  sprite.scale.set(boxW * worldScale, boxH * worldScale, 1);
  sprite.renderOrder = 22;
  return { sprite, boxW, boxH };
}

export function disposeGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
        if (typeof m.dispose === 'function') m.dispose();
      });
    }
  });
  while (group.children.length > 0) group.remove(group.children[0]);
}