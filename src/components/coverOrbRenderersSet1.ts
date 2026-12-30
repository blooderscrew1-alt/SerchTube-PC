// Set 1 (33-40): versiones con carátula de los arquetipos clásicos.
import {
  CoverOrbRenderer,
  TAU,
  prand,
  withAlpha,
  drawCoverRect,
  drawCoverCircle,
  glowCircle,
  hexPath,
  roundRectPath
} from './coverOrbShared';

/* 33. ARC REACTOR — Núcleo luminoso con la carátula en el corazón y bobinas de cobre giratorias. */
export const renderCoverArcReactor: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  const pulse = 0.5 + 0.5 * Math.sin(step * 4.2) + vol * 0.35;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.18, colors.primary, 0.32 + 0.14 * pulse);
  glowCircle(ctx, 0, 0, r * 0.76, '#7dd3fc', 0.28 + 0.16 * pulse);
  ctx.restore();

  // Cuerpo metálico
  const body = ctx.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.08, 0, 0, r);
  body.addColorStop(0, '#64748b');
  body.addColorStop(0.45, '#1e293b');
  body.addColorStop(1, '#020617');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Biseles exteriores
  ctx.strokeStyle = 'rgba(148,163,184,0.55)';
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.965, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(2,6,23,0.9)';
  ctx.lineWidth = r * 0.045;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.928, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = withAlpha(colors.primary, 0.35 + 0.2 * pulse);
  ctx.lineWidth = r * 0.012;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, TAU);
  ctx.stroke();

  // Bobinas de cobre giratorias
  const coils = 10;
  const coilRot = step * 0.32;
  for (let i = 0; i < coils; i++) {
    ctx.save();
    ctx.rotate(coilRot + (i * TAU) / coils);
    const coilGrad = ctx.createLinearGradient(r * 0.61, 0, r * 0.86, 0);
    coilGrad.addColorStop(0, '#7c2d12');
    coilGrad.addColorStop(0.45, i % 2 ? '#f59e0b' : '#fbbf24');
    coilGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = coilGrad;
    ctx.shadowColor = withAlpha('#f59e0b', 0.65);
    ctx.shadowBlur = 8 + 8 * pulse;
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 0.085);
    ctx.lineTo(r * 0.85, -r * 0.06);
    ctx.lineTo(r * 0.85, r * 0.06);
    ctx.lineTo(r * 0.62, r * 0.085);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,237,213,0.45)';
    ctx.lineWidth = r * 0.008;
    ctx.stroke();
    // Punto emisivo entre bobinas
    ctx.fillStyle = withAlpha('#bae6fd', 0.45 + 0.45 * pulse);
    ctx.beginPath();
    ctx.arc(r * 0.89, 0, r * 0.016, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Aro interior de acero
  const innerRing = ctx.createRadialGradient(0, 0, r * 0.46, 0, 0, r * 0.58);
  innerRing.addColorStop(0, '#0f172a');
  innerRing.addColorStop(0.55, '#475569');
  innerRing.addColorStop(1, '#0f172a');
  ctx.fillStyle = innerRing;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.57, 0, TAU);
  ctx.fill();

  // Segmentos triangulares luminosos del reactor
  ctx.save();
  ctx.rotate(-step * 0.5);
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3;
    ctx.strokeStyle = '#e0f2fe';
    ctx.shadowColor = colors.primary;
    ctx.shadowBlur = 14 + 10 * pulse;
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, a - 0.55, a + 0.55);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(colors.primary, 0.85);
    ctx.lineWidth = r * 0.02;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.475, a - 0.6, a + 0.6);
    ctx.stroke();
  }
  ctx.restore();

  // Onda de energía expansiva
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.5 + k / 3) % 1;
    const rad = r * (0.5 + p * 0.48);
    ctx.strokeStyle = withAlpha(colors.primary, (1 - p) * 0.5);
    ctx.lineWidth = r * 0.02 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Rayos radiales tenues
  for (let i = 0; i < 12; i++) {
    const a = step * 0.18 + (i * TAU) / 12;
    const flick = 0.08 + 0.22 * Math.abs(Math.sin(step * 2.6 + i * 1.7));
    ctx.strokeStyle = withAlpha(colors.primary, flick);
    ctx.lineWidth = r * 0.012;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
    ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
    ctx.stroke();
  }

  // Núcleo: carátula
  const coreR = r * (0.405 + 0.012 * Math.sin(step * 4.2));
  glowCircle(ctx, 0, 0, coreR * 1.45, '#bae6fd', 0.35 + 0.2 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = 'rgba(224,242,254,0.95)';
  ctx.lineWidth = r * 0.026;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 16 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha(colors.primary, 0.9);
  ctx.lineWidth = r * 0.012;
  ctx.beginPath();
  ctx.arc(0, 0, coreR - r * 0.035, 0, TAU);
  ctx.stroke();

  // Reflejo de cristal
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = r * 0.018;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, coreR - r * 0.045, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();

  ctx.restore();
};

/* 34. CYBER EYE — Iris mecánico con diafragma de 12 hojas que respira y revela la carátula. */
export const renderCoverCyberEye: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  const pulse = 0.5 + 0.5 * Math.sin(step * 2.4);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.16, colors.primary, 0.28 + 0.12 * pulse);
  ctx.restore();

  // Órbita exterior oscura
  const socket = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  socket.addColorStop(0, '#334155');
  socket.addColorStop(0.5, '#0b1220');
  socket.addColorStop(1, '#020617');
  ctx.fillStyle = socket;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  // Aro de titanio con tornillos
  ctx.strokeStyle = 'rgba(148,163,184,0.55)';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(2,6,23,0.95)';
  ctx.lineWidth = r * 0.055;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + Math.PI / 8;
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, r * 0.023, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.94 - r * 0.006, Math.sin(a) * r * 0.94 - r * 0.006, r * 0.01, 0, TAU);
    ctx.fill();
  }

  // Marca HUD exterior giratoria
  ctx.save();
  ctx.rotate(-step * 0.22);
  for (let i = 0; i < 60; i++) {
    const a = (i * TAU) / 60;
    const long = i % 5 === 0;
    ctx.strokeStyle = withAlpha(long ? colors.primary : '#94a3b8', long ? 0.8 : 0.32);
    ctx.lineWidth = long ? r * 0.014 : r * 0.007;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
    ctx.lineTo(Math.cos(a) * r * (long ? 0.8 : 0.845), Math.sin(a) * r * (long ? 0.8 : 0.845));
    ctx.stroke();
  }
  ctx.restore();

  // Arcos segmentados concéntricos
  ctx.save();
  ctx.rotate(step * 0.3);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    ctx.strokeStyle = withAlpha(i % 2 ? colors.secondary : colors.primary, 0.55);
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, a, a + 0.72);
    ctx.stroke();
  }
  ctx.restore();

  // Carátula en la pupila
  const pupilR = r * (0.4 + 0.014 * Math.sin(step * 1.4) + vol * 0.012);
  glowCircle(ctx, 0, 0, pupilR * 1.5, colors.primary, 0.3 + 0.15 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, pupilR, colors);

  // Escaneo vertical sobre la pupila
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, pupilR, 0, TAU);
  ctx.clip();
  const scanY = ((step * 0.45) % 1) * 2 * pupilR - pupilR;
  const scanGrad = ctx.createLinearGradient(0, scanY - r * 0.06, 0, scanY + r * 0.03);
  scanGrad.addColorStop(0, withAlpha(colors.primary, 0));
  scanGrad.addColorStop(1, withAlpha('#ffffff', 0.55));
  ctx.fillStyle = scanGrad;
  ctx.fillRect(-pupilR, scanY - r * 0.06, pupilR * 2, r * 0.09);
  ctx.restore();

  // Diafragma: 12 hojas metálicas rotatorias alrededor de la pupila
  ctx.save();
  ctx.rotate(step * 0.24);
  const blades = 12;
  for (let i = 0; i < blades; i++) {
    const a0 = (i * TAU) / blades;
    const a1 = a0 + TAU / blades - 0.045;
    const innerR = r * (0.425 + 0.014 * Math.sin(step * 1.8 + i * 0.9));
    const grad = ctx.createLinearGradient(Math.cos(a0) * innerR, Math.sin(a0) * innerR, Math.cos(a0) * r * 0.78, Math.sin(a0) * r * 0.78);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.55, '#475569');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, a0, a1);
    ctx.lineTo(Math.cos(a1 - 0.18) * innerR, Math.sin(a1 - 0.18) * innerR);
    ctx.arc(0, 0, innerR, a1 - 0.18, a0 - 0.1, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(colors.primary, 0.5);
    ctx.lineWidth = r * 0.009;
    ctx.stroke();
  }
  ctx.restore();

  // Haz de escaneo giratorio
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beamA = step * 1.25;
  ctx.fillStyle = withAlpha(colors.primary, 0.22);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r * 0.76, beamA, beamA + 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = withAlpha('#e0f2fe', 0.8);
  ctx.lineWidth = r * 0.013;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(beamA) * r * 0.76, Math.sin(beamA) * r * 0.76);
  ctx.stroke();
  ctx.restore();

  // Retícula de objetivo
  const lock = r * (0.56 + 0.025 * Math.sin(step * 2.6));
  ctx.strokeStyle = withAlpha('#e0f2fe', 0.8 - 0.2 * pulse);
  ctx.lineWidth = r * 0.018;
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + Math.PI / 4;
    const x = Math.cos(a) * lock;
    const y = Math.sin(a) * lock;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-r * 0.07, -r * 0.055);
    ctx.lineTo(-r * 0.07, -r * 0.01);
    ctx.moveTo(-r * 0.07, -r * 0.055);
    ctx.lineTo(-r * 0.025, -r * 0.055);
    ctx.stroke();
    ctx.restore();
  }

  // Destello de enfoque
  ctx.fillStyle = withAlpha('#ffffff', 0.75);
  ctx.beginPath();
  ctx.arc(-pupilR * 0.36, -pupilR * 0.4, r * 0.028, 0, TAU);
  ctx.fill();
  ctx.fillStyle = withAlpha(colors.accent || '#f43f5e', 0.6 + 0.4 * Math.sin(step * 6));
  ctx.beginPath();
  ctx.arc(r * 0.62, -r * 0.6, r * 0.024, 0, TAU);
  ctx.fill();

  ctx.restore();
};

/* 35. PULSAR — Estrella de neutrones con haces de faro opuestos y campo magnético. */
export const renderCoverPulsar: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.1) + vol * 0.25;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, colors.secondary, 0.3);
  ctx.restore();

  // Fondo espacial
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.clip();
  const space = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  space.addColorStop(0, '#1e1b4b');
  space.addColorStop(0.6, '#09091f');
  space.addColorStop(1, '#02020a');
  ctx.fillStyle = space;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  for (let i = 0; i < 55; i++) {
    const a = prand(i + 2) * TAU;
    const d = Math.sqrt(prand(i + 70)) * r * 0.95;
    const tw = 0.35 + 0.55 * Math.abs(Math.sin(step * 1.8 + i * 1.3));
    ctx.fillStyle = `rgba(255,255,255,${tw})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.006 + 0.008 * prand(i + 120)), 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Campo magnético: elipses contrarrotatorias
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate(i * (Math.PI / 4) - step * 0.22);
    ctx.strokeStyle = withAlpha(i % 2 ? colors.secondary : colors.primary, 0.34);
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.8, r * 0.3, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Ondas de radio expansivas
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.42 + k / 3) % 1;
    ctx.strokeStyle = withAlpha(colors.primary, (1 - p) * 0.45);
    ctx.lineWidth = r * 0.018 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.44 + p * 0.55), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Haces de faro giratorios (dos conos opuestos)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(step * 0.85);
  for (let side = 0; side < 2; side++) {
    ctx.save();
    ctx.rotate(side * Math.PI);
    const beam = ctx.createLinearGradient(r * 0.2, 0, r * 1.08, 0);
    beam.addColorStop(0, withAlpha('#ffffff', 0.7));
    beam.addColorStop(0.25, withAlpha(colors.primary, 0.5));
    beam.addColorStop(1, withAlpha(colors.primary, 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(r * 0.2, -r * 0.04);
    ctx.lineTo(r * 1.08, -r * 0.33);
    ctx.lineTo(r * 1.08, r * 0.33);
    ctx.lineTo(r * 0.2, r * 0.04);
    ctx.closePath();
    ctx.fill();
    // Chispas dentro del haz
    for (let j = 0; j < 6; j++) {
      const d = r * (0.32 + j * 0.12);
      const off = Math.sin(step * 5 + j * 2.4 + side) * r * 0.12 * (d / r);
      ctx.fillStyle = withAlpha('#ffffff', 0.5 + 0.4 * Math.abs(Math.sin(step * 3 + j)));
      ctx.beginPath();
      ctx.arc(d, off, r * 0.016, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // Orbitas de partículas
  for (let k = 0; k < 2; k++) {
    const rot = k * 1.1 + step * (k % 2 ? -0.35 : 0.28);
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = withAlpha(colors.accent || '#f472b6', 0.32);
    ctx.lineWidth = r * 0.01;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.86, r * 0.28, 0, 0, TAU);
    ctx.stroke();
    const a = step * (2.1 + k * 0.5) + k * 1.8;
    const px = Math.cos(a) * r * 0.86;
    const py = Math.sin(a) * r * 0.28;
    glowCircle(ctx, px, py, r * 0.12, k ? colors.accent : '#a5f3fc', 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.03, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Estrella de neutrones: carátula
  const coreR = r * (0.39 + 0.012 * Math.sin(step * 3.1) + vol * 0.01);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.6, '#c4b5fd', 0.32 + 0.16 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#f5f3ff';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 20 + 14 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Segmentos luminosos girando sobre el borde
  ctx.save();
  ctx.rotate(-step * 0.9);
  ctx.strokeStyle = withAlpha('#ffffff', 0.8);
  ctx.lineWidth = r * 0.018;
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.022, a, a + 0.5);
    ctx.stroke();
  }
  ctx.restore();

  // Reflejo
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = r * 0.016;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, coreR - r * 0.04, Math.PI * 1.08, Math.PI * 1.4);
  ctx.stroke();

  ctx.restore();
};

/* 36. SINGULARIDAD — Agujero negro con disco de acreción y materia espiral alrededor de la carátula. */
export const renderCoverSingularity: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.2);

  // Fondo profundo
  const bg = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
  bg.addColorStop(0, '#1e1033');
  bg.addColorStop(0.5, '#080614');
  bg.addColorStop(1, '#010104');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98, 0, TAU);
  ctx.clip();

  // Estrellas de fondo
  for (let i = 0; i < 45; i++) {
    const a = prand(i + 1) * TAU;
    const d = Math.sqrt(prand(i + 60)) * r;
    const tw = 0.3 + 0.5 * Math.abs(Math.sin(step * 1.5 + i));
    ctx.fillStyle = `rgba(226,232,240,${tw})`;
    ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, r * 0.013, r * 0.013);
  }

  const diskPalette = ['#fde68a', '#fdba74', '#fb923c', '#f472b6', '#c4b5fd', '#ffffff', '#93c5fd'];
  const tilt = -0.2;

  const drawDisk = (front: boolean) => {
    ctx.save();
    ctx.rotate(tilt);
    ctx.globalCompositeOperation = 'lighter';
    // Banda continua del disco
    const showBack = !front;
    ctx.strokeStyle = withAlpha(front ? '#fb923c' : '#a78bfa', front ? 0.85 : 0.45);
    ctx.lineWidth = r * (front ? 0.07 : 0.05);
    ctx.shadowColor = front ? '#fb923c' : '#8b5cf6';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    if (showBack) ctx.ellipse(0, 0, r * 0.95, r * 0.32, 0, Math.PI, TAU);
    else ctx.ellipse(0, 0, r * 0.95, r * 0.32, 0, 0, Math.PI);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    if (showBack) ctx.ellipse(0, 0, r * 0.9, r * 0.28, 0, Math.PI, TAU);
    else ctx.ellipse(0, 0, r * 0.9, r * 0.28, 0, 0, Math.PI);
    ctx.stroke();

    // Partículas del disco
    for (let i = 0; i < 130; i++) {
      const ang = prand(i + 3) * TAU + step * (0.7 + 1.3 * prand(i + 40));
      const dist = r * (0.45 + 0.55 * prand(i + 90));
      const px = Math.cos(ang) * dist;
      const py = Math.sin(ang) * dist * 0.34;
      const isFront = py >= 0;
      if (isFront !== front) continue;
      const col = diskPalette[i % diskPalette.length];
      const size = r * (0.008 + 0.015 * prand(i + 140));
      ctx.fillStyle = withAlpha(col, 0.55 + 0.4 * prand(i + 170));
      ctx.beginPath();
      ctx.arc(px, py, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  // Lente gravitacional: arcos curvados sobre y bajo el horizonte
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = withAlpha('#c4b5fd', 0.3 + 0.2 * pulse);
  ctx.lineWidth = r * 0.02;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.56, r * 0.5, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.56, r * 0.5, 0, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  ctx.restore();

  // Mitad trasera del disco
  drawDisk(false);

  // Materia en espiral cayendo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(tilt);
  for (let k = 0; k < 7; k++) {
    const p = (step * 0.28 + k / 7) % 1;
    const ang = k * 1.9 + p * 5.2 + step * 0.4;
    const d = r * (1.02 - p * 0.42);
    const x = Math.cos(ang) * d;
    const y = Math.sin(ang) * d * 0.4;
    ctx.strokeStyle = withAlpha(k % 2 ? '#fdba74' : '#f0abfc', (1 - p) * 0.85);
    ctx.lineWidth = r * 0.018 * (1 - p * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(Math.cos(ang - 0.22) * (d - r * 0.09), Math.sin(ang - 0.22) * (d - r * 0.09) * 0.4);
    ctx.stroke();
  }
  ctx.restore();

  // Horizonte de sucesos: carátula
  const coreR = r * (0.365 + 0.012 * Math.sin(step * 2.4) + vol * 0.01);
  glowCircle(ctx, 0, 0, coreR * 1.55, '#fb923c', 0.38 + 0.18 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Anillo de fotones
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = '#fb923c';
  ctx.shadowBlur = 20 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.005, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#fb923c', 0.9);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.032, 0, TAU);
  ctx.stroke();

  // Mitad delantera del disco (pasa por delante del borde inferior)
  drawDisk(true);

  ctx.restore();
  ctx.restore();
};

/* 37. HOLOGRAMA — Proyector de mesa con cono de luz, carátula flotante y anillos orbitales. */
export const renderCoverHologram: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.4) + vol * 0.2;
  const holoColor = colors.primary || '#38bdf8';

  glowCircle(ctx, 0, r * 0.2, r * 1.2, holoColor, 0.26 + 0.08 * pulse);

  // Cono de luz del proyector
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cone = ctx.createLinearGradient(0, r * 0.85, 0, -r * 0.65);
  cone.addColorStop(0, withAlpha(holoColor, 0.55));
  cone.addColorStop(0.4, withAlpha(holoColor, 0.22));
  cone.addColorStop(1, withAlpha(holoColor, 0));
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, r * 0.84);
  ctx.lineTo(r * 0.22, r * 0.84);
  ctx.lineTo(r * 0.72, -r * 0.55);
  ctx.lineTo(-r * 0.72, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = -0.6 + (i / 6) * 1.2;
    ctx.strokeStyle = withAlpha(holoColor, 0.12 + 0.08 * Math.abs(Math.sin(step * 2 + i)));
    ctx.lineWidth = r * 0.01;
    ctx.beginPath();
    ctx.moveTo(Math.sin(a) * r * 0.16, r * 0.84);
    ctx.lineTo(Math.sin(a) * r * 0.62, -r * 0.55);
    ctx.stroke();
  }
  ctx.restore();

  // Base del proyector
  ctx.save();
  ctx.translate(0, r * 0.84);
  ctx.scale(1, 0.3);
  const baseGrad = ctx.createRadialGradient(-r * 0.16, -r * 0.16, 0, 0, 0, r * 0.55);
  baseGrad.addColorStop(0, '#475569');
  baseGrad.addColorStop(0.6, '#1e293b');
  baseGrad.addColorStop(1, '#020617');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148,163,184,0.6)';
  ctx.lineWidth = r * 0.05;
  ctx.stroke();
  ctx.fillStyle = withAlpha(holoColor, 0.8 + 0.2 * pulse);
  ctx.shadowColor = holoColor;
  ctx.shadowBlur = 30;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(224,242,254,0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.09, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Carátula holográfica flotante
  const s = r * 0.82;
  const bobY = -r * 0.12 + Math.sin(step * 1.1) * r * 0.02;
  const tilt = Math.sin(step * 0.8) * 0.045;
  const flicker = 0.9 + 0.1 * Math.sin(step * 26) * Math.sin(step * 3.7);

  // Anillos orbitales alrededor del panel
  ctx.save();
  ctx.translate(0, bobY);
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) {
    ctx.save();
    ctx.rotate((k === 0 ? 0.35 : -0.55) + step * (k === 0 ? 0.5 : -0.4));
    ctx.strokeStyle = withAlpha(holoColor, 0.55);
    ctx.lineWidth = r * 0.014;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.18, 0, 0, TAU);
    ctx.stroke();
    const oa = step * 2.4 + k * 2;
    const ox = Math.cos(oa) * r * 0.62;
    const oy = Math.sin(oa) * r * 0.18;
    glowCircle(ctx, ox, oy, r * 0.1, k ? colors.accent : '#a5f3fc', 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ox, oy, r * 0.025, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Panel flotante
  ctx.save();
  ctx.translate(0, bobY);
  ctx.rotate(tilt);
  ctx.globalAlpha = Math.min(1, Math.max(0.7, flicker));

  ctx.shadowColor = holoColor;
  ctx.shadowBlur = 22;
  ctx.fillStyle = 'rgba(3,10,25,0.86)';
  roundRectPath(ctx, -s / 2 - r * 0.035, -s / 2 - r * 0.035, s + r * 0.07, s + r * 0.07, r * 0.07);
  ctx.fill();
  ctx.shadowBlur = 0;

  drawCoverRect(ctx, img, isLoaded, -s / 2, -s / 2, s, s, colors, r * 0.05);

  // Tinte holográfico, scanlines y glitch
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, -s / 2, -s / 2, s, s, r * 0.05);
  ctx.clip();
  ctx.fillStyle = withAlpha(holoColor, 0.13);
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = withAlpha(holoColor, 0.22);
  for (let y = -s / 2 + ((step * 8) % (r * 0.06)); y < s / 2; y += r * 0.06) {
    ctx.fillRect(-s / 2, y, s, r * 0.01);
  }
  const scanY = ((step * 0.35) % 1) * s - s / 2;
  ctx.fillStyle = withAlpha('#ffffff', 0.35);
  ctx.fillRect(-s / 2, scanY, s, r * 0.02);

  const glitchSeed = Math.floor(step * 4);
  for (let g = 0; g < 2; g++) {
    if (prand(glitchSeed + g * 7) > 0.45) {
      const gy = (prand(glitchSeed + g * 11 + 3) - 0.5) * s * 0.8;
      const gh = r * (0.025 + 0.03 * prand(glitchSeed + g * 5));
      const dx = (prand(glitchSeed + g * 3 + 1) - 0.5) * r * 0.11;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-s / 2, gy - gh / 2, s, gh);
      ctx.clip();
      ctx.translate(dx, 0);
      drawCoverRect(ctx, img, isLoaded, -s / 2, -s / 2, s, s, colors, 0);
      ctx.restore();
      ctx.fillStyle = withAlpha(g === 0 ? holoColor : '#f472b6', 0.22);
      ctx.fillRect(-s / 2, gy - gh / 2, s, gh);
    }
  }
  ctx.restore();

  // Marco luminoso con esquinas
  ctx.strokeStyle = withAlpha(holoColor, 0.85);
  ctx.lineWidth = r * 0.02;
  roundRectPath(ctx, -s / 2 - r * 0.03, -s / 2 - r * 0.03, s + r * 0.06, s + r * 0.06, r * 0.07);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224,242,254,0.75)';
  ctx.lineWidth = r * 0.014;
  const cLen = r * 0.11;
  const cx0 = s / 2 + r * 0.03;
  const cy0 = s / 2 + r * 0.03;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(sx * cx0 - sx * cLen, sy * cy0);
    ctx.lineTo(sx * cx0, sy * cy0);
    ctx.lineTo(sx * cx0, sy * cy0 - sy * cLen);
    ctx.stroke();
  });
  ctx.restore();

  // Partículas ascendentes desde el proyector
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const p = (step * 0.24 + prand(i + 5)) % 1;
    const px = (prand(i + 30) - 0.5) * r * 0.55 * (1 - p * 0.4);
    const py = r * 0.82 - p * r * 1.5;
    ctx.fillStyle = withAlpha(i % 3 === 0 ? '#ffffff' : holoColor, (1 - p) * 0.8);
    ctx.beginPath();
    ctx.arc(px, py, r * (0.012 + 0.008 * prand(i + 55)), 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
};

/* 38. FORCEFIELD — Campo de fuerza esférico de hexágonos energéticos con impactos y ondas. */
export const renderCoverForcefield: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.6) + vol * 0.25;
  const shield = colors.primary || '#22d3ee';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.16, shield, 0.3 + 0.14 * pulse);
  ctx.restore();

  // Fondo oscuro
  const bg = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#0b2540');
  bg.addColorStop(0.6, '#061224');
  bg.addColorStop(1, '#01040a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Carátula central
  const coreR = r * (0.41 + 0.012 * Math.sin(step * 3.6) + vol * 0.01);
  glowCircle(ctx, 0, 0, coreR * 1.45, '#67e8f9', 0.28 + 0.14 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = 'rgba(207,250,254,0.9)';
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();

  // Malla hexagonal del escudo (clip circular)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.clip();
  const hs = r * 0.145;
  const dy = Math.sqrt(3) * hs;
  for (let col = -9; col <= 9; col++) {
    for (let row = -9; row <= 9; row++) {
      const x = col * 1.5 * hs;
      const y = dy * (row + 0.5 * (col & 1));
      const d = Math.hypot(x, y);
      if (d > r * 1.0) continue;
      const wave = Math.pow(0.5 + 0.5 * Math.sin(d / (r * 0.12) - step * 2.6), 2);
      const rim = 0.18 + 0.42 * (d / r);
      const alpha = Math.min(0.9, 0.1 + rim * 0.5 + wave * 0.55);
      const nearCore = d < coreR * 1.02;
      hexPath(ctx, x, y, hs * 0.9, 0);
      ctx.fillStyle = withAlpha(shield, nearCore ? alpha * 0.12 : alpha * 0.14);
      ctx.fill();
      ctx.strokeStyle = withAlpha((col + row) % 2 === 0 ? shield : '#ffffff', nearCore ? alpha * 0.55 : alpha);
      ctx.lineWidth = r * (nearCore ? 0.008 : 0.012);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Borde del escudo y arcos de integridad
  ctx.strokeStyle = withAlpha('#a5f3fc', 0.85);
  ctx.lineWidth = r * 0.024;
  ctx.shadowColor = shield;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.rotate(step * 0.3);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4;
    ctx.strokeStyle = withAlpha('#ffffff', 0.7);
    ctx.lineWidth = r * 0.022;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.99, a, a + 0.55);
    ctx.stroke();
  }
  ctx.restore();

  // Impactos con ondas expansivas
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.42 + k / 3) % 1;
    const a = k * 2.15 + 0.6 + Math.sin(step * 0.5 + k) * 0.15;
    const ix = Math.cos(a) * r * 0.66;
    const iy = Math.sin(a) * r * 0.58;
    const rad = p * r * 0.3;
    ctx.strokeStyle = withAlpha('#ffffff', (1 - p) * 0.85);
    ctx.lineWidth = r * 0.02 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(ix, iy, rad, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(shield, (1 - p) * 0.7);
    ctx.lineWidth = r * 0.012 * (1 - p) + 0.5;
    ctx.beginPath();
    ctx.arc(ix, iy, rad * 0.55, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = withAlpha('#ffffff', Math.max(0, 1 - p * 2.2));
    ctx.beginPath();
    ctx.arc(ix, iy, r * 0.035, 0, TAU);
    ctx.fill();
  }

  // Fragmentos hexagonales en órbita exterior
  ctx.save();
  ctx.rotate(step * 0.4);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const x = Math.cos(a) * r * 1.03;
    const y = Math.sin(a) * r * 1.03;
    hexPath(ctx, x, y, r * 0.045, a + step * 0.8);
    ctx.fillStyle = 'rgba(8,47,73,0.9)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(shield, 0.85);
    ctx.lineWidth = r * 0.012;
    ctx.stroke();
  }
  ctx.restore();

  // Línea de barrido del escudo
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.clip();
  const sweepY = ((step * 0.32) % 1) * 2 * r - r;
  const sweep = ctx.createLinearGradient(0, sweepY - r * 0.1, 0, sweepY);
  sweep.addColorStop(0, withAlpha('#a5f3fc', 0));
  sweep.addColorStop(1, withAlpha('#a5f3fc', 0.32));
  ctx.fillStyle = sweep;
  ctx.fillRect(-r, sweepY - r * 0.1, r * 2, r * 0.1);
  ctx.restore();

  ctx.restore();
};

/* 39. ÁTOMO — Núcleo de carátula con órbitas elípticas tridimensionales y electrones veloces. */
export const renderCoverAtom: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.8) + vol * 0.3;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, colors.primary, 0.26 + 0.12 * pulse);
  ctx.restore();

  // Anillo externo punteado
  ctx.save();
  ctx.rotate(step * 0.25);
  ctx.strokeStyle = withAlpha(colors.secondary, 0.4);
  ctx.lineWidth = r * 0.014;
  ctx.setLineDash([r * 0.04, r * 0.055]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  const orbits = [
    { base: 0, rx: r * 0.94, ry: r * 0.34, dir: 1, color: colors.primary },
    { base: Math.PI / 3, rx: r * 0.92, ry: r * 0.3, dir: -1, color: colors.secondary },
    { base: (Math.PI * 2) / 3, rx: r * 0.95, ry: r * 0.36, dir: 1, color: colors.accent || '#f472b6' }
  ];

  // Órbitas detrás
  orbits.forEach((o, i) => {
    const rot = o.base + step * 0.22 * o.dir;
    ctx.save();
    ctx.rotate(rot);
    ctx.strokeStyle = withAlpha(o.color, 0.45);
    ctx.lineWidth = r * 0.022;
    ctx.shadowColor = o.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = r * 0.007;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    void i;
  });

  // Núcleo: carátula
  const coreR = r * (0.34 + 0.012 * Math.sin(step * 3.8) + vol * 0.01);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, colors.primary, 0.3 + 0.15 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.024;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Protones y neutrones abrazando el núcleo
  for (let i = 0; i < 6; i++) {
    const a = step * 0.3 + (i * TAU) / 6;
    const px = Math.cos(a) * (coreR + r * 0.055);
    const py = Math.sin(a) * (coreR + r * 0.055);
    const col = i % 2 ? (colors.accent || '#f472b6') : i % 3 ? colors.primary : colors.secondary;
    glowCircle(ctx, px, py, r * 0.1, col, 0.75);
    const g = ctx.createRadialGradient(px - r * 0.015, py - r * 0.018, r * 0.006, px, py, r * 0.05);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, col);
    g.addColorStop(1, 'rgba(2,6,23,0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.05, 0, TAU);
    ctx.fill();
  }

  // Electrones con estela
  orbits.forEach((o, i) => {
    const rot = o.base + step * 0.22 * o.dir;
    ctx.save();
    ctx.rotate(rot);
    ctx.globalCompositeOperation = 'lighter';
    const ang = step * 2.3 * o.dir + i * 2.1;
    for (let t = 10; t >= 1; t--) {
      const ta = ang - t * 0.085 * o.dir;
      const ex = Math.cos(ta) * o.rx;
      const ey = Math.sin(ta) * o.ry;
      ctx.fillStyle = withAlpha(o.color, (1 - t / 11) * 0.55);
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.038 * (1 - t / 14), 0, TAU);
      ctx.fill();
    }
    const ex = Math.cos(ang) * o.rx;
    const ey = Math.sin(ang) * o.ry;
    glowCircle(ctx, ex, ey, r * 0.15, o.color, 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.045, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = withAlpha(o.color, 0.9);
    ctx.lineWidth = r * 0.014;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.07, 0, TAU);
    ctx.stroke();
    ctx.restore();
  });

  // Destellos cuánticos
  for (let i = 0; i < 8; i++) {
    const a = prand(i + 11) * TAU + step * 0.2;
    const d = r * (0.55 + 0.4 * prand(i + 33));
    const tw = 0.3 + 0.6 * Math.abs(Math.sin(step * 3 + i * 1.7));
    ctx.fillStyle = withAlpha('#ffffff', tw * 0.8);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.012, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

/* 40. CRISTAL — Doce prismas radiales giran alrededor de la carátula proyectando luz prismática. */
export const renderCoverCrystal: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.2) + vol * 0.25;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.18, colors.primary, 0.28 + 0.12 * pulse);
  glowCircle(ctx, 0, 0, r * 0.9, colors.secondary, 0.22);
  // Rayos prismáticos de fondo
  ctx.save();
  ctx.rotate(step * 0.12);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const ray = ctx.createLinearGradient(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
    ray.addColorStop(0, withAlpha(i % 2 ? colors.primary : colors.secondary, 0.35));
    ray.addColorStop(1, withAlpha(i % 2 ? colors.primary : colors.secondary, 0));
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.05) * r * 0.4, Math.sin(a - 0.05) * r * 0.4);
    ctx.lineTo(Math.cos(a) * r * 1.1 - Math.sin(a) * r * 0.07, Math.sin(a) * r * 1.1 + Math.cos(a) * r * 0.07);
    ctx.lineTo(Math.cos(a) * r * 1.1 + Math.sin(a) * r * 0.07, Math.sin(a) * r * 1.1 - Math.cos(a) * r * 0.07);
    ctx.lineTo(Math.cos(a + 0.05) * r * 0.4, Math.sin(a + 0.05) * r * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Carátula central
  const coreR = r * (0.39 + 0.012 * Math.sin(step * 3.2) + vol * 0.01);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Aro facetado multicolor
  ctx.save();
  ctx.rotate(-step * 0.45);
  const facets = ['#e0f2fe', '#a5f3fc', colors.primary, '#c4b5fd', colors.secondary, '#fbcfe8', '#fde68a', colors.accent || '#f472b6'];
  for (let i = 0; i < 24; i++) {
    const a0 = (i * TAU) / 24;
    const a1 = a0 + TAU / 24 - 0.02;
    ctx.fillStyle = withAlpha(facets[i % facets.length], 0.75);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * (coreR + r * 0.02), Math.sin(a0) * (coreR + r * 0.02));
    ctx.lineTo(Math.cos(a0) * (coreR + r * 0.075), Math.sin(a0) * (coreR + r * 0.075));
    ctx.lineTo(Math.cos(a1) * (coreR + r * 0.075), Math.sin(a1) * (coreR + r * 0.075));
    ctx.lineTo(Math.cos(a1) * (coreR + r * 0.02), Math.sin(a1) * (coreR + r * 0.02));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Prismas radiales giratorios
  const shardColors = ['#e0f2fe', '#a5f3fc', '#c4b5fd', '#fbcfe8', '#fef3c7'];
  ctx.save();
  ctx.rotate(step * 0.24);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const breathe = 1 + 0.045 * Math.sin(step * 2.4 + i * 1.3) + vol * 0.04;
    ctx.save();
    ctx.rotate(a);
    ctx.scale(breathe, 1);
    const g = ctx.createLinearGradient(r * 0.43, 0, r * 1.0, 0);
    g.addColorStop(0, withAlpha(shardColors[i % shardColors.length], 0.25));
    g.addColorStop(0.45, withAlpha(shardColors[(i + 2) % shardColors.length], 0.85));
    g.addColorStop(1, 'rgba(255,255,255,0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(r * 0.43, 0);
    ctx.lineTo(r * 0.6, -r * 0.115);
    ctx.lineTo(r * 0.985, 0);
    ctx.lineTo(r * 0.6, r * 0.115);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = r * 0.011;
    ctx.stroke();
    // Faceta interior
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = r * 0.007;
    ctx.beginPath();
    ctx.moveTo(r * 0.43, 0);
    ctx.lineTo(r * 0.985, 0);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(colors.primary, 0.45);
    ctx.beginPath();
    ctx.moveTo(r * 0.6, -r * 0.115);
    ctx.lineTo(r * 0.985, 0);
    ctx.lineTo(r * 0.6, r * 0.115);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Destellos cristalinos
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 8; i++) {
    const a = step * 0.3 + (i * TAU) / 8;
    const d = r * (0.78 + 0.12 * Math.sin(step * 2 + i * 2));
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(step * 2.4 + i * 1.9));
    const sx = Math.cos(a) * d;
    const sy = Math.sin(a) * d;
    glowCircle(ctx, sx, sy, r * 0.09, '#ffffff', 0.5 * tw);
    ctx.fillStyle = `rgba(255,255,255,${0.85 * tw})`;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.045, sy);
    ctx.lineTo(sx, sy - r * 0.012);
    ctx.lineTo(sx + r * 0.045, sy);
    ctx.lineTo(sx, sy + r * 0.012);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 0.045);
    ctx.lineTo(sx + r * 0.012, sy);
    ctx.lineTo(sx, sy + r * 0.045);
    ctx.lineTo(sx - r * 0.012, sy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Borde luminoso de la carátula
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = r * 0.02;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();

  ctx.restore();
};
