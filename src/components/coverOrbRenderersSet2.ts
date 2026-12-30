// Set 2 (41-48): estilos cósmicos, astronómicos y naturales con la carátula como centro.
import {
  CoverOrbRenderer,
  TAU,
  prand,
  withAlpha,
  drawCoverRect,
  drawCoverCircle,
  paintCoverFitted,
  glowCircle,
  drawStar
} from './coverOrbShared';

// ============================================================================
// 41. SATURNO CON ANILLOS (la carátula es el planeta y los anillos lo abrazan)
// ============================================================================
export const renderCoverSaturnRings: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.15, '#fbbf24', 0.24);

  const planetR = r * 0.6;
  const tilt = -0.34 + Math.sin(step * 0.5) * 0.04;

  const drawRingArc = (start: number, end: number) => {
    const rings = [
      { rad: 0.82, w: 0.07, col: 'rgba(253, 230, 138, 0.85)' },
      { rad: 0.9, w: 0.035, col: 'rgba(251, 191, 36, 0.65)' },
      { rad: 0.97, w: 0.05, col: 'rgba(255, 255, 255, 0.42)' },
      { rad: 1.04, w: 0.022, col: withAlpha(colors.primary, 0.8) }
    ];
    rings.forEach((ring, idx) => {
      ctx.strokeStyle = ring.col;
      ctx.lineWidth = r * ring.w;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * ring.rad, r * ring.rad * 0.3, tilt, start, end);
      ctx.stroke();
      // Líneas finas dentro del anillo
      if (idx === 0) {
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (ring.rad + 0.02), r * (ring.rad + 0.02) * 0.3, tilt, start, end);
        ctx.stroke();
      }
    });
  };

  // Mitad trasera de los anillos
  ctx.save();
  ctx.globalAlpha = 0.75 + vol * 0.25;
  drawRingArc(Math.PI, TAU);
  ctx.restore();

  // Planeta-carátula
  const hl = ctx.createRadialGradient(-planetR * 0.35, -planetR * 0.35, planetR * 0.1, 0, 0, planetR);
  hl.addColorStop(0, withAlpha(colors.primary, 0.9));
  hl.addColorStop(0.5, withAlpha(colors.secondary, 0.6));
  hl.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.arc(0, 0, planetR, 0, TAU);
  ctx.fill();

  drawCoverCircle(ctx, img, isLoaded, 0, 0, planetR, colors);
  // Sombra esférica (terminador)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, planetR, 0, TAU);
  ctx.clip();
  const shade = ctx.createRadialGradient(-planetR * 0.4, -planetR * 0.45, planetR * 0.2, 0, 0, planetR * 1.15);
  shade.addColorStop(0, 'rgba(255,255,255,0.16)');
  shade.addColorStop(0.5, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(2, 6, 23, 0.78)');
  ctx.fillStyle = shade;
  ctx.fillRect(-planetR, -planetR, planetR * 2, planetR * 2);
  ctx.restore();

  // Borde atmosférico
  ctx.strokeStyle = withAlpha('#fde68a', 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, planetR, 0, TAU);
  ctx.stroke();

  // Mitad delantera de los anillos (pasa por delante del planeta)
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawRingArc(0, Math.PI);
  ctx.restore();

  // Lunas orbitando
  for (let i = 0; i < 3; i++) {
    const a = step * (0.7 + i * 0.22) + i * 2.3;
    const mx = Math.cos(a) * r * (1.08 + i * 0.02);
    const my = Math.sin(a) * r * 0.31;
    const rot = tilt;
    const px = mx * Math.cos(rot) - my * Math.sin(rot);
    const py = mx * Math.sin(rot) + my * Math.cos(rot);
    glowCircle(ctx, px, py, r * 0.09, i === 0 ? '#fef3c7' : colors.accent, 0.6);
    ctx.fillStyle = i === 0 ? '#fef9c3' : '#e2e8f0';
    ctx.beginPath();
    ctx.arc(px, py, r * (0.032 - i * 0.006), 0, TAU);
    ctx.fill();
  }

  // Polvo estelar
  for (let i = 0; i < 16; i++) {
    const a = prand(i + 7) * TAU;
    const rad = r * (0.72 + prand(i + 19) * 0.32);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(step * 2 + i * 1.3));
    ctx.fillStyle = `rgba(255,255,255,${tw * 0.75})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad * 0.75, r * (0.008 + prand(i + 3) * 0.012), 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

// ============================================================================
// 42. FASES LUNARES (la carátula es la luna y atraviesa su ciclo con órbitas)
// ============================================================================
export const renderCoverMoonPhases: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.16, '#c4b5fd', 0.3);

  // Fondo nocturno
  const bg = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  bg.addColorStop(0, 'rgba(30, 27, 75, 0.9)');
  bg.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  // Estrellas titilantes
  for (let i = 0; i < 34; i++) {
    const a = prand(i + 2) * TAU;
    const rad = r * (0.6 + prand(i + 23) * 0.36);
    const alpha = 0.25 + 0.75 * Math.abs(Math.sin(step * (1.4 + prand(i + 5) * 2) + i));
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    const ss = r * (0.007 + prand(i + 11) * 0.014);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, ss, 0, TAU);
    ctx.fill();
  }

  // Órbita punteada
  ctx.save();
  ctx.rotate(-step * 0.12);
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 8 mini lunas con la carátula en fases
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - step * 0.28 + Math.PI / 2;
    const ox = Math.cos(a) * r * 0.86;
    const oy = Math.sin(a) * r * 0.86;
    const mr = r * 0.105;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ox, oy, mr, 0, TAU);
    ctx.clip();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox - mr, oy - mr, mr * 2, mr * 2);
    paintCoverFitted(ctx, img, isLoaded, ox - mr, oy - mr, mr * 2, mr * 2, colors);
    const phase = Math.cos(step * 0.8 + i * 0.9);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.beginPath();
    ctx.arc(ox + phase * mr * 1.55, oy, mr * 1.02, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ox, oy, mr, 0, TAU);
    ctx.stroke();
  }

  // Luna principal (carátula)
  const moonR = r * 0.52;
  glowCircle(ctx, 0, 0, moonR * 1.7, '#e9d5ff', 0.35);

  // Halo exterior
  ctx.strokeStyle = 'rgba(233, 213, 255, 0.35)';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, moonR * 1.09, 0, TAU);
  ctx.stroke();

  drawCoverCircle(ctx, img, isLoaded, 0, 0, moonR, colors);

  // Sombra de fase que recorre la luna
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, moonR, 0, TAU);
  ctx.clip();
  const phaseCos = Math.cos(step * 0.75);
  const shadowX = phaseCos * moonR * 1.85;
  const shadow = ctx.createRadialGradient(shadowX, 0, moonR * 0.25, shadowX, 0, moonR * 1.15);
  shadow.addColorStop(0, 'rgba(2, 6, 23, 0.97)');
  shadow.addColorStop(0.82, 'rgba(2, 6, 23, 0.94)');
  shadow.addColorStop(1, 'rgba(2, 6, 23, 0.35)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(shadowX, 0, moonR * 1.15, 0, TAU);
  ctx.fill();

  // Craters sutiles
  const craters = [
    [-0.42, -0.3, 0.1],
    [0.35, -0.45, 0.07],
    [0.48, 0.28, 0.12],
    [-0.28, 0.45, 0.08]
  ];
  craters.forEach(([cxr, cyr, cr]) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.arc(cxr * moonR, cyr * moonR, cr * moonR, 0, TAU);
    ctx.fill();
  });
  ctx.restore();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, moonR, 0, TAU);
  ctx.stroke();

  drawStar(ctx, -r * 0.7, -r * 0.64, r * 0.055, '#fef3c7', 4, 0.3, step * 0.4);
  drawStar(ctx, r * 0.66, r * 0.68, r * 0.04, '#ffffff', 4, 0.3, -step * 0.5);

  ctx.restore();
};

// ============================================================================
// 43. VELO DE AURORA BOREAL (cortinas de luz danzando alrededor de la carátula)
// ============================================================================
export const renderCoverAuroraVeil: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  // Cielo polar
  const sky = ctx.createLinearGradient(0, -r, 0, r);
  sky.addColorStop(0, '#020617');
  sky.addColorStop(0.55, '#0f172a');
  sky.addColorStop(1, '#042f2e');
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.02, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98, 0, TAU);
  ctx.clip();

  // Estrellas del cielo
  for (let i = 0; i < 40; i++) {
    const x = (prand(i + 1) - 0.5) * r * 1.9;
    const y = (prand(i + 51) - 0.5) * r * 1.3 - r * 0.25;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(step * 1.8 + i * 1.7));
    ctx.fillStyle = `rgba(255,255,255,${tw * 0.8})`;
    ctx.fillRect(x, y, r * 0.012, r * 0.012);
  }

  // Cortinas de aurora
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ribbons = [
    { x: -0.72, amp: 0.22, freq: 2.4, col: '#34d399', phase: 0 },
    { x: -0.38, amp: 0.28, freq: 2.0, col: '#22d3ee', phase: 1.3 },
    { x: 0.02, amp: 0.24, freq: 2.8, col: '#a78bfa', phase: 2.6 },
    { x: 0.42, amp: 0.3, freq: 2.2, col: '#34d399', phase: 3.7 },
    { x: 0.78, amp: 0.2, freq: 2.6, col: '#60a5fa', phase: 4.9 }
  ];
  ribbons.forEach((rb, idx) => {
    const grad = ctx.createLinearGradient(0, -r * 1.05, 0, r * 0.6);
    grad.addColorStop(0, withAlpha(rb.col, 0));
    grad.addColorStop(0.22, withAlpha(rb.col, 0.72));
    grad.addColorStop(0.75, withAlpha(rb.col, 0.16));
    grad.addColorStop(1, withAlpha(rb.col, 0));
    ctx.strokeStyle = grad;
    ctx.lineWidth = r * (0.13 + 0.035 * Math.sin(step * 1.6 + idx));
    ctx.lineCap = 'round';
    ctx.shadowColor = rb.col;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let s = 0; s <= 26; s++) {
      const t = s / 26;
      const y = -r * 1.0 + t * r * 1.65;
      const x = r * rb.x + Math.sin(t * rb.freq * Math.PI + step * 1.15 + rb.phase) * r * rb.amp * (0.3 + t * 0.9);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Núcleo brillante
    ctx.strokeStyle = withAlpha('#ffffff', 0.35);
    ctx.lineWidth = r * 0.018;
    ctx.shadowBlur = 10;
    ctx.stroke();
  });
  ctx.restore();

  // Montañas/colina inferior
  ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.beginPath();
  ctx.moveTo(-r, r);
  ctx.lineTo(-r, r * 0.72);
  ctx.quadraticCurveTo(-r * 0.5, r * 0.5, -r * 0.1, r * 0.76);
  ctx.quadraticCurveTo(r * 0.4, r * 0.58, r, r * 0.8);
  ctx.lineTo(r, r);
  ctx.closePath();
  ctx.fill();

  // Carátula central
  const coverR = r * 0.55;
  glowCircle(ctx, 0, r * 0.04, coverR * 1.75, '#5eead4', 0.4);
  drawCoverCircle(ctx, img, isLoaded, 0, r * 0.04, coverR, colors);

  ctx.strokeStyle = withAlpha('#99f6e4', 0.9);
  ctx.lineWidth = r * 0.028;
  ctx.beginPath();
  ctx.arc(0, r * 0.04, coverR, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, r * 0.04, coverR + r * 0.045, 0, TAU);
  ctx.stroke();

  // Línea de horizonte luminosa que respira con el volumen
  ctx.strokeStyle = withAlpha('#5eead4', 0.55 + vol * 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -r * 0.85; x <= r * 0.85; x += 10) {
    const y = r * 0.82 + Math.sin(x * 0.06 + step * 2.2) * r * 0.018;
    if (x === -r * 0.85) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.restore();

  // Aro exterior
  ctx.strokeStyle = withAlpha(colors.primary, 0.65);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.015, 0, TAU);
  ctx.stroke();

  ctx.restore();
};

// ============================================================================
// 44. GALAXIA ESPIRAL (la carátula es el núcleo y los brazos estelares giran)
// ============================================================================
export const renderCoverGalaxySpiral: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.16, colors.primary, 0.32);

  // Disco galáctico
  const disc = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  disc.addColorStop(0, 'rgba(76, 29, 149, 0.85)');
  disc.addColorStop(0.45, 'rgba(30, 27, 75, 0.8)');
  disc.addColorStop(1, 'rgba(2, 6, 23, 0.94)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  // Brazos espirales de partículas
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const arms = 3;
  const starColors = ['#fef3c7', '#fde68a', '#c4b5fd', '#67e8f9', '#f9a8d4'];
  for (let arm = 0; arm < arms; arm++) {
    for (let i = 0; i < 46; i++) {
      const t = i / 45;
      const a = arm * (TAU / arms) + t * 2.05 + step * 0.38;
      const rad = r * (0.44 + t * 0.56) + Math.sin(i * 2.4 + step * 2) * r * 0.022;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad * 0.86;
      // Rotación suave del disco
      const rx = x * Math.cos(step * 0.1) - y * Math.sin(step * 0.1);
      const ry = x * Math.sin(step * 0.1) + y * Math.cos(step * 0.1);
      const size = r * (0.02 + 0.035 * (1 - t)) * (0.65 + 0.35 * Math.abs(Math.sin(step * 2.5 + i)));
      // Resplandor de nebulosa
      const nebCol = starColors[(i + arm) % starColors.length];
      const neb = ctx.createRadialGradient(rx, ry, 0, rx, ry, size * 3.6);
      neb.addColorStop(0, withAlpha(nebCol, 0.2));
      neb.addColorStop(0.45, withAlpha(nebCol, 0.07));
      neb.addColorStop(1, withAlpha(nebCol, 0));
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.arc(rx, ry, size * 3.6, 0, TAU);
      ctx.fill();
      // Estrella
      ctx.fillStyle = `rgba(255,255,255,${0.45 + 0.4 * Math.abs(Math.sin(step * 3 + i * 1.1))})`;
      ctx.beginPath();
      ctx.arc(rx, ry, size * 0.58, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();

  // Polvo interestelar
  for (let i = 0; i < 40; i++) {
    const a = prand(i + 31) * TAU + step * 0.05;
    const rad = r * (0.5 + prand(i + 5) * 0.48);
    ctx.fillStyle = `rgba(226, 232, 240, ${0.2 + 0.55 * prand(i + 77)})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad * 0.9, r * (0.006 + prand(i + 12) * 0.01), 0, TAU);
    ctx.fill();
  }

  // Halo del núcleo y carátula
  const coreR = r * 0.45;
  glowCircle(ctx, 0, 0, coreR * 1.9, colors.primary, 0.55);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();

  // Anillo de acreción exterior
  ctx.save();
  ctx.rotate(step * 0.25);
  ctx.strokeStyle = withAlpha(colors.accent, 0.6);
  ctx.lineWidth = 1.8;
  ctx.setLineDash([3, 9]);
  ctx.beginPath();
  ctx.ellipse(0, 0, coreR * 1.38, coreR * 0.42, -0.35, 0, TAU);
  ctx.stroke();
  ctx.restore();

  drawStar(ctx, -r * 0.66, -r * 0.68, r * 0.065, '#ffffff', 4, 0.28, step * 0.3);
  drawStar(ctx, r * 0.7, -r * 0.5, r * 0.045, '#fde68a', 4, 0.28, -step * 0.4);
  drawStar(ctx, r * 0.55, r * 0.74, r * 0.05, '#c4b5fd', 4, 0.28, step * 0.35);

  ctx.restore();
};

// ============================================================================
// 45. FLOR GEOMÉTRICA (pétalos que se abren y cierran al ritmo, carátula al centro)
// ============================================================================
export const renderCoverFlowerBloom: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.14, colors.primary, 0.3);

  // Fondo botánico oscuro
  const bg = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  bg.addColorStop(0, 'rgba(6, 78, 59, 0.75)');
  bg.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  const bloom = 1 + Math.sin(step * 1.7) * 0.045 + (vol - 0.5) * 0.04;
  const petalCount = 12;

  // Pétalos traseros
  ctx.save();
  ctx.rotate(step * 0.1);
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * TAU;
    ctx.save();
    ctx.rotate(a);
    ctx.scale(bloom, bloom);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.46);
    ctx.bezierCurveTo(-r * 0.3, -r * 0.74, -r * 0.3, -r * 1.0, 0, -r * 1.06);
    ctx.bezierCurveTo(r * 0.3, -r * 1.0, r * 0.3, -r * 0.74, 0, -r * 0.46);
    ctx.closePath();
    const pg = ctx.createLinearGradient(0, -r * 0.46, 0, -r * 1.06);
    pg.addColorStop(0, withAlpha(colors.primary, 0.95));
    pg.addColorStop(0.55, withAlpha(colors.secondary, 0.88));
    pg.addColorStop(1, withAlpha('#fbcfe8', 0.82));
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Nervadura central
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.quadraticCurveTo(r * 0.035, -r * 0.8, 0, -r * 0.98);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Pétalos interiores más pequeños y luminosos
  ctx.save();
  ctx.rotate(-step * 0.16 + 0.2);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * TAU);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.bezierCurveTo(-r * 0.2, -r * 0.62, -r * 0.18, -r * 0.82, 0, -r * 0.86);
    ctx.bezierCurveTo(r * 0.18, -r * 0.82, r * 0.2, -r * 0.62, 0, -r * 0.45);
    ctx.closePath();
    ctx.fillStyle = withAlpha('#fdf2f8', 0.24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Polen orbitando
  for (let i = 0; i < 18; i++) {
    const a = step * (0.5 + prand(i + 5) * 0.7) + prand(i + 2) * TAU;
    const rad = r * (0.72 + prand(i + 8) * 0.28);
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(step * 2.6 + i * 1.4));
    glowCircle(ctx, px, py, r * 0.05, '#fde68a', 0.5 * tw);
    ctx.fillStyle = `rgba(254, 240, 138, ${tw})`;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.014, 0, TAU);
    ctx.fill();
  }

  // Centro con la carátula
  const coverR = r * 0.5;
  glowCircle(ctx, 0, 0, coverR * 1.6, '#fbcfe8', 0.35);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.02, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.06, 0, TAU);
  ctx.stroke();

  // Sépalos frontales
  ctx.save();
  ctx.rotate(-step * 0.08);
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i / 6) * TAU + 0.4);
    ctx.beginPath();
    ctx.ellipse(0, -coverR * 0.93, r * 0.075, r * 0.16, 0, 0, TAU);
    ctx.fillStyle = withAlpha(colors.secondary, 0.78);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  ctx.restore();
};

// ============================================================================
// 46. MARIPOSA DE CRISTAL (alas con la carátula que aletean; medallón central)
// ============================================================================
export const renderCoverButterflyWings: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.14, colors.secondary, 0.3);

  const flap = 0.5 + 0.5 * Math.abs(Math.cos(step * 2.0));
  const sway = Math.sin(step * 0.9) * 0.08;

  const drawWingSet = (side: number) => {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(sway);
    ctx.scale(flap, 1);

    // Ala superior
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, -r * 0.12);
    ctx.bezierCurveTo(-r * 0.42, -r * 0.86, -r * 1.04, -r * 0.9, -r * 1.0, -r * 0.3);
    ctx.bezierCurveTo(-r * 0.96, r * 0.02, -r * 0.45, r * 0.08, -r * 0.06, 0);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    paintCoverFitted(ctx, img, isLoaded, -r * 1.08, -r * 0.96, r * 1.08, r * 1.08, colors);
    const wg = ctx.createLinearGradient(0, -r * 0.9, -r, 0);
    wg.addColorStop(0, withAlpha(colors.primary, 0.55));
    wg.addColorStop(0.55, 'rgba(0,0,0,0)');
    wg.addColorStop(1, 'rgba(2, 6, 23, 0.55)');
    ctx.fillStyle = wg;
    ctx.fillRect(-r * 1.1, -r, r * 1.1, r * 1.1);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Nervaduras
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.08);
    ctx.quadraticCurveTo(-r * 0.5, -r * 0.5, -r * 0.86, -r * 0.55);
    ctx.moveTo(-r * 0.12, -r * 0.04);
    ctx.quadraticCurveTo(-r * 0.55, -r * 0.25, -r * 0.88, -r * 0.28);
    ctx.stroke();
    ctx.restore();

    // Ala inferior
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, r * 0.02);
    ctx.bezierCurveTo(-r * 0.52, r * 0.06, -r * 0.86, r * 0.38, -r * 0.66, r * 0.76);
    ctx.bezierCurveTo(-r * 0.42, r * 1.0, -r * 0.14, r * 0.56, -r * 0.06, r * 0.18);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    paintCoverFitted(ctx, img, isLoaded, -r * 0.9, r * 0.0, r * 0.9, r * 0.98, colors);
    const wg2 = ctx.createLinearGradient(0, r * 0.1, -r * 0.6, r * 0.9);
    wg2.addColorStop(0, 'rgba(0,0,0,0)');
    wg2.addColorStop(1, withAlpha('#f0abfc', 0.5));
    ctx.fillStyle = wg2;
    ctx.fillRect(-r, 0, r, r);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  drawWingSet(-1);
  drawWingSet(1);

  // Cuerpo con medallón de carátula
  glowCircle(ctx, 0, 0, r * 0.62, colors.primary, 0.38);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.05, r * 0.11, r * 0.58, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = withAlpha(colors.accent, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();

  const medR = r * 0.31;
  drawCoverCircle(ctx, img, isLoaded, 0, 0, medR, colors);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = r * 0.034;
  ctx.beginPath();
  ctx.arc(0, 0, medR, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, medR + r * 0.04, 0, TAU);
  ctx.stroke();

  // Cabeza y antenas
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, -r * 0.56, r * 0.075, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  [-1, 1].forEach(side => {
    ctx.beginPath();
    ctx.moveTo(side * r * 0.03, -r * 0.62);
    ctx.quadraticCurveTo(side * r * 0.2, -r * 0.94, side * r * 0.36, -r * 0.9);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(side * r * 0.36, -r * 0.9, r * 0.034, 0, TAU);
    ctx.fill();
  });

  // Polvo de alas
  for (let i = 0; i < 12; i++) {
    const a = step * 0.6 + (i / 12) * TAU;
    const rad = r * (0.82 + 0.1 * Math.sin(step * 2 + i));
    const tw = 0.3 + 0.7 * Math.abs(Math.sin(step * 3 + i * 1.8));
    ctx.fillStyle = withAlpha(i % 2 ? '#fbcfe8' : '#a5f3fc', tw);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, r * 0.018, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

// ============================================================================
// 47. CALEIDOSCOPIO (12 cuñas simétricas con fragmentos de la carátula)
// ============================================================================
export const renderCoverKaleidoscope: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.14, colors.accent, 0.35);

  // Fondo oscuro
  ctx.fillStyle = '#050510';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  const segments = 12;
  const innerR = r * 0.93;

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, TAU);
  ctx.clip();

  for (let i = 0; i < segments; i++) {
    ctx.save();
    ctx.rotate((i / segments) * TAU + step * 0.16);
    if (i % 2 === 1) ctx.scale(1, -1);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, innerR, -Math.PI / segments, Math.PI / segments);
    ctx.closePath();
    ctx.clip();

    const zoom = 1.35 + 0.08 * Math.sin(step * 1.4);
    ctx.rotate(step * 0.35 + i * 0.7);
    paintCoverFitted(
      ctx,
      img,
      isLoaded,
      -r * zoom,
      -r * zoom,
      r * zoom * 2,
      r * zoom * 2,
      colors
    );

    // Tinte cromático alterno
    ctx.fillStyle = withAlpha(i % 2 === 0 ? colors.primary : colors.secondary, 0.2 + 0.12 * Math.sin(step * 2 + i));
    ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
    ctx.restore();
  }

  // Brillo de espejo diagonal
  const sheen = ctx.createLinearGradient(-innerR, -innerR, innerR, innerR);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(0.65, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.12)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Separadores radiales dorados
  ctx.save();
  ctx.rotate(step * 0.16);
  for (let i = 0; i < segments; i++) {
    if (i % 2 === 1) continue;
    const a = (i / segments) * TAU;
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.17, Math.sin(a) * r * 0.17);
    ctx.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    ctx.stroke();
  }
  ctx.restore();

  // Aro exterior con cuentas
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = r * 0.045;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.975, 0, TAU);
  ctx.stroke();

  ctx.save();
  ctx.rotate(-step * 0.5);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const bx = Math.cos(a) * r * 0.975;
    const by = Math.sin(a) * r * 0.975;
    ctx.fillStyle = i % 2 === 0 ? '#fef3c7' : withAlpha(colors.primary, 0.95);
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.042, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(bx - r * 0.012, by - r * 0.012, r * 0.014, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Gema central con miniatura circular
  const gemR = r * 0.18;
  glowCircle(ctx, 0, 0, gemR * 2.2, '#fde68a', 0.5);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, gemR, colors, '#fbbf24', r * 0.035);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, gemR + r * 0.035, 0, TAU);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + step * 0.8;
    drawStar(ctx, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.05, '#ffffff', 4, 0.28, a);
  }

  ctx.restore();
};

// ============================================================================
// 48. LOTO MANDALA (pétalos concéntricos que respiran alrededor de la carátula)
// ============================================================================
export const renderCoverLotusMandala: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.15, colors.secondary, 0.35);

  // Fondo diamantino
  const bg = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
  bg.addColorStop(0, withAlpha(colors.primary, 0.5));
  bg.addColorStop(0.55, '#1e1b4b');
  bg.addColorStop(1, '#05030f');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  const breath = 1 + Math.sin(step * 1.6) * 0.035 + (vol - 0.5) * 0.035;

  const drawPetalRing = (count: number, inner: number, outer: number, width: number, rot: number, fill: string, stroke: string, lineWidth: number) => {
    ctx.save();
    ctx.rotate(rot);
    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate((i / count) * TAU);
      ctx.beginPath();
      ctx.moveTo(0, -r * inner);
      ctx.bezierCurveTo(-r * width, -r * (inner + (outer - inner) * 0.35), -r * width, -r * (outer - (outer - inner) * 0.2), 0, -r * outer);
      ctx.bezierCurveTo(r * width, -r * (outer - (outer - inner) * 0.2), r * width, -r * (inner + (outer - inner) * 0.35), 0, -r * inner);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
      // Punto decorativo en la punta
      ctx.fillStyle = stroke || fill;
      ctx.beginPath();
      ctx.arc(0, -r * (outer - (outer - inner) * 0.16), r * 0.014, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  ctx.save();
  ctx.scale(breath, breath);

  // Anillo exterior de 24 pétalos lineales
  drawPetalRing(24, 0.8, 1.02, 0.11, -step * 0.1, 'rgba(251, 191, 36, 0.05)', 'rgba(253, 230, 138, 0.6)', 1.3);

  // Segundo anillo de 16 pétalos rellenos
  drawPetalRing(16, 0.66, 0.95, 0.16, step * 0.18, withAlpha(colors.primary, 0.38), 'rgba(255,255,255,0.5)', 1.2);

  // Tercer anillo de 12 pétalos
  drawPetalRing(12, 0.52, 0.83, 0.17, -step * 0.28, withAlpha(colors.secondary, 0.42), withAlpha('#fde68a', 0.75), 1.4);

  // Cuarto anillo de 8 pétalos claros
  drawPetalRing(8, 0.46, 0.72, 0.16, step * 0.4, withAlpha('#ffffff', 0.14), 'rgba(255,255,255,0.72)', 1.4);

  ctx.restore();

  // Arcos decorativos entre pétalos
  ctx.save();
  ctx.rotate(-step * 0.2);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.42)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, r * 0.085, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Centro con carátula
  const coverR = r * 0.44;
  glowCircle(ctx, 0, 0, coverR * 1.8, colors.primary, 0.45);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);

  // Aros sagrados
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.012, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(colors.primary, 0.9);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.058, 0, TAU);
  ctx.stroke();

  // Destellos en las puntas
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + step * 0.3;
    const tw = 0.5 + 0.5 * Math.abs(Math.sin(step * 2.4 + i * 1.5));
    drawStar(ctx, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.05 * (0.7 + tw * 0.5), withAlpha('#fef3c7', 0.5 + tw * 0.5), 4, 0.3, a);
  }

  ctx.restore();
};
