import * as THREE from 'three';

export interface CarPbrTextures {
  carbonWeave: THREE.CanvasTexture;
  brakeRotor: THREE.CanvasTexture;
  tireTread: THREE.CanvasTexture;
  dispose: () => void;
}

export interface ProceduralTextureSet {
  roadColor: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  buildingFacade: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  startBanner: THREE.CanvasTexture;
  boostPad: THREE.CanvasTexture;
  billboards: THREE.CanvasTexture[];
  carPbr: CarPbrTextures;
  dispose: () => void;
}

export function createWetAsphaltTexture(
  maxAnisotropy: number,
  neonPrimary: string,
  neonSecondary: string,
): { colorMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  // Deep wet night asphalt base
  ctx.fillStyle = '#070a13';
  ctx.fillRect(0, 0, w, h);

  // Subtle asphalt grain
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 10 + Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle wet tire tracks
  const trackGradL = ctx.createLinearGradient(w * 0.2, 0, w * 0.4, 0);
  trackGradL.addColorStop(0, 'rgba(3,5,10,0)');
  trackGradL.addColorStop(0.5, 'rgba(2,4,9,0.65)');
  trackGradL.addColorStop(1, 'rgba(3,5,10,0)');
  ctx.fillStyle = trackGradL;
  ctx.fillRect(w * 0.2, 0, w * 0.2, h);

  const trackGradR = ctx.createLinearGradient(w * 0.6, 0, w * 0.8, 0);
  trackGradR.addColorStop(0, 'rgba(3,5,10,0)');
  trackGradR.addColorStop(0.5, 'rgba(2,4,9,0.65)');
  trackGradR.addColorStop(1, 'rgba(3,5,10,0)');
  ctx.fillStyle = trackGradR;
  ctx.fillRect(w * 0.6, 0, w * 0.2, h);

  // Neon edge strips
  ctx.fillStyle = neonPrimary;
  ctx.fillRect(10, 0, 8, h);
  ctx.fillStyle = neonSecondary;
  ctx.fillRect(w - 18, 0, 8, h);

  // White shoulder line
  ctx.fillStyle = 'rgba(226, 232, 240, 0.68)';
  ctx.fillRect(28, 0, 5, h);
  ctx.fillRect(w - 33, 0, 5, h);

  // Center dashed lane divider + subtle side lane dashes
  ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
  for (let y = 16; y < h; y += 128) {
    ctx.fillRect(w * 0.5 - 4, y, 8, 68);
  }
  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
  for (let y = 32; y < h; y += 128) {
    ctx.fillRect(w * 0.27 - 2, y, 4, 48);
    ctx.fillRect(w * 0.73 - 2, y, 4, 48);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  // Roughness map (darker = glossier wet puddles for neon reflections)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#8a8a8a'; // matte damp asphalt
  rctx.fillRect(0, 0, 256, 256);

  // Puddle streaks (very glossy)
  for (let i = 0; i < 24; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const rx = 12 + Math.random() * 28;
    const ry = 22 + Math.random() * 50;
    const g = rctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    g.addColorStop(0, 'rgba(25,25,25,0.85)');
    g.addColorStop(1, 'rgba(138,138,138,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    rctx.fill();
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return { colorMap, roughnessMap };
}

export function createBuildingFacadeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d1a';
  ctx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 28;
  const padX = 5;
  const padY = 4;
  const cw = (w - padX * 2) / cols;
  const ch = (h - padY * 2) / rows;
  const palette = ['#00e5ff', '#ff2a85', '#ffb703', '#38bdf8', '#a855f7', '#e2e8f0'];

  for (let r = 0; r < rows; r++) {
    const rowLitChance = 0.35 + ((r * 7) % 5) * 0.08;
    const rowTint = palette[(r * 3) % palette.length];
    for (let c = 0; c < cols; c++) {
      const hash = Math.sin(r * 19.3 + c * 7.7) * 43758.5453;
      const frac = hash - Math.floor(hash);
      if (frac < rowLitChance) {
        ctx.fillStyle = frac < 0.08 ? '#ff2a85' : frac < 0.2 ? rowTint : 'rgba(186, 230, 253, 0.78)';
      } else {
        ctx.fillStyle = '#11182c';
      }
      ctx.fillRect(padX + c * cw + 2, padY + r * ch + 2, cw - 4, ch - 4);
    }
  }

  // Vertical neon structural strip
  ctx.fillStyle = 'rgba(0, 229, 255, 0.65)';
  ctx.fillRect(0, 0, 4, h);
  ctx.fillStyle = 'rgba(255, 42, 133, 0.65)';
  ctx.fillRect(w - 4, 0, 4, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBillboardTexture(
  maxAnisotropy: number,
  brand: string,
  tagline: string,
  accent: string,
  secondary: string,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#070b18');
  grad.addColorStop(1, '#160d29');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal cyber accent bars
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 20, w - 28, h - 40);

  // Brand title
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  ctx.fillText(brand, w / 2, h * 0.43);

  ctx.shadowBlur = 0;
  ctx.fillStyle = accent;
  ctx.font = '700 22px sans-serif';
  ctx.fillText(tagline, w / 2, h * 0.72);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStartBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, w, h);

  // Checkered edge bands
  const sq = 16;
  for (let x = 0; x < w; x += sq) {
    for (let row = 0; row < 2; row++) {
      ctx.fillStyle = (Math.floor(x / sq) + row) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x, row * sq, sq, sq);
      ctx.fillRect(x, h - (row + 1) * sq, sq, sq);
    }
  }

  ctx.fillStyle = '#00e5ff';
  ctx.font = '900 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NEON CIRCUIT', w / 2, h / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBoostPadTexture(maxAnisotropy: number, color: string): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < 3; i++) {
    const yBase = 200 - i * 65;
    ctx.beginPath();
    ctx.moveTo(22, yBase);
    ctx.lineTo(w / 2, yBase - 40);
    ctx.lineTo(w - 22, yBase);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarPbrTextures(maxAnisotropy = 4): CarPbrTextures {
  // 1. Diagonal 2x2 twill carbon fiber weave
  const cw = 128;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cw;
  cCanvas.height = cw;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#0d1118';
  cCtx.fillRect(0, 0, cw, cw);
  const cell = 8;
  for (let y = 0; y < cw; y += cell) {
    for (let x = 0; x < cw; x += cell) {
      const idx = ((x / cell) + (y / cell)) % 4;
      cCtx.fillStyle = idx < 2 ? '#1e2636' : '#090c12';
      cCtx.fillRect(x, y, cell - 1, cell - 1);
      cCtx.fillStyle = idx === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.25)';
      cCtx.fillRect(x + 1, y + 1, cell - 2, cell / 2);
    }
  }
  const carbonWeave = new THREE.CanvasTexture(cCanvas);
  carbonWeave.colorSpace = THREE.SRGBColorSpace;
  carbonWeave.wrapS = THREE.RepeatWrapping;
  carbonWeave.wrapT = THREE.RepeatWrapping;
  carbonWeave.repeat.set(6, 6);
  carbonWeave.anisotropy = maxAnisotropy;

  // 2. Cross-drilled metallic brake disc rotor
  const rw = 256;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = rw;
  rCanvas.height = rw;
  const rCtx = rCanvas.getContext('2d')!;
  const half = rw / 2;
  rCtx.fillStyle = '#1f2937';
  rCtx.fillRect(0, 0, rw, rw);
  const discGrad = rCtx.createRadialGradient(half, half, 38, half, half, 120);
  discGrad.addColorStop(0, '#374151');
  discGrad.addColorStop(0.35, '#9ca3af');
  discGrad.addColorStop(0.7, '#d1d5db');
  discGrad.addColorStop(1, '#6b7280');
  rCtx.fillStyle = discGrad;
  rCtx.beginPath();
  rCtx.arc(half, half, 122, 0, Math.PI * 2);
  rCtx.fill();

  // Concentric rotor lathe grooves
  rCtx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
  rCtx.lineWidth = 1.5;
  for (let rad = 54; rad <= 116; rad += 6) {
    rCtx.beginPath();
    rCtx.arc(half, half, rad, 0, Math.PI * 2);
    rCtx.stroke();
  }
  // Cross-drilled cooling holes
  rCtx.fillStyle = '#0f172a';
  for (let arm = 0; arm < 12; arm++) {
    const baseA = (arm / 12) * Math.PI * 2;
    for (let h = 0; h < 3; h++) {
      const rad = 64 + h * 19;
      const a = baseA + h * 0.14;
      rCtx.beginPath();
      rCtx.arc(half + Math.cos(a) * rad, half + Math.sin(a) * rad, 3.2, 0, Math.PI * 2);
      rCtx.fill();
    }
  }
  const brakeRotor = new THREE.CanvasTexture(rCanvas);
  brakeRotor.colorSpace = THREE.SRGBColorSpace;
  brakeRotor.anisotropy = maxAnisotropy;

  // 3. Tire tread bump map (linear data)
  const tw = 128;
  const th = 256;
  const tCanvas = document.createElement('canvas');
  tCanvas.width = tw;
  tCanvas.height = th;
  const tCtx = tCanvas.getContext('2d')!;
  tCtx.fillStyle = '#a0a0a0';
  tCtx.fillRect(0, 0, tw, th);
  tCtx.fillStyle = '#242424';
  // Circumferential water channels
  tCtx.fillRect(36, 0, 6, th);
  tCtx.fillRect(86, 0, 6, th);
  // Diagonal shoulder sipes
  tCtx.strokeStyle = '#2b2b2b';
  tCtx.lineWidth = 4;
  for (let y = -16; y < th + 16; y += 22) {
    tCtx.beginPath();
    tCtx.moveTo(8, y);
    tCtx.lineTo(34, y + 12);
    tCtx.moveTo(tw - 8, y);
    tCtx.lineTo(tw - 34, y + 12);
    tCtx.stroke();
  }
  const tireTread = new THREE.CanvasTexture(tCanvas);
  tireTread.wrapS = THREE.RepeatWrapping;
  tireTread.wrapT = THREE.RepeatWrapping;
  tireTread.repeat.set(1, 6);
  tireTread.anisotropy = maxAnisotropy;

  return {
    carbonWeave,
    brakeRotor,
    tireTread,
    dispose: () => {
      carbonWeave.dispose();
      brakeRotor.dispose();
      tireTread.dispose();
    },
  };
}

export function createProceduralTextureSet(
  maxAnisotropy: number,
  neonPrimary: string,
  neonSecondary: string,
): ProceduralTextureSet {
  const { colorMap: roadColor, roughnessMap: roadRoughness } = createWetAsphaltTexture(
    maxAnisotropy,
    neonPrimary,
    neonSecondary,
  );
  const buildingFacade = createBuildingFacadeTexture(maxAnisotropy);
  const contactShadow = createContactShadowTexture();
  const startBanner = createStartBannerTexture(maxAnisotropy);
  const boostPad = createBoostPadTexture(maxAnisotropy, neonPrimary);
  const billboards = [
    createBillboardTexture(maxAnisotropy, 'KINETIX LABS', 'QUANTUM DRIVETRAIN', '#00e5ff', '#ff2a85'),
    createBillboardTexture(maxAnisotropy, 'SYNTH WAVE', 'ZERO-G NITRO FUEL', '#ff2a85', '#00e5ff'),
    createBillboardTexture(maxAnisotropy, 'APEX TURBO', 'CITY RIVALS SERIES', '#ffb703', '#ef233c'),
    createBillboardTexture(maxAnisotropy, 'VORTEX AERO', 'CARBON MONOCOQUE', '#39ff14', '#00e5ff'),
  ];
  const carPbr = createCarPbrTextures(maxAnisotropy);

  return {
    roadColor,
    roadRoughness,
    buildingFacade,
    contactShadow,
    startBanner,
    boostPad,
    billboards,
    carPbr,
    dispose: () => {
      roadColor.dispose();
      roadRoughness.dispose();
      buildingFacade.dispose();
      contactShadow.dispose();
      startBanner.dispose();
      boostPad.dispose();
      billboards.forEach((b) => b.dispose());
      carPbr.dispose();
    },
  };
}
