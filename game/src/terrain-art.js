/**
 * Procedural CanvasTextures, golden-hour sky shader, and terrain geometry builders.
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
    terracotta: buildTerracottaRoofTexture(),
    melon: buildMelonStripeTexture(),
    waterBump: buildWaterRippleTexture(),
  };
}

function buildGrassTexture() {
  const { canvas, ctx } = makeCanvas(512);
  ctx.fillStyle = '#75b04b';
  ctx.fillRect(0, 0, 512, 512);

  // Soft painterly meadow patches
  for (let i = 0; i < 160; i++) {
    const x = (i * 131 + 37) % 512;
    const y = (i * 223 + 71) % 512;
    const r = 18 + (i % 24);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 196, 88, 0.35)' : i % 3 === 1 ? 'rgba(96, 152, 60, 0.28)' : 'rgba(155, 206, 98, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, (i % 6) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine tapered grass blades
  for (let i = 0; i < 650; i++) {
    const x = (i * 97 + 13) % 512;
    const y = (i * 179 + 29) % 512;
    ctx.strokeStyle = i % 2 === 0 ? '#8ac45a' : '#639b3e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (i % 3 === 0 ? 2 : -2), y - 5, x + (i % 2 === 0 ? 3 : -3), y - 9);
    ctx.stroke();
  }

  // Tiny wild meadow blossoms
  const flowers = ['#fff4b8', '#fbd66c', '#fffdf2', '#f7b28a'];
  for (let i = 0; i < 42; i++) {
    const x = (i * 157 + 43) % 512;
    const y = (i * 89 + 61) % 512;
    ctx.fillStyle = flowers[i % flowers.length];
    ctx.beginPath();
    ctx.arc(x, y, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, 24, 24, true);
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

  for (let i = 0; i < 240; i++) {
    const x = (i * 61) % 256;
    const y = (i * 109) % 256;
    ctx.fillStyle = i % 2 === 0 ? ridgeLight : ridgeDark;
    ctx.fillRect(x, y, 3, 2);
  }

  if (watered) {
    ctx.fillStyle = 'rgba(135, 215, 232, 0.18)';
    for (let row = 0; row < 8; row++) {
      ctx.fillRect(8, row * 32 + 13, 240, 4);
    }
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
    const x = (i * 37) % 110;
    const y = (i * 23) % 120;
    ctx.fillStyle = 'rgba(225, 251, 255, 0.36)';
    ctx.fillRect(x, y, 22, 3);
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
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.35 + 0.06, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.32, h));
        sky = mix(sky, uTopColor, smoothstep(0.28, 0.85, h));
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += uSunColor * (pow(sunDot, 14.0) * 0.45 + pow(sunDot, 160.0) * 0.9);
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(125, 32, 20), material);
  return { mesh, uniforms };
}
