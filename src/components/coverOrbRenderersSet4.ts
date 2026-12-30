// Set 4 (58-64): nuevos conceptos sci-fi con carátula.
import {
  CoverOrbRenderer,
  TAU,
  prand,
  withAlpha,
  drawCoverCircle,
  glowCircle
} from './coverOrbShared';

/* 58. ONDAS GRAVITACIONALES — Malla espacio-tiempo deformada por ondas que emanan de la carátula. */
export const renderCoverGraviton: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.8) + vol * 0.25;
  const gridCol = '#67e8f9';

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#16204a');
  bg.addColorStop(0.55, '#080c20');
  bg.addColorStop(1, '#01020a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, colors.primary, 0.24 + 0.1 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  const warpPoint = (u: number, v: number) => {
    const dist = Math.hypot(u, v);
    const safe = dist || 0.0001;
    const wave = Math.sin(dist * 8.5 - step * 3.1) * 0.045 * (0.35 + dist) * Math.exp(-dist * 0.5);
    const pull = 1 - 0.3 * Math.exp(-dist * dist * 3.2);
    const bx = u * r;
    const by = v * r;
    return {
      x: (bx + (bx / safe) * wave * r * 0.7) * pull,
      y: (by + (by / safe) * wave * r * 0.7) * pull,
      d: dist
    };
  };

  // Líneas horizontales de la malla
  const lines = 11;
  const samples = 30;
  for (let li = 0; li < lines; li++) {
    const v = -1.08 + (li / (lines - 1)) * 2.16;
    ctx.beginPath();
    for (let s = 0; s <= samples; s++) {
      const u = -1.1 + (s / samples) * 2.2;
      const p = warpPoint(u, v);
      if (s === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = withAlpha(gridCol, 0.2 + 0.14 * Math.abs(Math.sin(step * 1.6 + li * 0.7)));
    ctx.lineWidth = r * 0.011;
    ctx.stroke();
  }
  // Líneas verticales
  for (let li = 0; li < lines; li++) {
    const u = -1.08 + (li / (lines - 1)) * 2.16;
    ctx.beginPath();
    for (let s = 0; s <= samples; s++) {
      const v = -1.1 + (s / samples) * 2.2;
      const p = warpPoint(u, v);
      if (s === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = withAlpha(colors.secondary || '#a78bfa', 0.18 + 0.14 * Math.abs(Math.sin(step * 1.6 + li * 0.9 + 1.3)));
    ctx.lineWidth = r * 0.011;
    ctx.stroke();
  }

  // Anillos de onda gravitacional expansivos
  for (let k = 0; k < 4; k++) {
    const p = (step * 0.27 + k / 4) % 1;
    const rad = r * (0.4 + p * 0.58);
    ctx.strokeStyle = withAlpha(k % 2 ? colors.secondary || '#a78bfa' : gridCol, (1 - p) * 0.55);
    ctx.lineWidth = r * 0.022 * (1 - p) + 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad, rad * 0.86, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = withAlpha('#ffffff', (1 - p) * 0.35);
    ctx.lineWidth = r * 0.008;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad, rad * 0.86, 0, 0, TAU);
    ctx.stroke();
  }

  // Estrellas atrapadas en la malla
  for (let i = 0; i < 26; i++) {
    const a = prand(i + 12) * TAU;
    const d = r * (0.48 + 0.46 * prand(i + 40));
    const tw = 0.35 + 0.55 * Math.abs(Math.sin(step * 2 + i * 1.3));
    ctx.fillStyle = withAlpha('#ffffff', tw);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.012, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Núcleo masivo: carátula
  const coreR = r * (0.355 + 0.011 * Math.sin(step * 2.8) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, gridCol, 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = gridCol;
  ctx.shadowBlur = 18 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha(colors.secondary || '#a78bfa', 0.85);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.035, 0, TAU);
  ctx.stroke();

  // Lente gravitacional: arcos curvados arriba y abajo
  ctx.strokeStyle = withAlpha('#e0f2fe', 0.62);
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.ellipse(0, 0, coreR * 1.25, coreR * 0.95, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, coreR * 1.25, coreR * 0.95, 0, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();

  ctx.restore();
};

/* 59. NUBE CUÁNTICA — Nube probabilística de electrones y orbitales rodeando la carátula. */
export const renderCoverQuantumCloud: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.3) + vol * 0.25;
  const palette = ['#67e8f9', '#c084fc', '#f0abfc', '#818cf8', '#fde68a'];

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#191542');
  bg.addColorStop(0.55, '#080a22');
  bg.addColorStop(1, '#010109');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, '#818cf8', 0.24 + 0.1 * pulse);
  ctx.restore();

  const coreR = r * (0.34 + 0.012 * Math.sin(step * 3.3) + vol * 0.012);

  // Nube de probabilidad: puntos en capas con rotación diferencial
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 190; i++) {
    const layer = i % 5;
    const baseD = coreR + r * (0.04 + layer * 0.09) + (prand(i + 5) - 0.5) * r * 0.11;
    const dir = i % 2 === 0 ? 1 : -1;
    const ang = prand(i + 17) * TAU + step * (0.35 + 0.16 * layer) * dir;
    const wobble = Math.sin(step * 2.2 + i * 0.8) * r * 0.025;
    const d = baseD + wobble;
    const px = Math.cos(ang) * d;
    const py = Math.sin(ang) * d * 0.92;
    const col = palette[i % palette.length];
    const tw = 0.3 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(step * 2.6 + i * 1.4), 2);
    const size = r * (0.009 + 0.02 * prand(i + 50));
    ctx.fillStyle = withAlpha(col, tw * 0.75);
    ctx.beginPath();
    ctx.arc(px, py, size, 0, TAU);
    ctx.fill();
  }

  // Ondas de densidad: anillos punteados respirando
  for (let k = 0; k < 3; k++) {
    const p = 0.5 + 0.5 * Math.sin(step * 1.8 + k * 2.1);
    const rad = r * (0.56 + k * 0.14 + p * 0.03);
    ctx.save();
    ctx.rotate(step * (k % 2 ? -0.25 : 0.2) + k);
    ctx.strokeStyle = withAlpha(palette[k + 1], 0.3 + 0.2 * p);
    ctx.lineWidth = r * 0.012;
    ctx.setLineDash([r * 0.018, r * 0.06]);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  ctx.restore();

  // Carátula: núcleo atómico
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.75, '#a78bfa', 0.34 + 0.15 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#ede9fe';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = '#a78bfa';
  ctx.shadowBlur = 18 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#c4b5fd', 0.85);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.036, 0, TAU);
  ctx.stroke();

  // Orbitales elípticos con electrones
  const orbitData = [
    { rx: r * 0.86, ry: r * 0.3, rot: 0.3, col: '#67e8f9', dir: 1 },
    { rx: r * 0.84, ry: r * 0.32, rot: 1.35, col: '#f0abfc', dir: -1 },
    { rx: r * 0.88, ry: r * 0.27, rot: 2.45, col: '#fde68a', dir: 1 }
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  orbitData.forEach((o, i) => {
    const rot = o.rot + step * 0.12 * o.dir;
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = withAlpha(o.col, 0.38);
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, TAU);
    ctx.stroke();
    const ang = step * 2.2 * o.dir + i * 2.2;
    for (let t = 8; t >= 1; t--) {
      const a = ang - t * 0.085 * o.dir;
      const ex = Math.cos(a) * o.rx;
      const ey = Math.sin(a) * o.ry;
      ctx.fillStyle = withAlpha(o.col, (1 - t / 9) * 0.55);
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.03 * (1 - t / 11), 0, TAU);
      ctx.fill();
    }
    const ex = Math.cos(ang) * o.rx;
    const ey = Math.sin(ang) * o.ry;
    glowCircle(ctx, ex, ey, r * 0.14, o.col, 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.042, 0, TAU);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  // Destellos cuánticos
  for (let i = 0; i < 10; i++) {
    const a = prand(i + 31) * TAU + step * 0.18;
    const d = r * (0.52 + 0.4 * prand(i + 70));
    const tw = 0.3 + 0.65 * Math.abs(Math.sin(step * 2.8 + i * 1.6));
    glowCircle(ctx, Math.cos(a) * d, Math.sin(a) * d, r * 0.04, '#ffffff', 0.5 * tw);
  }

  ctx.restore();
};

/* 60. LLAMARADA SOLAR — Sol con la carátula de núcleo, rayos giratorios y prominencias arqueadas. */
export const renderCoverSolarFlare: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.6) + vol * 0.3;
  const coreR = r * (0.39 + 0.012 * Math.sin(step * 3.6) + vol * 0.012);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.18, '#f97316', 0.34 + 0.12 * pulse);
  glowCircle(ctx, 0, 0, r * 0.86, '#fde047', 0.22 + 0.1 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  // Rayos solares giratorios
  ctx.save();
  ctx.rotate(step * 0.2);
  const rayCount = 28;
  for (let i = 0; i < rayCount; i++) {
    const a = (i * TAU) / rayCount;
    const flick = 0.5 + 0.5 * Math.sin(step * 3.2 + i * 1.9);
    const len = coreR + r * (0.09 + 0.14 * prand(i + 7) + 0.07 * flick + vol * 0.03);
    const halfW = r * (i % 2 === 0 ? 0.075 : 0.05);
    const g = ctx.createLinearGradient(Math.cos(a) * coreR, Math.sin(a) * coreR, Math.cos(a) * len, Math.sin(a) * len);
    const col = i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#fb923c' : '#f472b6';
    g.addColorStop(0, withAlpha(col, 0.85));
    g.addColorStop(1, withAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.035) * coreR, Math.sin(a - 0.035) * coreR);
    ctx.lineTo(Math.cos(a) * len - Math.sin(a) * halfW, Math.sin(a) * len + Math.cos(a) * halfW);
    ctx.lineTo(Math.cos(a) * len + Math.sin(a) * halfW, Math.sin(a) * len - Math.cos(a) * halfW);
    ctx.lineTo(Math.cos(a + 0.035) * coreR, Math.sin(a + 0.035) * coreR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Remolinos de plasma
  for (let i = 0; i < 46; i++) {
    const layer = i % 4;
    const dir = i % 2 === 0 ? 1 : -1;
    const a = prand(i + 5) * TAU + step * (0.9 + layer * 0.18) * dir;
    const d = coreR + r * (0.05 + layer * 0.085) + Math.sin(step * 3 + i) * r * 0.03;
    const col = i % 3 === 0 ? '#fde68a' : i % 3 === 1 ? '#fb923c' : '#f472b6';
    ctx.fillStyle = withAlpha(col, 0.35 + 0.45 * Math.abs(Math.sin(step * 2.8 + i * 1.1)));
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.01 + 0.015 * prand(i + 30)), 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Corona expansiva
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.3 + k / 3) % 1;
    ctx.strokeStyle = withAlpha(k % 2 ? '#fdba74' : '#fde68a', (1 - p) * 0.55);
    ctx.lineWidth = r * 0.026 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * (0.05 + p * 0.5), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Prominencias solares
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const base = i * (TAU / 6) + step * 0.08 + 0.2;
    const h = r * (0.16 + 0.12 * Math.abs(Math.sin(step * 2.1 + i * 1.6)) + vol * 0.08);
    const flick = 0.6 + 0.4 * Math.abs(Math.sin(step * 3 + i * 1.3));
    ctx.save();
    ctx.rotate(base);
    const r0 = coreR * Math.cos(0.17);
    const y0 = coreR * Math.sin(0.17);
    const reach = coreR + h;
    ctx.strokeStyle = withAlpha(i % 2 ? '#fb923c' : '#fbbf24', 0.85 * flick);
    ctx.lineWidth = r * 0.045;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(r0, -y0);
    ctx.bezierCurveTo(reach * 0.98, -reach * 0.3, reach * 0.98, reach * 0.3, r0, y0);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = withAlpha('#fffbeb', 0.85 * flick);
    ctx.lineWidth = r * 0.015;
    ctx.beginPath();
    ctx.moveTo(r0, -y0);
    ctx.bezierCurveTo(reach * 0.98, -reach * 0.3, reach * 0.98, reach * 0.3, r0, y0);
    ctx.stroke();
    // Nodo brillante en la cima de la prominencia
    glowCircle(ctx, reach * 0.98, 0, r * 0.07, '#fff7ed', 0.8 * flick);
    ctx.fillStyle = `rgba(255,255,255,${0.85 * flick})`;
    ctx.beginPath();
    ctx.arc(reach * 0.98, 0, r * 0.018, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Núcleo solar: carátula
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.65, '#fde047', 0.36 + 0.16 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Tinte cálido en el borde
  ctx.save();
  const rim = ctx.createRadialGradient(0, 0, coreR * 0.72, 0, 0, coreR);
  rim.addColorStop(0, 'rgba(251,146,60,0)');
  rim.addColorStop(1, 'rgba(251,146,60,0.35)');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Borde incandescente
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = '#fb923c';
  ctx.shadowBlur = 24 + 14 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#fdba74', 0.95);
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.034, 0, TAU);
  ctx.stroke();

  // Fulguración de superficie
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = r * 0.018;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, coreR - r * 0.045, Math.PI * 1.08, Math.PI * 1.4);
  ctx.stroke();

  ctx.restore();
};

/* 61. REJILLA LÁSER — Cámara de seguridad con haces láser entrecruzados y la carátula como tesoro central. */
export const renderCoverLaserGrid: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.5) + vol * 0.25;
  const red = '#fb7185';
  const cyan = '#22d3ee';

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#1b1233');
  bg.addColorStop(0.55, '#090d1c');
  bg.addColorStop(1, '#010208');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Cuadrícula tenue de fondo
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = 'rgba(148,163,184,0.12)';
  ctx.lineWidth = r * 0.007;
  for (let i = -4; i <= 4; i++) {
    const d = i * r * 0.24;
    ctx.beginPath();
    ctx.moveTo(d, -r);
    ctx.lineTo(d, r);
    ctx.moveTo(-r, d);
    ctx.lineTo(r, d);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.12, red, 0.2 + 0.08 * pulse);
  ctx.restore();

  const coreR = r * (0.35 + 0.011 * Math.sin(step * 3.5) + vol * 0.012);

  // Haces láser entrecruzados (detrás de la carátula)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  // Capa roja: haces verticales en rotación
  ctx.save();
  ctx.rotate(step * 0.24);
  for (let j = -5; j <= 5; j++) {
    const x = j * r * 0.155 + Math.sin(step * 2.2 + j) * r * 0.022;
    const flick = 0.45 + 0.4 * Math.abs(Math.sin(step * 3 + j * 1.3));
    ctx.strokeStyle = withAlpha(red, flick);
    ctx.lineWidth = r * 0.012;
    ctx.shadowColor = red;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x, -r * 1.15);
    ctx.lineTo(x, r * 1.15);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();

  // Capa cian: haces horizontales en rotación opuesta
  ctx.save();
  ctx.rotate(-step * 0.18 + 0.35);
  for (let j = -5; j <= 5; j++) {
    const y = j * r * 0.165 + Math.cos(step * 2 + j) * r * 0.022;
    const flick = 0.45 + 0.4 * Math.abs(Math.cos(step * 2.7 + j * 1.1));
    ctx.strokeStyle = withAlpha(cyan, flick);
    ctx.lineWidth = r * 0.012;
    ctx.shadowColor = cyan;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, y);
    ctx.lineTo(r * 1.15, y);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();

  // Haces diagonales tenues
  for (let k = 0; k < 2; k++) {
    const a = step * (k === 0 ? 0.35 : -0.28) + k * 1.2;
    ctx.save();
    ctx.rotate(a);
    for (let j = -2; j <= 2; j++) {
      const x = j * r * 0.42;
      ctx.strokeStyle = withAlpha(k === 0 ? red : cyan, 0.22);
      ctx.lineWidth = r * 0.02;
      ctx.beginPath();
      ctx.moveTo(x, -r * 1.1);
      ctx.lineTo(x, r * 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Nodos / chispas en los cruces
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const a = prand(i + 4) * TAU + step * 0.1;
    const d = r * (coreR / r + 0.1 + 0.48 * prand(i + 30));
    const tw = Math.pow(0.5 + 0.5 * Math.sin(step * 4 + i * 1.9), 2);
    const col = i % 2 ? red : cyan;
    glowCircle(ctx, Math.cos(a) * d, Math.sin(a) * d, r * 0.07, col, 0.8 * tw);
    ctx.fillStyle = `rgba(255,255,255,${0.85 * tw})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.016, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Carátula central
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.65, '#f0abfc', 0.32 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Aro de contención segmentado
  ctx.save();
  ctx.rotate(step * 0.35);
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    ctx.strokeStyle = withAlpha(i % 2 ? red : cyan, 0.85);
    ctx.lineWidth = r * 0.02;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.035, a, a + 0.62);
    ctx.stroke();
  }
  ctx.restore();

  // Borde luminoso de la carátula
  ctx.strokeStyle = '#fdf4ff';
  ctx.lineWidth = r * 0.026;
  ctx.shadowColor = '#f0abfc';
  ctx.shadowBlur = 18 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Dos haces finos frontales para sensación de profundidad
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();
  ctx.rotate(step * 0.24);
  const xFront = Math.sin(step * 1.5) * r * 0.28;
  ctx.strokeStyle = withAlpha(red, 0.3);
  ctx.lineWidth = r * 0.008;
  ctx.beginPath();
  ctx.moveTo(xFront, -r);
  ctx.lineTo(xFront, r);
  ctx.stroke();
  ctx.rotate(-step * 0.42 - 0.35);
  const yFront = Math.cos(step * 1.7) * r * 0.28;
  ctx.strokeStyle = withAlpha(cyan, 0.3);
  ctx.beginPath();
  ctx.moveTo(-r, yFront);
  ctx.lineTo(r, yFront);
  ctx.stroke();
  ctx.restore();

  // Aro exterior
  ctx.strokeStyle = withAlpha('#fda4af', 0.5);
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.stroke();

  ctx.restore();
};

/* 62. MOTOR DE IONES — Propulsor azul con álabes giratorios, anillos iónicos y estela de plasma. */
export const renderCoverIonEngine: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.7) + vol * 0.35;
  const ion = '#38bdf8';
  const ionLight = '#bae6fd';

  const bg = ctx.createRadialGradient(0, -r * 0.1, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#0b2545');
  bg.addColorStop(0.55, '#061224');
  bg.addColorStop(1, '#01040c');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Estela de iones (cono inferior)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.clip();
  const plume = ctx.createLinearGradient(0, r * 0.18, 0, r * 1.02);
  plume.addColorStop(0, 'rgba(224,242,254,0.8)');
  plume.addColorStop(0.25, withAlpha(ion, 0.65));
  plume.addColorStop(0.65, withAlpha('#6366f1', 0.32));
  plume.addColorStop(1, 'rgba(99,102,241,0)');
  ctx.fillStyle = plume;
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, r * 0.16);
  ctx.lineTo(r * 0.22, r * 0.16);
  ctx.lineTo(r * 0.58, r * 1.02);
  ctx.lineTo(-r * 0.58, r * 1.02);
  ctx.closePath();
  ctx.fill();

  // Núcleo blanco de la estela
  const corePlume = ctx.createLinearGradient(0, r * 0.2, 0, r * 0.92);
  corePlume.addColorStop(0, 'rgba(255,255,255,0.85)');
  corePlume.addColorStop(0.4, withAlpha(ionLight, 0.5));
  corePlume.addColorStop(1, withAlpha(ion, 0));
  ctx.fillStyle = corePlume;
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, r * 0.2);
  ctx.lineTo(r * 0.1, r * 0.2);
  ctx.lineTo(r * 0.22, r * 0.95);
  ctx.lineTo(-r * 0.22, r * 0.95);
  ctx.closePath();
  ctx.fill();

  // Partículas expulsadas hacia abajo
  for (let i = 0; i < 36; i++) {
    const p = (step * (0.55 + 0.35 * prand(i + 40)) + prand(i + 7)) % 1;
    const spread = r * (0.06 + p * 0.46) * (0.4 + 0.6 * prand(i + 20));
    const px = (prand(i + 50) - 0.5) * 2 * spread + Math.sin(step * 2 + i) * r * 0.02;
    const py = r * (0.2 + p * 0.8);
    const a = (1 - p) * (0.45 + 0.45 * prand(i + 80));
    ctx.strokeStyle = withAlpha(i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? ion : '#818cf8', a);
    ctx.lineWidth = r * (0.008 + 0.012 * prand(i + 90));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px * 0.97, py - r * 0.04);
    ctx.stroke();
  }

  // Anillos iónicos pulsantes
  for (let k = 0; k < 4; k++) {
    const p = (step * 0.5 + k / 4) % 1;
    const yy = r * (0.28 + p * 0.68);
    const rx = r * (0.24 + p * 0.34);
    const alpha = (1 - p) * 0.8;
    ctx.strokeStyle = withAlpha(k % 2 ? '#ffffff' : ionLight, alpha);
    ctx.lineWidth = r * 0.024 * (1 - p) + 1;
    ctx.shadowColor = ion;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.ellipse(0, yy, rx, rx * 0.26, 0, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // Núcleo del motor: carátula
  const coreR = r * (0.36 + 0.011 * Math.sin(step * 3.7) + vol * 0.012);

  // Álabe del ventilador giratorio alrededor de la carátula
  ctx.save();
  ctx.rotate(step * 1.6);
  const blades = 18;
  for (let i = 0; i < blades; i++) {
    const a = (i * TAU) / blades;
    const g = ctx.createLinearGradient(Math.cos(a) * coreR, Math.sin(a) * coreR, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
    g.addColorStop(0, '#1e293b');
    g.addColorStop(0.5, i % 2 ? '#475569' : '#64748b');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (coreR + r * 0.02), Math.sin(a) * (coreR + r * 0.02));
    ctx.lineTo(Math.cos(a + 0.13) * r * 0.58, Math.sin(a + 0.13) * r * 0.58);
    ctx.lineTo(Math.cos(a + 0.22) * r * 0.58, Math.sin(a + 0.22) * r * 0.58);
    ctx.lineTo(Math.cos(a + 0.1) * (coreR + r * 0.02), Math.sin(a + 0.1) * (coreR + r * 0.02));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(ionLight, 0.28);
    ctx.lineWidth = r * 0.008;
    ctx.stroke();
  }
  ctx.restore();

  // Anillo exterior de la tobera
  const nozzle = ctx.createRadialGradient(-r * 0.12, -r * 0.15, r * 0.1, 0, 0, r * 0.72);
  nozzle.addColorStop(0, '#475569');
  nozzle.addColorStop(0.55, '#1e293b');
  nozzle.addColorStop(1, '#020617');
  ctx.fillStyle = nozzle;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.69, 0, TAU);
  ctx.arc(0, 0, r * 0.57, 0, TAU, true);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.6)';
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.69, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.57, 0, TAU);
  ctx.stroke();
  // Luces de la tobera
  ctx.save();
  ctx.rotate(-step * 0.8);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    ctx.fillStyle = withAlpha(i % 2 ? ion : '#f472b6', 0.55 + 0.45 * Math.abs(Math.sin(step * 3 + i)));
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.63, Math.sin(a) * r * 0.63, r * 0.022, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Glow del núcleo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.55, ion, 0.32 + 0.16 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Borde de la cámara de iones
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = ion;
  ctx.shadowBlur = 18 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha(ion, 0.9);
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.032, 0, TAU);
  ctx.stroke();

  // Anillos iónicos delanteros (mitad inferior sobre la carátula)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.clip();
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.5 + k / 3) % 1;
    const yy = r * (0.2 + p * 0.72);
    const rx = r * (0.2 + p * 0.36);
    ctx.strokeStyle = withAlpha('#ffffff', (1 - p) * 0.55);
    ctx.lineWidth = r * 0.02 * (1 - p) + 1;
    ctx.beginPath();
    ctx.ellipse(0, yy, rx, rx * 0.25, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();

  // Arco superior de entrada
  ctx.strokeStyle = withAlpha(ionLight, 0.5);
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.89, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  ctx.restore();
};

/* 63. TOKAMAK DE FUSIÓN — Toroide de plasma incandescente con bobinas magnéticas y la carátula en el eje. */
export const renderCoverFusionTokamak: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.2) + vol * 0.3;

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#1b1340');
  bg.addColorStop(0.55, '#080b20');
  bg.addColorStop(1, '#010108');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Estrellas tenues
  for (let i = 0; i < 30; i++) {
    const a = prand(i + 3) * TAU;
    const d = Math.sqrt(prand(i + 40)) * r * 0.9;
    ctx.fillStyle = `rgba(224,231,255,${0.2 + 0.35 * Math.abs(Math.sin(step * 1.6 + i))})`;
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, r * 0.011, r * 0.011);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.16, '#f472b6', 0.24 + 0.1 * pulse);
  glowCircle(ctx, 0, 0, r * 0.95, '#22d3ee', 0.16);
  ctx.restore();

  const torusRot = -0.22;
  const rx = r * 0.91;
  const ry = r * 0.47;

  ctx.save();
  ctx.rotate(torusRot);

  // Cámara oscura del toroide
  ctx.strokeStyle = '#16213b';
  ctx.lineWidth = r * 0.23;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148,163,184,0.4)';
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx + r * 0.11, ry + r * 0.11, 0, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - r * 0.11, ry - r * 0.11, 0, 0, TAU);
  ctx.stroke();

  // Plasma del toroide
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const plasma = ctx.createLinearGradient(-rx, 0, rx, 0);
  plasma.addColorStop(0, '#22d3ee');
  plasma.addColorStop(0.3, '#e0f2fe');
  plasma.addColorStop(0.55, '#f0abfc');
  plasma.addColorStop(0.8, '#fbbf24');
  plasma.addColorStop(1, '#fb7185');
  ctx.strokeStyle = plasma;
  ctx.lineWidth = r * (0.14 + 0.018 * pulse);
  ctx.shadowColor = '#f472b6';
  ctx.shadowBlur = 20 + 10 * pulse;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = r * 0.036;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.stroke();

  // Bobinas de campo toroidal
  const coils = 18;
  for (let i = 0; i < coils; i++) {
    const phi = (i / coils) * TAU + step * 0.22;
    const cxp = Math.cos(phi) * rx;
    const cyp = Math.sin(phi) * ry;
    const radialAngle = Math.atan2(cyp, cxp);
    ctx.save();
    ctx.translate(cxp, cyp);
    ctx.rotate(radialAngle);
    ctx.strokeStyle = 'rgba(203,213,225,0.72)';
    ctx.lineWidth = r * 0.02;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.15, r * 0.06, 0, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // Partículas de plasma circulando por el toroide
  for (let i = 0; i < 30; i++) {
    const phi = step * 1.6 + (i / 30) * TAU;
    const px = Math.cos(phi) * rx;
    const py = Math.sin(phi) * ry;
    const col = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#67e8f9' : '#f0abfc';
    const tw = 0.5 + 0.5 * Math.abs(Math.sin(step * 3 + i * 1.3));
    glowCircle(ctx, px, py, r * 0.07, col, 0.8 * tw);
    ctx.fillStyle = `rgba(255,255,255,${0.85 * tw})`;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.02, 0, TAU);
    ctx.fill();
  }

  // Fogonazos de fusión en los extremos del toroide
  for (let s = 0; s < 2; s++) {
    const phi = s * Math.PI + 0.2 * Math.sin(step * 0.7 + s);
    const fx = Math.cos(phi) * rx;
    const fy = Math.sin(phi) * ry;
    const fl = Math.pow(0.5 + 0.5 * Math.sin(step * 3.4 + s * 2.1), 3);
    glowCircle(ctx, fx, fy, r * 0.28, '#fef3c7', 0.35 + 0.55 * fl + vol * 0.15);
    ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * fl})`;
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.035, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Centro del toroide: carátula
  const coreR = r * (0.33 + 0.011 * Math.sin(step * 3.2) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.65, '#67e8f9', 0.32 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Bobina central (solenoide)
  ctx.save();
  ctx.rotate(-step * 0.3);
  ctx.strokeStyle = withAlpha('#bae6fd', 0.65);
  ctx.lineWidth = r * 0.018;
  ctx.setLineDash([r * 0.045, r * 0.05]);
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.035, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#f0abfc', 0.9);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.018, 0, TAU);
  ctx.stroke();

  ctx.restore();
};

/* 64. MANDALA CYBER — Mandala de circuitos neón con pétalos, nodos y geometría octogonal alrededor de la carátula. */
export const renderCoverCyberMandala: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.1) + vol * 0.25;
  const c1 = colors.primary || '#22d3ee';
  const c2 = colors.secondary || '#a855f7';
  const c3 = colors.accent || '#f472b6';

  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#1c1040');
  bg.addColorStop(0.55, '#0a0a24');
  bg.addColorStop(1, '#01010a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.14, c2, 0.26 + 0.1 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  // Pétalos exteriores con circuitos (8)
  ctx.save();
  ctx.rotate(step * 0.14);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 8 + (i % 2) * 0.16);
    const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c3 : c2;
    const breathe = 1 + 0.04 * Math.sin(step * 2.2 + i * 1.3) + vol * 0.03;
    ctx.scale(breathe, breathe);
    // Pétalo romboidal
    ctx.fillStyle = withAlpha(col, 0.1 + 0.05 * pulse);
    ctx.strokeStyle = withAlpha(col, 0.82);
    ctx.lineWidth = r * 0.016;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(r * 0.45, 0);
    ctx.lineTo(r * 0.66, -r * 0.17);
    ctx.lineTo(r * 0.95, 0);
    ctx.lineTo(r * 0.66, r * 0.17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Nervio central
    ctx.strokeStyle = withAlpha('#ffffff', 0.45);
    ctx.lineWidth = r * 0.01;
    ctx.beginPath();
    ctx.moveTo(r * 0.48, 0);
    ctx.lineTo(r * 0.84, 0);
    ctx.stroke();
    // Trazados de circuito laterales
    ctx.strokeStyle = withAlpha(col, 0.7);
    ctx.lineWidth = r * 0.012;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 0.075);
    ctx.lineTo(r * 0.56, -r * 0.28);
    ctx.lineTo(r * 0.72, -r * 0.28);
    ctx.moveTo(r * 0.56, r * 0.075);
    ctx.lineTo(r * 0.56, r * 0.28);
    ctx.lineTo(r * 0.72, r * 0.28);
    ctx.stroke();
    const tw = 0.5 + 0.5 * Math.abs(Math.sin(step * 2.6 + i));
    ctx.fillStyle = withAlpha('#ffffff', 0.85 * tw);
    ctx.beginPath();
    ctx.arc(r * 0.72, -r * 0.28, r * 0.022, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.72, r * 0.28, r * 0.022, 0, TAU);
    ctx.fill();
    ctx.fillStyle = withAlpha(col, 0.95);
    ctx.beginPath();
    ctx.arc(r * 0.85, 0, r * 0.028, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Anillos concéntricos segmentados (contrarrotantes)
  ctx.save();
  ctx.rotate(-step * 0.24);
  for (let k = 0; k < 2; k++) {
    const rad = r * (k === 0 ? 0.73 : 0.82);
    const col = k === 0 ? '#a5f3fc' : c3;
    ctx.strokeStyle = withAlpha(col, 0.55);
    ctx.lineWidth = r * 0.016;
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + k * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a, a + 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pequeños triángulos orbitando
  ctx.save();
  ctx.rotate(step * 0.32);
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    const rad = r * 0.9;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(step * 2.5 + i * 1.4));
    ctx.save();
    ctx.translate(Math.cos(a) * rad, Math.sin(a) * rad);
    ctx.rotate(a + Math.PI / 2 + step * 0.4);
    ctx.fillStyle = withAlpha(i % 2 ? c1 : c3, 0.35 + 0.55 * tw);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.045);
    ctx.lineTo(r * 0.04, r * 0.03);
    ctx.lineTo(-r * 0.04, r * 0.03);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Puntos de nodo en el anillo interior
  ctx.save();
  ctx.rotate(-step * 0.45);
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24;
    const rad = r * 0.54;
    const col = i % 3 === 0 ? c1 : i % 3 === 1 ? c3 : c2;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(step * 3 + i));
    glowCircle(ctx, Math.cos(a) * rad, Math.sin(a) * rad, r * 0.05, col, 0.7 * tw);
    ctx.fillStyle = withAlpha('#ffffff', 0.9 * tw);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, r * 0.014, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Aro exterior
  ctx.strokeStyle = withAlpha(c1, 0.6);
  ctx.lineWidth = r * 0.018;
  ctx.setLineDash([r * 0.06, r * 0.04]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.955, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Núcleo: carátula
  const coreR = r * (0.335 + 0.011 * Math.sin(step * 3.1) + vol * 0.012);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.65, c2, 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Aro octogonal de circuito alrededor de la carátula
  ctx.save();
  ctx.rotate(-step * 0.2);
  for (let i = 0; i < 8; i++) {
    const a = i * (TAU / 8);
    const col = i % 2 ? c1 : c3;
    ctx.strokeStyle = withAlpha(col, 0.9);
    ctx.lineWidth = r * 0.022;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.045, a, a + 0.58);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (coreR + r * 0.045), Math.sin(a) * (coreR + r * 0.045), r * 0.022, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Borde de la carátula
  ctx.strokeStyle = '#f5f3ff';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = c2;
  ctx.shadowBlur = 18 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha(c1, 0.9);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.024, 0, TAU);
  ctx.stroke();

  ctx.restore();
};
