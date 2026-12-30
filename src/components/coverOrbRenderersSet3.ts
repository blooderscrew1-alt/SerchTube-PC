// Set 3 (50-57): nuevos conceptos sci-fi con carátula.
import {
  CoverOrbRenderer,
  TAU,
  prand,
  withAlpha,
  drawCoverCircle,
  glowCircle,
  hexPath
} from './coverOrbShared';

/* 50. NÚCLEO NEURAL — Red de sinapsis con pulsos viajando alrededor de la carátula. */
export const renderCoverNeuralCore: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3) + vol * 0.25;
  const palette = ['#67e8f9', '#a78bfa', '#f472b6', '#ffffff', colors.primary, colors.secondary];

  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#141c3a');
  bg.addColorStop(0.6, '#070b1c');
  bg.addColorStop(1, '#010208');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.14, colors.primary, 0.24 + 0.1 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.95, 0, TAU);
  ctx.clip();

  // Nodos de la red
  const nodeCount = 32;
  const nodes: Array<{ x: number; y: number; d: number; size: number; col: string }> = [];
  for (let i = 0; i < nodeCount; i++) {
    const a = (i / nodeCount) * TAU + (prand(i + 4) - 0.5) * 0.32;
    const d = r * (0.5 + 0.42 * prand(i + 21));
    nodes.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      d,
      size: r * (0.016 + 0.02 * prand(i + 50)),
      col: palette[i % palette.length]
    });
  }

  // Aristas
  const edges: Array<{ a: number; b: number; col: string }> = [];
  const coreR = r * 0.36;
  for (let i = 0; i < nodeCount; i++) {
    for (let j = i + 1; j < nodeCount; j++) {
      const dist = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (dist < r * 0.38) {
        edges.push({ a: i, b: j, col: palette[(i + j) % palette.length] });
      }
    }
    // Conexión al núcleo
    const n = nodes[i];
    const a = Math.atan2(n.y, n.x);
    edges.push({
      a: -1,
      b: i,
      col: palette[i % palette.length]
    });
    void a;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Líneas base
  edges.forEach((e, idx) => {
    const p0 = e.a === -1
      ? { x: Math.cos(Math.atan2(nodes[e.b].y, nodes[e.b].x)) * coreR, y: Math.sin(Math.atan2(nodes[e.b].y, nodes[e.b].x)) * coreR }
      : nodes[e.a];
    const p1 = nodes[e.b];
    const tw = 0.12 + 0.18 * Math.abs(Math.sin(step * 2 + idx * 0.7));
    ctx.strokeStyle = withAlpha(e.col, tw);
    ctx.lineWidth = r * 0.008;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  });

  // Pulsos sinápticos viajando por las aristas
  edges.forEach((e, idx) => {
    if (idx % 2 !== 0) return;
    const p0 = e.a === -1
      ? { x: Math.cos(Math.atan2(nodes[e.b].y, nodes[e.b].x)) * coreR, y: Math.sin(Math.atan2(nodes[e.b].y, nodes[e.b].x)) * coreR }
      : nodes[e.a];
    const p1 = nodes[e.b];
    const t = (step * 0.55 + prand(idx + 17)) % 1;
    const px = p0.x + (p1.x - p0.x) * t;
    const py = p0.y + (p1.y - p0.y) * t;
    glowCircle(ctx, px, py, r * 0.065, e.col, 0.85);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.018, 0, TAU);
    ctx.fill();
  });
  ctx.restore();

  // Nodos brillantes
  nodes.forEach((n, i) => {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(step * 2.4 + i * 1.3));
    glowCircle(ctx, n.x, n.y, n.size * 3.2, n.col, 0.55 * tw);
    ctx.fillStyle = withAlpha(n.col, 0.95);
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.size, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.75 * tw})`;
    ctx.beginPath();
    ctx.arc(n.x - n.size * 0.25, n.y - n.size * 0.25, n.size * 0.35, 0, TAU);
    ctx.fill();
  });

  ctx.restore();

  // Núcleo: carátula
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.65, palette[0], 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.026;
  ctx.shadowColor = palette[0];
  ctx.shadowBlur = 18 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha(palette[1], 0.8);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.032, 0, TAU);
  ctx.stroke();

  // Aro exterior punteado giratorio
  ctx.save();
  ctx.rotate(step * 0.3);
  ctx.strokeStyle = withAlpha(colors.accent || '#f472b6', 0.45);
  ctx.lineWidth = r * 0.014;
  ctx.setLineDash([r * 0.035, r * 0.06]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
};

/* 51. SUPERNOVA — Estallido estelar con ondas de choque expansivas y escombros luminosos. */
export const renderCoverSupernova: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.4) + vol * 0.3;
  const palette = ['#fef3c7', '#fde68a', '#fb923c', '#f472b6', '#c4b5fd', '#ffffff', '#38bdf8'];

  // Espacio
  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#2a1238');
  bg.addColorStop(0.55, '#0b0a20');
  bg.addColorStop(1, '#010106');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.16, '#fb923c', 0.28 + 0.12 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  // Ondas de choque expansivas
  for (let k = 0; k < 4; k++) {
    const p = (step * 0.24 + k / 4) % 1;
    const rad = r * (0.36 + p * 0.66);
    const col = palette[(k + 2) % palette.length];
    ctx.strokeStyle = withAlpha(col, (1 - p) * 0.7);
    ctx.lineWidth = r * 0.055 * (1 - p) + 1.5;
    ctx.shadowColor = col;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = withAlpha('#ffffff', (1 - p) * 0.45);
    ctx.lineWidth = r * 0.012 * (1 - p) + 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, TAU);
    ctx.stroke();
  }

  // Escombros y partículas expulsadas
  for (let i = 0; i < 90; i++) {
    const ang = prand(i + 3) * TAU;
    const p = (step * (0.14 + 0.12 * prand(i + 40)) + prand(i + 70)) % 1;
    const speed = 0.55 + 0.45 * prand(i + 100);
    const d = r * (0.38 + p * 0.64 * speed);
    const tx = Math.cos(ang) * d;
    const ty = Math.sin(ang) * d;
    const col = palette[i % palette.length];
    const size = r * (0.008 + 0.025 * prand(i + 130)) * (1 - p * 0.45);
    const a = (1 - p) * 0.9;
    ctx.strokeStyle = withAlpha(col, a * 0.7);
    ctx.lineWidth = size * 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(Math.cos(ang) * (d - r * 0.035 * (0.5 + p)), Math.sin(ang) * (d - r * 0.035 * (0.5 + p)));
    ctx.stroke();
    ctx.fillStyle = withAlpha(i % 3 === 0 ? '#ffffff' : col, a);
    ctx.beginPath();
    ctx.arc(tx, ty, size, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Rayos estelares giratorios
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(step * 0.18);
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    const len = r * (0.55 + 0.22 * Math.abs(Math.sin(step * 2 + i * 1.7)));
    const g = ctx.createLinearGradient(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = r * (i % 2 === 0 ? 0.028 : 0.016);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.39, Math.sin(a) * r * 0.39);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();

  // Núcleo estelar: carátula
  const coreR = r * (0.365 + 0.012 * Math.sin(step * 3.4) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, '#fde68a', 0.36 + 0.16 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = r * 0.032;
  ctx.shadowColor = '#fb923c';
  ctx.shadowBlur = 24 + 14 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Anillo interior vibrante
  ctx.strokeStyle = withAlpha('#fdba74', 0.8);
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.036, 0, TAU);
  ctx.stroke();

  // Reflejo
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = r * 0.018;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, coreR - r * 0.045, Math.PI * 1.08, Math.PI * 1.38);
  ctx.stroke();

  ctx.restore();
};

/* 52. AGUJERO DE GUSANO — Túnel de anillos deformados viajando hacia la carátula. */
export const renderCoverWormhole: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.8) + vol * 0.25;
  const palette = ['#22d3ee', '#818cf8', '#f472b6', '#e0f2fe'];

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#0b2a4a');
  bg.addColorStop(0.5, '#0a1030');
  bg.addColorStop(1, '#01020a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.14, colors.primary, 0.26 + 0.1 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  // Estrellas comprimidas en líneas radiales
  for (let i = 0; i < 34; i++) {
    const a = prand(i + 2) * TAU + step * 0.06;
    const p = (step * 0.5 + prand(i + 50)) % 1;
    const d = r * (0.4 + p * 0.54);
    const len = r * (0.04 + 0.09 * p);
    ctx.strokeStyle = withAlpha(i % 4 === 0 ? '#ffffff' : palette[i % palette.length], (1 - p) * 0.65);
    ctx.lineWidth = r * 0.009;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
    ctx.lineTo(Math.cos(a) * (d + len), Math.sin(a) * (d + len));
    ctx.stroke();
  }

  // Anillos del túnel
  const ringCount = 10;
  for (let k = 0; k < ringCount; k++) {
    const p = (step * 0.23 + k / ringCount) % 1;
    const rad = r * (0.34 + p * 0.64);
    const alpha = Math.min(1, p * 2.2) * (1 - p * 0.85);
    const col = palette[(k + Math.floor(step * 0.25)) % palette.length];
    ctx.save();
    ctx.rotate(step * 0.22 * (k % 2 === 0 ? 1 : -1) + k * 0.35);
    ctx.strokeStyle = withAlpha(col, alpha * 0.85);
    ctx.lineWidth = r * (0.022 - 0.014 * p) + 1;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    const segs = 44;
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * TAU;
      const wobble = 1 + 0.055 * Math.sin(a * 3 + step * 2 + k) + 0.035 * Math.sin(a * 5 - step * 1.6 + k * 0.7);
      const x = Math.cos(a) * rad * wobble;
      const y = Math.sin(a) * rad * wobble;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Nodos brillantes en el anillo
    for (let b = 0; b < 3; b++) {
      const a = step * 1.2 + b * (TAU / 3) + k;
      const rr = rad * (1 + 0.045 * Math.sin(a * 3 + k));
      glowCircle(ctx, Math.cos(a) * rr, Math.sin(a) * rr, r * 0.06, '#ffffff', alpha * 0.7);
    }
    ctx.restore();
  }

  // Espirales de materia
  for (let arm = 0; arm < 4; arm++) {
    ctx.strokeStyle = withAlpha(palette[arm % palette.length], 0.35);
    ctx.lineWidth = r * 0.014;
    ctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const a = arm * (TAU / 4) + t * 2.2 + step * 0.55;
      const d = r * (0.38 + t * 0.58);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Salida del túnel: carátula
  const coreR = r * (0.33 + 0.011 * Math.sin(step * 2.8) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, '#c4b5fd', 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#f5f3ff';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 20 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Aro de energía segmentado
  ctx.save();
  ctx.rotate(-step * 0.75);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    ctx.strokeStyle = withAlpha(i % 2 ? '#f0abfc' : '#67e8f9', 0.9);
    ctx.lineWidth = r * 0.022;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.04, a, a + 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // Borde exterior tenue
  ctx.strokeStyle = withAlpha(colors.primary, 0.5);
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.stroke();

  ctx.restore();
};

/* 53. MAGNETAR — Estrella de neutrones con líneas de campo dipolar, chorros polares y superficie agrietada. */
export const renderCoverMagnetar: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.8) + vol * 0.3;
  const fieldCols = ['#c4b5fd', '#818cf8', '#67e8f9', '#f0abfc', '#a5f3fc'];

  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#1b1246');
  bg.addColorStop(0.55, '#090b22');
  bg.addColorStop(1, '#010109');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Estrellas
  for (let i = 0; i < 45; i++) {
    const a = prand(i + 3) * TAU;
    const d = Math.sqrt(prand(i + 60)) * r * 0.94;
    const tw = 0.3 + 0.5 * Math.abs(Math.sin(step * 1.7 + i * 1.2));
    ctx.fillStyle = `rgba(224,231,255,${tw})`;
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, r * 0.012, r * 0.012);
  }

  const coreR = r * (0.355 + 0.011 * Math.sin(step * 3.8) + vol * 0.012);

  // Chorros polares
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(Math.sin(step * 0.35) * 0.1);
  for (let side = 0; side < 2; side++) {
    ctx.save();
    ctx.scale(1, side === 0 ? -1 : 1);
    const jet = ctx.createLinearGradient(0, coreR * 0.9, 0, r * 1.09);
    jet.addColorStop(0, 'rgba(255,255,255,0.8)');
    jet.addColorStop(0.35, withAlpha(colors.primary, 0.55));
    jet.addColorStop(1, withAlpha(colors.secondary, 0));
    ctx.fillStyle = jet;
    ctx.beginPath();
    ctx.moveTo(-r * 0.055, coreR * 0.88);
    ctx.lineTo(r * 0.055, coreR * 0.88);
    ctx.lineTo(r * 0.21, r * 1.09);
    ctx.lineTo(-r * 0.21, r * 1.09);
    ctx.closePath();
    ctx.fill();
    for (let j = 0; j < 5; j++) {
      const p = (step * 0.55 + j / 5) % 1;
      const yy = r * (0.38 + p * 0.7);
      const spread = r * (0.05 + p * 0.15);
      for (let s = 0; s < 2; s++) {
        const px = (prand(j * 7 + s + side * 13 + 5) - 0.5) * spread * 2;
        glowCircle(ctx, px, yy, r * 0.05, '#ffffff', (1 - p) * 0.8);
      }
    }
    ctx.restore();
  }
  ctx.restore();

  // Líneas de campo magnético dipolar
  const bez = (t: number, p0: number, p1: number, p2: number, p3: number) => {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  };
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let side of [-1, 1]) {
    for (let m = 0; m < 5; m++) {
      const bulge = r * (0.42 + m * 0.16) * (1 + 0.05 * Math.sin(step * 1.8 + m * 1.2));
      const y0 = coreR * 0.92;
      const col = fieldCols[(m + (side > 0 ? 2 : 0)) % fieldCols.length];
      ctx.strokeStyle = withAlpha(col, 0.34 + 0.22 * pulse);
      ctx.lineWidth = r * (0.016 - m * 0.0015);
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const t = s / 24;
        const px = side * bez(t, 0, bulge, bulge, 0);
        const py = bez(t, -y0, -r * 0.5, r * 0.5, y0);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Partículas cargadas recorriendo las líneas
      for (let q = 0; q < 2; q++) {
        const t = (step * 0.3 + m * 0.17 + q * 0.5 + (side > 0 ? 0.25 : 0)) % 1;
        const px = side * bez(t, 0, bulge, bulge, 0);
        const py = bez(t, -y0, -r * 0.5, r * 0.5, y0);
        glowCircle(ctx, px, py, r * 0.065, col, 0.85);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.018, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // Resplandor del núcleo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, '#a5b4fc', 0.34 + 0.15 * pulse);
  ctx.restore();

  // Carátula como estrella de neutrones
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Grietas luminosas en la corteza (borde de la carátula)
  ctx.save();
  ctx.rotate(step * 0.15);
  const seedBase = Math.floor(step * 5);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    const flick = prand(i + seedBase * 13);
    if (flick < 0.35) continue;
    const len = r * (0.06 + 0.09 * prand(i + 31));
    ctx.strokeStyle = withAlpha(i % 2 ? '#f0abfc' : '#e0f2fe', 0.55 + 0.35 * flick);
    ctx.lineWidth = r * 0.014;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * coreR, Math.sin(a) * coreR);
    ctx.lineTo(Math.cos(a + 0.08) * (coreR - len * 0.5), Math.sin(a + 0.08) * (coreR - len * 0.5));
    ctx.lineTo(Math.cos(a - 0.04) * (coreR - len), Math.sin(a - 0.04) * (coreR - len));
    ctx.stroke();
  }
  ctx.restore();

  // Borde incandescente
  ctx.strokeStyle = '#e0e7ff';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 22 + 14 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#a5b4fc', 0.9);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.034, 0, TAU);
  ctx.stroke();

  // Aro de campo ecuatorial
  ctx.save();
  ctx.rotate(-0.2 + Math.sin(step * 0.4) * 0.08);
  ctx.strokeStyle = withAlpha('#c4b5fd', 0.45);
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.88, r * 0.28, 0, 0, TAU);
  ctx.stroke();
  const oa = step * 1.8;
  glowCircle(ctx, Math.cos(oa) * r * 0.88, Math.sin(oa) * r * 0.28, r * 0.08, '#67e8f9', 0.8);
  ctx.restore();

  ctx.restore();
};

/* 54. HÉLICE CUÁNTICA — Doble hélice de partículas girando alrededor de un medallón con la carátula. */
export const renderCoverDnaHelix: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.6) + vol * 0.25;
  const colA = colors.primary || '#22d3ee';
  const colB = colors.accent || '#f472b6';
  const colC = colors.secondary || '#a78bfa';

  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#10203c');
  bg.addColorStop(0.6, '#070b1a');
  bg.addColorStop(1, '#010208');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.14, colA, 0.24 + 0.1 * pulse);
  ctx.restore();

  const amp = r * 0.63;
  const turns = 2.15;
  const phaseBase = step * 1.55;
  const steps = 72;
  const yAt = (t: number) => -r * 1.0 + t * r * 2.0;
  const strandPoint = (t: number, offset: number) => {
    const ph = phaseBase + t * Math.PI * 2 * turns + offset;
    return { x: Math.sin(ph) * amp, y: yAt(t), z: Math.cos(ph) };
  };

  const drawStrand = (front: boolean) => {
    ctx.lineCap = 'round';
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      for (let st = 0; st < 2; st++) {
        const p0 = strandPoint(t0, st * Math.PI);
        const p1 = strandPoint(t1, st * Math.PI);
        const zMid = (p0.z + p1.z) / 2;
        if (front ? zMid < 0 : zMid >= 0) continue;
        const depth = front ? 0.55 + 0.45 * zMid : 0.35 - 0.15 * zMid;
        const col = st === 0 ? colA : colB;
        ctx.strokeStyle = withAlpha(col, depth * 0.9);
        ctx.lineWidth = r * (front ? 0.028 + 0.014 * zMid : 0.016);
        ctx.shadowColor = col;
        ctx.shadowBlur = front ? 12 : 4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }
    ctx.shadowBlur = 0;

    // Escalones (pares de bases)
    const rungs = 18;
    for (let g = 0; g < rungs; g++) {
      const t = (g + 0.5) / rungs;
      const a = strandPoint(t, 0);
      const b = strandPoint(t, Math.PI);
      const zAvg = (a.z + b.z) / 2;
      if (front ? zAvg < 0 : zAvg >= 0) continue;
      const depth = front ? 0.55 + 0.45 * zAvg : 0.28;
      ctx.strokeStyle = withAlpha('#e2e8f0', depth * 0.55);
      ctx.lineWidth = r * 0.014;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      glowCircle(ctx, mid.x, mid.y, r * (front ? 0.075 : 0.055), g % 2 ? colC : colB, depth * 0.8);
      ctx.fillStyle = `rgba(255,255,255,${depth * 0.85})`;
      ctx.beginPath();
      ctx.arc(mid.x, mid.y, r * (front ? 0.02 : 0.014), 0, TAU);
      ctx.fill();
    }

    // Nodos brillantes en las hebras
    for (let s = 0; s <= 14; s++) {
      const t = s / 14;
      for (let st = 0; st < 2; st++) {
        const p = strandPoint(t, st * Math.PI);
        if (front ? p.z < 0.05 : p.z >= 0.05) continue;
        const col = st === 0 ? colA : colB;
        const size = r * (front ? 0.022 + 0.016 * p.z : 0.016);
        glowCircle(ctx, p.x, p.y, size * 3.4, col, front ? 0.7 : 0.4);
        ctx.fillStyle = withAlpha('#ffffff', front ? 0.9 : 0.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 0.65, 0, TAU);
        ctx.fill();
      }
    }
  };

  // Hebra trasera
  drawStrand(false);

  // Medallón central: carátula
  const coreR = r * (0.345 + 0.011 * Math.sin(step * 2.6) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.65, colC, 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = colA;
  ctx.shadowBlur = 18 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Aro de bases alrededor del medallón
  ctx.save();
  ctx.rotate(step * 0.5);
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18;
    ctx.fillStyle = withAlpha(i % 3 === 0 ? colB : i % 3 === 1 ? colA : colC, 0.8);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (coreR + r * 0.045), Math.sin(a) * (coreR + r * 0.045), r * 0.014, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Hebra delantera
  drawStrand(true);

  // Partículas flotantes
  for (let i = 0; i < 16; i++) {
    const a = prand(i + 6) * TAU + step * 0.15;
    const d = r * (0.55 + 0.4 * prand(i + 40));
    const tw = 0.3 + 0.6 * Math.abs(Math.sin(step * 2.2 + i));
    ctx.fillStyle = withAlpha(i % 2 ? colB : colA, tw);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.012, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

/* 55. NÚCLEO CRIOGÉNICO — Cristal de hielo hexagonal con la carátula congelada, escarcha y copos orbitando. */
export const renderCoverCryoCore: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.9) + vol * 0.25;
  const ice = '#a5f3fc';
  const deep = '#38bdf8';

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#0b3a5a');
  bg.addColorStop(0.55, '#071b33');
  bg.addColorStop(1, '#010712');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, deep, 0.26 + 0.12 * pulse);
  ctx.restore();

  // Cristal hexagonal exterior
  ctx.save();
  ctx.rotate(step * 0.06);
  const outerGrad = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
  outerGrad.addColorStop(0, 'rgba(14,116,144,0.15)');
  outerGrad.addColorStop(0.7, 'rgba(56,189,248,0.18)');
  outerGrad.addColorStop(1, 'rgba(224,242,254,0.28)');
  hexPath(ctx, 0, 0, r * 0.97, 0);
  ctx.fillStyle = outerGrad;
  ctx.fill();
  ctx.strokeStyle = withAlpha('#bae6fd', 0.75);
  ctx.lineWidth = r * 0.024;
  ctx.shadowColor = deep;
  ctx.shadowBlur = 18;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Líneas de facetas del cristal
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const a2 = a + TAU / 6;
    ctx.strokeStyle = withAlpha('#e0f2fe', 0.3);
    ctx.lineWidth = r * 0.012;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
    ctx.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(ice, 0.2);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
    ctx.lineTo(Math.cos(a2) * r * 0.72, Math.sin(a2) * r * 0.72);
    ctx.stroke();
  }
  // Anillo hexagonal interior contrarrotatorio
  ctx.rotate(-step * 0.22);
  hexPath(ctx, 0, 0, r * 0.74, 0);
  ctx.strokeStyle = withAlpha('#e0f2fe', 0.35);
  ctx.lineWidth = r * 0.014;
  ctx.stroke();
  ctx.restore();

  // Carátula congelada
  const coreR = r * (0.4 + 0.011 * Math.sin(step * 2.9) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.6, '#e0f2fe', 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Escarcha sobre el borde de la carátula
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.clip();
  const frost = ctx.createRadialGradient(0, 0, coreR * 0.62, 0, 0, coreR);
  frost.addColorStop(0, 'rgba(224,242,254,0)');
  frost.addColorStop(0.75, 'rgba(186,230,253,0.2)');
  frost.addColorStop(1, 'rgba(240,249,255,0.65)');
  ctx.fillStyle = frost;
  ctx.fillRect(-coreR, -coreR, coreR * 2, coreR * 2);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + prand(i + 5) * 0.3;
    const len = r * (0.04 + 0.06 * prand(i + 30));
    ctx.strokeStyle = withAlpha('#ffffff', 0.4 + 0.2 * prand(i + 60));
    ctx.lineWidth = r * 0.01;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * coreR, Math.sin(a) * coreR);
    ctx.lineTo(Math.cos(a + 0.1) * (coreR - len * 0.5), Math.sin(a + 0.1) * (coreR - len * 0.5));
    ctx.lineTo(Math.cos(a - 0.03) * (coreR - len), Math.sin(a - 0.03) * (coreR - len));
    ctx.stroke();
  }
  ctx.restore();

  // Borde de hielo de la carátula
  ctx.strokeStyle = '#f0f9ff';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = ice;
  ctx.shadowBlur = 20 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha(ice, 0.9);
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.036, 0, TAU);
  ctx.stroke();

  // Esquirlas de hielo orbitando
  ctx.save();
  ctx.rotate(-step * 0.18);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.2;
    ctx.save();
    ctx.rotate(a);
    const len = r * (0.12 + 0.05 * Math.sin(step * 2 + i * 1.2)) + vol * r * 0.04;
    const g = ctx.createLinearGradient(r * 0.7, 0, r * 0.7 + len, 0);
    g.addColorStop(0, 'rgba(224,242,254,0.15)');
    g.addColorStop(0.5, 'rgba(186,230,253,0.85)');
    g.addColorStop(1, 'rgba(125,211,252,0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.76 + len * 0.35, -r * 0.06);
    ctx.lineTo(r * 0.72 + len, 0);
    ctx.lineTo(r * 0.76 + len * 0.35, r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = r * 0.009;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Copos de nieve girando
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const a = step * 0.35 + (i * TAU) / 5 + 0.4;
    const d = r * (0.78 + 0.06 * Math.sin(step * 1.8 + i));
    const sx = Math.cos(a) * d;
    const sy = Math.sin(a) * d;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(step * 0.8 + i);
    ctx.strokeStyle = 'rgba(240,249,255,0.8)';
    ctx.lineWidth = r * 0.013;
    ctx.lineCap = 'round';
    const fl = r * 0.065;
    for (let b = 0; b < 3; b++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-fl, 0);
      ctx.lineTo(fl, 0);
      ctx.moveTo(fl * 0.55, 0);
      ctx.lineTo(fl * 0.8, -fl * 0.3);
      ctx.moveTo(fl * 0.55, 0);
      ctx.lineTo(fl * 0.8, fl * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Niebla de escarcha girando
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const rot = step * (k % 2 ? -0.3 : 0.25) + k * 1.1;
    ctx.strokeStyle = withAlpha('#bae6fd', 0.16 + 0.08 * pulse);
    ctx.lineWidth = r * 0.03;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.66 + k * 0.08), rot, rot + 1.3);
    ctx.stroke();
  }
  // Anillos de pulso frío
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.36 + k / 3) % 1;
    ctx.strokeStyle = withAlpha(ice, (1 - p) * 0.4);
    ctx.lineWidth = r * 0.018 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.45 + p * 0.52), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
};

/* 56. TORMENTA DE PLASMA — Rayos ramificados y remolinos de plasma rodean la carátula. */
export const renderCoverPlasmaStorm: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 4.1) + vol * 0.35;

  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#2b123f');
  bg.addColorStop(0.55, '#120a24');
  bg.addColorStop(1, '#02010a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.14, '#fb923c', 0.3 + 0.12 * pulse);

  // Remolinos de plasma
  const swirlCols = ['#fb923c', '#f472b6', '#22d3ee', '#fde047', '#a78bfa'];
  for (let arm = 0; arm < 4; arm++) {
    const col = swirlCols[arm % swirlCols.length];
    ctx.strokeStyle = withAlpha(col, 0.4);
    ctx.lineWidth = r * (0.045 - arm * 0.005);
    ctx.lineCap = 'round';
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let s = 0; s <= 28; s++) {
      const t = s / 28;
      const a = arm * (TAU / 4) + t * 2.8 + step * (1.0 + arm * 0.1);
      const d = r * (0.4 + t * 0.58);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Partículas de plasma
  for (let i = 0; i < 70; i++) {
    const a = prand(i + 8) * TAU + step * (0.5 + 0.8 * prand(i + 80));
    const d = r * (0.44 + 0.53 * prand(i + 50));
    const col = swirlCols[i % swirlCols.length];
    const tw = 0.35 + 0.6 * Math.abs(Math.sin(step * 3 + i));
    ctx.fillStyle = withAlpha(col, tw * 0.75);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.008 + 0.018 * prand(i + 20)), 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Rayos eléctricos
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const boltSeed = Math.floor(step * 7);
  for (let b = 0; b < 5; b++) {
    const baseA = (b / 5) * TAU + step * 0.28;
    const innerD = r * 0.38;
    const outerD = r * (0.84 + 0.12 * prand(b + 31));
    const pts: Array<[number, number]> = [];
    const segs = 9;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const d = innerD + (outerD - innerD) * t;
      const ang = baseA + (prand(b * 17 + s * 5 + boltSeed * 3) - 0.5) * (0.34 + 0.18 * t);
      pts.push([Math.cos(ang) * d, Math.sin(ang) * d]);
    }
    const flick = 0.55 + 0.45 * prand(b + boltSeed * 11);
    // Halo ancho naranja
    ctx.strokeStyle = withAlpha('#fb923c', 0.35 * flick);
    ctx.lineWidth = r * 0.055;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = '#fb923c';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    // Núcleo blanco cian
    ctx.strokeStyle = withAlpha('#e0f2fe', 0.9 * flick);
    ctx.lineWidth = r * 0.018;
    ctx.shadowColor = '#67e8f9';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Ramificación
    const mid = pts[4];
    const branchAng = baseA + (prand(b + boltSeed * 7 + 5) - 0.5) * 1.6;
    ctx.strokeStyle = withAlpha('#bae6fd', 0.7 * flick);
    ctx.lineWidth = r * 0.012;
    ctx.beginPath();
    ctx.moveTo(mid[0], mid[1]);
    let bx = mid[0];
    let by = mid[1];
    for (let s = 1; s <= 4; s++) {
      const d = r * 0.06;
      const ang = branchAng + (prand(b * 3 + s + boltSeed) - 0.5) * 0.7;
      bx += Math.cos(ang) * d;
      by += Math.sin(ang) * d;
      ctx.lineTo(bx, by);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Anillos de tormenta
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) {
    const rot = -step * 0.4 + k * 1.2;
    ctx.strokeStyle = withAlpha(k === 0 ? '#f472b6' : '#22d3ee', 0.28);
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.9, r * 0.38, rot, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Ojo de la tormenta: carátula
  const coreR = r * (0.35 + 0.012 * Math.sin(step * 4.1) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, '#fb923c', 0.34 + 0.16 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = '#fb923c';
  ctx.shadowBlur = 22 + 14 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Segmentos de plasma sobre el borde
  ctx.save();
  ctx.rotate(step * 0.9);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    ctx.strokeStyle = withAlpha(i % 2 ? '#f0abfc' : '#67e8f9', 0.9);
    ctx.lineWidth = r * 0.02;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.035, a, a + 0.8);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
};

/* 57. ANILLOS FOTÓNICOS — Cinco anillos elípticos precesando con fotones brillantes alrededor de la carátula. */
export const renderCoverPhotonRings: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.2) + vol * 0.25;
  const ringCols = ['#67e8f9', '#f0abfc', '#fde68a', '#a5b4fc', '#ffffff'];

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#141838');
  bg.addColorStop(0.55, '#070a1c');
  bg.addColorStop(1, '#010107');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, colors.primary, 0.24 + 0.1 * pulse);
  ctx.restore();

  const ringCount = 5;
  const ringConfig = (k: number) => {
    const rot = (k * Math.PI) / ringCount + step * 0.32 * (k % 2 ? -1 : 1);
    const rx = r * (0.92 - k * 0.025);
    const ry = r * (0.2 + 0.075 * Math.sin(step * 1.2 + k * 1.2));
    return { rot, rx, ry };
  };

  // Mitad trasera de los anillos
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < ringCount; k++) {
    const { rot, rx, ry } = ringConfig(k);
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = withAlpha(ringCols[k], 0.55);
    ctx.lineWidth = r * (0.016 + (k % 2) * 0.012);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, Math.PI, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Carátula central
  const coreR = r * (0.35 + 0.011 * Math.sin(step * 3.2) + vol * 0.012);
  glowCircle(ctx, 0, 0, coreR * 1.62, '#c4b5fd', 0.34 + 0.14 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 18 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Mitad delantera y fotones
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < ringCount; k++) {
    const { rot, rx, ry } = ringConfig(k);
    const col = ringCols[k];
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = withAlpha(col, 0.8);
    ctx.lineWidth = r * (0.018 + (k % 2) * 0.012);
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Fotón orbitando con estela
    const dir = k % 2 ? -1 : 1;
    const head = step * (2.6 + k * 0.25) * dir + k * 1.9;
    for (let s = 9; s >= 0; s--) {
      const a = head - dir * s * 0.075;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      if (s === 0) {
        glowCircle(ctx, px, py, r * 0.15, col, 0.95);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.035, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = withAlpha(col, (1 - s / 10) * 0.6);
        ctx.beginPath();
        ctx.arc(px, py, r * 0.022 * (1 - s / 12), 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();

  // Destello de lente
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const fl = r * (0.55 + 0.15 * pulse);
  const fg = ctx.createLinearGradient(-fl, 0, fl, 0);
  fg.addColorStop(0, 'rgba(255,255,255,0)');
  fg.addColorStop(0.5, withAlpha('#ffffff', 0.35 + 0.2 * pulse));
  fg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = fg;
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.moveTo(-fl, 0);
  ctx.lineTo(fl, 0);
  ctx.stroke();
  const fv = ctx.createLinearGradient(0, -fl * 0.75, 0, fl * 0.75);
  fv.addColorStop(0, 'rgba(255,255,255,0)');
  fv.addColorStop(0.5, withAlpha('#ffffff', 0.3 + 0.2 * pulse));
  fv.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = fv;
  ctx.beginPath();
  ctx.moveTo(0, -fl * 0.75);
  ctx.lineTo(0, fl * 0.75);
  ctx.stroke();
  ctx.restore();

  // Aro exterior tenue
  ctx.save();
  ctx.rotate(-step * 0.35);
  ctx.strokeStyle = withAlpha(colors.secondary, 0.45);
  ctx.lineWidth = r * 0.016;
  ctx.setLineDash([r * 0.04, r * 0.07]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
};
