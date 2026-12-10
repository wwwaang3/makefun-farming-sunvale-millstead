/**
 * Procedural CanvasTextures, golden-hour cloud sky shader, and seamless meadow art.
 * Zero external image assets required.
 */

import * as THREE from 'three';

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainTextures() {
  return {
    grass: buildGrassTexture(),
    soilDry: buildSoilTexture(false),
    soilWet: buildSoilTexture(true),
    wood: buildWoodPlankTexture(),
    stone: buildStoneCobbleTexture(),
    pathStone: buildPathStoneTexture(),
    terracotta: buildTerracottaRoofTexture(),
    melon: buildMelonStripeTexture(),
    waterBump: buildWaterRippleTexture(),
  };
}

function buildGrassTexture() {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#73ad49';
  ctx.fillRect(0, 0, S, S);

  // Wrapped radial clover/moss washes eliminate tiled seams
  for (let i = 0; i < 95; i++) {
    const cx = (i * 173 + 41) % S;
    const cy = (i * 257 + 83) % S;
    const r = 28 + (i % 34);
    const tint = i % 3 === 0 ? '138,196,86' : i % 3 === 1 ? '94,150,56' : '156,204,96';
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
        const g = ctx.createRadialGradient(px, py, 2, px, py, r);
        g.addColorStop(0, `rgba(${tint},0.26)`);
        g.addColorStop(1, `rgba(${tint},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Organic grass blades & clover flecks
  for (let i = 0; i < 520; i++) {
    const x = (i * 103 + 17) % S;
    const y = (i * 193 + 31) % S;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(146,204,92,0.55)' : 'rgba(84,138,50,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (i % 3 === 0 ? 2 : -2), y - 4, x + (i % 2 === 0 ? 3 : -3), y - 8);
    ctx.stroke();
  }

  const flowers = ['#fff4b8', '#fbd66c', '#fffdf4', '#f7b28a'];
  for (let i = 0; i < 48; i++) {
    const x = (i * 157 + 43) % S;
    const y = (i * 89 + 61) % S;
    ctx.fillStyle = flowers[i % flowers.length];
    ctx.beginPath();
    ctx.arc(x, y, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, 11, 11, true);
}

function buildPathStoneTexture() {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = '#c4a87c';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#d2ba92', '#b3956a', '#cab28a', '#dfd0b0'];
  for (let i = 0; i < 72; i++) {
    const x = (i * 79 + 15) % 256;
    const y = (i * 131 + 27) % 256;
    ctx.fillStyle = tones[i % tones.length];
    ctx.beginPath();
    ctx.ellipse(x, y, 10 + (i % 8), 7 + (i % 5), (i % 4) * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(116,88,52,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  return finalizeTexture(canvas, 3, 1, true);
}

function buildSoilTexture(watered) {
  const { canvas, ctx } = makeCanvas(256);
  ctx.fillStyle = watered ? '#3c2416' : '#855937';
  ctx.fillRect(0, 0, 256, 256);

  const ridgeLight = watered ? '#533522' : '#a16f48';
  const ridgeDark = watered ? '#25150c' : '#5e3c23';

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    ctx.fillStyle = ridgeDark;
    ctx.fillRect(0, y, 256, 11);
    ctx.fillStyle = ridgeLight;
    ctx.fillRect(0, y + 11, 256, 12);
    ctx.fillStyle = watered ? '#472d1c' : '#8d5f3c';
    ctx.fillRect(0, y + 23, 256, 9);
  }

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = i % 2 === 0 ? ridgeLight : ridgeDark;
    ctx.fillRect((i * 61) % 256, (i * 109) % 256, 3, 2);
  }

  if (watered) {
    ctx.fillStyle = 'rgba(135, 215, 232, 0.2)';
    for (let row = 0; row < 8; row++) ctx.fillRect(8, row * 32 + 13, 240, 4);
  }
  return finalizeTexture(canvas, 1, 1, true);
}

function buildWoodPlankTexture() {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = '#8b5a36';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 4; i++) {
    const y = i * 32;
    ctx.fillStyle = i % 2 === 0 ? '#97633d' : '#7f5130';
    ctx.fillRect(0, y + 1, 128, 30);
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(0, y, 128, 2);
  }
  return finalizeTexture(canvas, 1, 1, true);
}

function buildStoneCobbleTexture() {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = '#9c9382';
  ctx.fillRect(0, 0, 128, 128);
  const tones = ['#b5ac9a', '#8c8373', '#a79e8d', '#c1b8a6'];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const offset = (r % 2) * 14;
      ctx.fillStyle = tones[(r * 4 + c) % tones.length];
      ctx.fillRect((c * 32 + offset) % 128 + 2, r * 32 + 2, 27, 27);
    }
  }
  return finalizeTexture(canvas, 2, 2, true);
}

function buildTerracottaRoofTexture() {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = '#c45d37';
  ctx.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 8; r++) {
    const y = r * 16;
    ctx.fillStyle = r % 2 === 0 ? '#d26b42' : '#b7522f';
    ctx.fillRect(0, y, 128, 14);
    ctx.fillStyle = '#8e3b1f';
    ctx.fillRect(0, y + 14, 128, 2);
  }
  return finalizeTexture(canvas, 2, 2, true);
}

function buildMelonStripeTexture() {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = '#47b872';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#277447' : '#f2cf5b';
    ctx.fillRect(i * 16, 0, i % 2 === 0 ? 7 : 3, 128);
  }
  return finalizeTexture(canvas, 1, 1, true);
}

function buildWaterRippleTexture() {
  const { canvas, ctx } = makeCanvas(128);
  ctx.fillStyle = '#3daac0';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = 'rgba(225, 251, 255, 0.36)';
    ctx.fillRect((i * 37) % 110, (i * 23) % 120, 22, 3);
  }
  return finalizeTexture(canvas, 1, 5, true);
}

export function createGoldenSkyDome() {
  const uniforms = {
    uTopColor: { value: new THREE.Color('#6db4dc') },
    uMidColor: { value: new THREE.Color('#f7cb90') },
    uHorizonColor: { value: new THREE.Color('#fae4b4') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.35, -0.75).normalize() },
    uSunColor: { value: new THREE.Color('#fff2c4') },
    uCloudColor: { value: new THREE.Color('#fff6e0') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.45 + 0.05, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.3, h));
        sky = mix(sky, uTopColor, smoothstep(0.24, 0.82, h));
        float w1 = sin(dir.x * 9.0 + dir.z * 5.0) * sin(dir.z * 11.0 - dir.y * 8.0);
        float w2 = cos(dir.x * 16.0 - dir.z * 13.0) * 0.5;
        float cloud = smoothstep(0.28, 0.72, w1 + w2) * smoothstep(0.06, 0.24, dir.y) * (1.0 - smoothstep(0.35, 0.7, dir.y));
        sky = mix(sky, uCloudColor, cloud * 0.48);
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * (pow(sunDot, 12.0) * 0.45 + pow(sunDot, 140.0) * 0.95);
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(125, 32, 20), material);
  return { mesh, uniforms };
}
