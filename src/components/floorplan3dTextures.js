import * as THREE from 'three';

/**
 * Procedural architectural CanvasTextures (zero external image fetches).
 */

export function createTileTexture(baseHex = '#E5E7EB', groutHex = '#CBD5E1', repeatX = 4, repeatY = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle terrazzo speckle
  for (let i = 0; i < 160; i++) {
    const x = (i * 47) % 128;
    const y = (i * 73) % 128;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(20,27,45,0.06)' : 'rgba(255,255,255,0.28)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Tile grout lines
  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 62, 62);
  ctx.strokeRect(65, 1, 62, 62);
  ctx.strokeRect(1, 65, 62, 62);
  ctx.strokeRect(65, 65, 62, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createTactileStripTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, 128, 64);

  // Raised parallel tactile guide ribs
  ctx.fillStyle = '#CA8A04';
  for (let y = 8; y < 64; y += 12) {
    ctx.fillRect(0, y, 128, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createWindowGridTexture(tintHex = '#2563EB') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, 0, 128, 64);

  // Architectural glass diagonal sheen
  const grad = ctx.createLinearGradient(0, 0, 128, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.28)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.04)');
  grad.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);

  // Window mullions
  ctx.strokeStyle = tintHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 60);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(42, 64);
  ctx.moveTo(86, 0);
  ctx.lineTo(86, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createExitSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#059669';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 122, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 64, 25);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}