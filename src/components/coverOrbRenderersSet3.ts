// Set 3 (49-56): estilos retro, arcade, señal y visualizadores digitales con carátula.
import {
  CoverOrbRenderer,
  TAU,
  prand,
  withAlpha,
  roundRectPath,
  drawCoverRect,
  drawCoverCircle,
  paintCoverFitted,
  glowCircle,
  drawStar
} from './coverOrbShared';

// ============================================================================
// 49. GABINETE ARCADE CRT (la carátula se juega en una recreativa con scanlines)
// ============================================================================
export const renderCoverArcadeCrt: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.12, '#c084fc', 0.36);

  // Cuerpo de la máquina
  const bodyW = r * 1.66;
  const bodyH = r * 1.84;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r * 0.14);
  const cab = ctx.createLinearGradient(0, -bodyH / 2, 0, bodyH / 2);
  cab.addColorStop(0, '#3b0764');
  cab.addColorStop(0.35, '#1e1b4b');
  cab.addColorStop(1, '#09090f');
  ctx.fillStyle = cab;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  roundRectPath(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r * 0.14);
  ctx.strokeStyle = withAlpha(colors.primary, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Marquesina superior con luces
  const mqW = bodyW - r * 0.24;
  const mqH = r * 0.2;
  roundRectPath(ctx, -mqW / 2, -bodyH / 2 + r * 0.1, mqW, mqH, r * 0.06);
  const mq = ctx.createLinearGradient(-mqW / 2, 0, mqW / 2, 0);
  mq.addColorStop(0, '#f472b6');
  mq.addColorStop(0.5, '#facc15');
  mq.addColorStop(1, '#22d3ee');
  ctx.fillStyle = mq;
  ctx.fill();
  ctx.fillStyle = '#1e1b4b';
  ctx.font = `900 ${Math.round(r * 0.12)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARCADE ★ 1UP', 0, -bodyH / 2 + r * 0.2);

  // Luces de la marquesina
  ctx.save();
  ctx.beginPath();
  ctx.rect(-mqW / 2, -bodyH / 2 + r * 0.1, mqW, mqH);
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const on = Math.floor(step * 3 + i) % 3 === 0;
    ctx.fillStyle = on ? '#ffffff' : 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(-mqW / 2 + r * 0.12 + i * r * 0.18, -bodyH / 2 + r * 0.2, r * 0.026, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Marco del monitor
  const scrW = bodyW - r * 0.28;
  const scrH = r * 1.02;
  const scrX = -scrW / 2;
  const scrY = -bodyH / 2 + r * 0.36;
  roundRectPath(ctx, scrX - r * 0.04, scrY - r * 0.04, scrW + r * 0.08, scrH + r * 0.08, r * 0.11);
  ctx.fillStyle = '#18181b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Pantalla CRT con la carátula
  ctx.save();
  roundRectPath(ctx, scrX, scrY, scrW, scrH, r * 0.08);
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, scrX, scrY, scrW, scrH, colors);

  // Scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  for (let y = scrY; y < scrY + scrH; y += 4) ctx.fillRect(scrX, y, scrW, 1.5);

  // Sprites de arcade sobre la pantalla
  const sprite = (sx: number, sy: number, col: string, size: number) => {
    ctx.fillStyle = col;
    ctx.fillRect(sx - size, sy - size, size * 2, size * 2);
    ctx.fillRect(sx - size * 2, sy - size * 0.25, size * 0.8, size * 0.5);
    ctx.fillRect(sx + size * 1.2, sy - size * 0.25, size * 0.8, size * 0.5);
  };
  const px = scrX + scrW - r * 0.16;
  const py = scrY + ((step * r * 0.6) % scrH);
  sprite(px, scrY + scrH - py, '#fde047', r * 0.035);
  sprite(scrX + r * 0.14, scrY + r * 0.18 + Math.sin(step * 2) * r * 0.04, '#f472b6', r * 0.03);

  // Viñeta y brillo del tubo
  const crtShade = ctx.createRadialGradient(0, scrY + scrH / 2, scrW * 0.2, 0, scrY + scrH / 2, scrW * 0.72);
  crtShade.addColorStop(0, 'rgba(255,255,255,0.12)');
  crtShade.addColorStop(0.7, 'rgba(0,0,0,0)');
  crtShade.addColorStop(1, 'rgba(0,0,0,0.62)');
  ctx.fillStyle = crtShade;
  ctx.fillRect(scrX, scrY, scrW, scrH);

  // Línea de barrido
  const sweepY = scrY + ((step * 55) % scrH);
  const sweep = ctx.createLinearGradient(0, sweepY - r * 0.1, 0, sweepY + r * 0.04);
  sweep.addColorStop(0, 'rgba(255,255,255,0)');
  sweep.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  sweep.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sweep;
  ctx.fillRect(scrX, sweepY - r * 0.1, scrW, r * 0.14);
  ctx.restore();

  // Panel de control: joystick y botones
  const panelY = scrY + scrH + r * 0.15;
  roundRectPath(ctx, -bodyW / 2 + r * 0.16, panelY - r * 0.04, bodyW - r * 0.32, r * 0.2, r * 0.05);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Joystick
  const jx = -r * 0.42;
  const jy = panelY + r * 0.06;
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(jx, jy, r * 0.085, 0, TAU);
  ctx.fill();
  const tilt = Math.sin(step * 2.2) * 0.14;
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = r * 0.035;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(jx, jy);
  ctx.lineTo(jx + Math.sin(tilt) * r * 0.13, jy - r * 0.14);
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(jx + Math.sin(tilt) * r * 0.13, jy - r * 0.15, r * 0.062, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(jx + Math.sin(tilt) * r * 0.13 - r * 0.018, jy - r * 0.17, r * 0.018, 0, TAU);
  ctx.fill();

  // Botones
  ['#facc15', '#22d3ee', '#f472b6'].forEach((col, i) => {
    const bx = r * 0.12 + i * r * 0.19;
    const by = panelY + r * 0.05;
    const pressed = Math.sin(step * 4 + i * 1.2) > 0.65;
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(bx, by + r * 0.012, r * 0.065, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pressed ? '#ffffff' : col;
    ctx.beginPath();
    ctx.arc(bx, by + (pressed ? r * 0.006 : 0), r * 0.058, 0, TAU);
    ctx.fill();
  });

  // Monedero
  ctx.fillStyle = '#facc15';
  ctx.fillRect(r * 0.52, panelY + r * 0.01, r * 0.03, r * 0.11);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(r * 0.557, panelY + r * 0.025, r * 0.045, r * 0.07);

  // Patas
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-bodyW / 2 + r * 0.08, bodyH / 2 - r * 0.02, r * 0.2, r * 0.05);
  ctx.fillRect(bodyW / 2 - r * 0.28, bodyH / 2 - r * 0.02, r * 0.2, r * 0.05);

  ctx.restore();
};

// ============================================================================
// 50. CINTA VHS CON TRACKING (televisor retro, línea de seguimiento y timecode)
// ============================================================================
export const renderCoverVhsTracking: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.1, '#60a5fa', 0.3);

  // Carcasa del televisor
  const tvW = r * 1.9;
  const tvH = r * 1.46;
  roundRectPath(ctx, -tvW / 2, -tvH / 2 - r * 0.06, tvW, tvH, r * 0.11);
  const shell = ctx.createLinearGradient(0, -tvH / 2, 0, tvH / 2);
  shell.addColorStop(0, '#3f3f46');
  shell.addColorStop(0.5, '#27272a');
  shell.addColorStop(1, '#111113');
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pantalla
  const scrW = r * 1.5;
  const scrH = r * 1.1;
  const scrX = -scrW / 2 - r * 0.06;
  const scrY = -tvH / 2 + r * 0.08;
  roundRectPath(ctx, scrX - r * 0.035, scrY - r * 0.035, scrW + r * 0.07, scrH + r * 0.07, r * 0.1);
  ctx.fillStyle = '#09090b';
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, scrX, scrY, scrW, scrH, r * 0.085);
  ctx.clip();

  paintCoverFitted(ctx, img, isLoaded, scrX, scrY, scrW, scrH, colors);

  // Desplazamiento de tracking que sube por la pantalla
  const trackT = (step * 0.22) % 1;
  const bandY = scrY + trackT * scrH;
  const bandH = r * 0.16;

  // Franjas desplazadas horizontalmente
  for (let k = 0; k < 6; k++) {
    const sy = bandY + k * r * 0.023;
    const shift = Math.sin(step * 9 + k * 2.1) * r * 0.09 * (1 - k / 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(scrX, sy, scrW, r * 0.021);
    ctx.clip();
    paintCoverFitted(ctx, img, isLoaded, scrX + shift, scrY, scrW, scrH, colors);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(scrX, sy, scrW, r * 0.021);
    ctx.restore();
  }

  // Ruido estático de la banda de tracking
  for (let i = 0; i < 36; i++) {
    const nx = scrX + prand(i + Math.floor(step * 8)) * scrW;
    const ny = bandY - r * 0.02 + prand(i * 3 + Math.floor(step * 11)) * bandH;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + prand(i + 5) * 0.5})`;
    ctx.fillRect(nx, ny, r * (0.03 + prand(i + 9) * 0.12), 1.6);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(scrX, bandY, scrW, bandH);

  // Scanlines y ruido general
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = scrY; y < scrY + scrH; y += 4) ctx.fillRect(scrX, y, scrW, 1.4);
  for (let i = 0; i < 26; i++) {
    const seed = i + Math.floor(step * 14);
    ctx.fillStyle = `rgba(255,255,255,${0.1 + prand(seed) * 0.22})`;
    ctx.fillRect(scrX + prand(seed + 3) * scrW, scrY + prand(seed + 7) * scrH, r * 0.09, 1.4);
  }

  // OSD: PLAY, SP y timecode
  const blink = Math.sin(step * 5) > -0.4;
  if (blink) {
    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 ${Math.round(r * 0.115)}px monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText('PLAY ▶', scrX + r * 0.08, scrY + r * 0.07);
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${Math.round(r * 0.082)}px monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 4;
  ctx.fillText('SP', scrX + scrW - r * 0.08, scrY + r * 0.09);

  const totalSec = 120 + Math.floor(step * 3.5);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const ff = String(Math.floor((step * 30) % 30)).padStart(2, '0');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = `700 ${Math.round(r * 0.088)}px monospace`;
  ctx.fillText(`0:${mm}:${ss}:${ff}`, scrX + r * 0.08, scrY + scrH - r * 0.07);
  ctx.shadowBlur = 0;

  // Curvatura del cristal
  const glass = ctx.createLinearGradient(scrX, scrY, scrX + scrW, scrY + scrH);
  glass.addColorStop(0, 'rgba(255,255,255,0.18)');
  glass.addColorStop(0.28, 'rgba(255,255,255,0)');
  glass.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = glass;
  ctx.fillRect(scrX, scrY, scrW, scrH);
  ctx.restore();

  // Panel lateral derecho: botones y ranura VHS
  const sideX = tvW / 2 - r * 0.2;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRectPath(ctx, sideX - r * 0.045, -tvH / 2 + r * 0.12, r * 0.2, r * 0.62, r * 0.035);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#52525b';
    roundRectPath(ctx, sideX + r * 0.005, -tvH / 2 + r * 0.2 + i * r * 0.12, r * 0.1, r * 0.055, r * 0.012);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(sideX + r * 0.02, -tvH / 2 + r * 0.215 + i * r * 0.12, r * 0.07, 1.2);
  }
  // Ranura de cinta
  roundRectPath(ctx, sideX - r * 0.035, tvH / 2 + r * 0.07, r * 0.19, r * 0.14, r * 0.025);
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.strokeStyle = '#52525b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // LED de encendido
  const led = 0.55 + 0.45 * Math.sin(step * 3.2);
  glowCircle(ctx, sideX + r * 0.065, tvH / 2 - r * 0.03, r * 0.09, '#ef4444', 0.4 + led * 0.3);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(sideX + r * 0.065, tvH / 2 - r * 0.03, r * 0.035, 0, TAU);
  ctx.fill();

  // Antena
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = r * 0.028;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, -tvH / 2 - r * 0.05);
  ctx.lineTo(-r * 0.62, -tvH / 2 - r * 0.36);
  ctx.moveTo(-r * 0.28, -tvH / 2 - r * 0.05);
  ctx.lineTo(-r * 0.02, -tvH / 2 - r * 0.34);
  ctx.stroke();
  ctx.fillStyle = '#d4d4d8';
  ctx.beginPath();
  ctx.arc(-r * 0.62, -tvH / 2 - r * 0.36, r * 0.035, 0, TAU);
  ctx.arc(-r * 0.02, -tvH / 2 - r * 0.34, r * 0.035, 0, TAU);
  ctx.fill();

  ctx.restore();
};

// ============================================================================
// 51. SEÑAL GLITCH (la carátula se rompe en franjas RGB con interferencias)
// ============================================================================
export const renderCoverGlitchSignal: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.14, colors.accent, 0.34);

  const orbR = r * 0.86;
  const burst = Math.max(0, Math.sin(step * 2.3) * Math.sin(step * 0.7 + 1.2));

  // Aro digital exterior
  ctx.save();
  ctx.rotate(step * 0.25);
  ctx.strokeStyle = withAlpha(colors.primary, 0.7);
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 7, 20, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98, 0, TAU);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, TAU);
  ctx.clip();
  ctx.fillStyle = '#05050a';
  ctx.fillRect(-orbR, -orbR, orbR * 2, orbR * 2);

  // Copias fantasma roja y cian desplazadas
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.28 + burst * 0.3;
  const split = r * (0.03 + burst * 0.05);
  ctx.fillStyle = '#06b6d4';
  ctx.beginPath();
  ctx.arc(-split, -split * 0.4, orbR * 0.95, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(split, split * 0.4, orbR * 0.95, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Imagen base
  drawCoverCircle(ctx, img, isLoaded, 0, 0, orbR, colors);

  // Franjas con desplazamiento horizontal
  const slices = 18;
  const sliceH = (orbR * 2) / slices;
  const t = Math.floor(step * 2.2);
  for (let i = 0; i < slices; i++) {
    const sy = -orbR + i * sliceH;
    const seed = i * 7 + t * 13;
    const intensity = prand(seed) * (0.35 + burst * 0.9);
    if (intensity < 0.28) continue;
    const shift = (prand(seed + 3) - 0.5) * r * 0.42 * intensity;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-orbR, sy, orbR * 2, sliceH + 0.5);
    ctx.clip();
    paintCoverFitted(ctx, img, isLoaded, -orbR + shift, -orbR, orbR * 2, orbR * 2, colors);
    ctx.restore();

    // Barra de color glitch ocasional
    if (prand(seed + 5) > 0.72) {
      ctx.fillStyle = withAlpha(prand(seed + 9) > 0.5 ? '#22d3ee' : '#f43f5e', 0.45);
      ctx.fillRect(-orbR, sy + sliceH * 0.2, orbR * 2, sliceH * 0.35);
    }
  }

  // Scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = -orbR; y < orbR; y += 4) ctx.fillRect(-orbR, y, orbR * 2, 1.4);

  // Cuadrados de macrobloque
  for (let i = 0; i < 9; i++) {
    if (prand(i + t * 5) > 0.55) {
      const bx = (prand(i + t * 3 + 11) - 0.5) * orbR * 1.5;
      const by = (prand(i + t * 7 + 17) - 0.5) * orbR * 1.5;
      const bs = r * (0.04 + prand(i + 23) * 0.1);
      ctx.fillStyle = withAlpha(['#22d3ee', '#f43f5e', '#fde047', '#a855f7'][i % 4], 0.38);
      ctx.fillRect(bx, by, bs, bs * 0.7);
    }
  }
  ctx.restore();

  // Borde de la esfera
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, TAU);
  ctx.stroke();

  // Barras de señal fuera del círculo
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + Math.PI / 12;
    const len = r * (0.05 + 0.1 * prand(i + t * 3)) * (0.6 + burst * 0.8);
    ctx.strokeStyle = withAlpha(i % 2 ? colors.primary : colors.accent, 0.8);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * orbR * 1.1, Math.sin(a) * orbR * 1.1);
    ctx.lineTo(Math.cos(a) * (orbR * 1.1 + len), Math.sin(a) * (orbR * 1.1 + len));
    ctx.stroke();
  }

  // Etiqueta SIGNAL LOST intermitente
  if (burst > 0.55) {
    ctx.fillStyle = 'rgba(5,5,10,0.82)';
    ctx.fillRect(-r * 0.56, -r * 0.11, r * 1.12, r * 0.22);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r * 0.56, -r * 0.11, r * 1.12, r * 0.22);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 ${Math.round(r * 0.105)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SIGNAL LOST', 0, 1);
  }

  ctx.restore();
};

// ============================================================================
// 52. MOSAICO DE PÍXELES (carátula dividida en azulejos que ondulan con el ritmo)
// ============================================================================
export const renderCoverPixelMosaic: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.1, colors.primary, 0.28);

  const grid = 14;
  const total = r * 1.74;
  const cell = total / grid;
  const start = -total / 2;

  // Fondo pixelado
  ctx.fillStyle = '#05050c';
  roundRectPath(ctx, start - r * 0.05, start - r * 0.05, total + r * 0.1, total + r * 0.1, r * 0.11);
  ctx.fill();
  ctx.strokeStyle = withAlpha(colors.primary, 0.65);
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const gx = start + col * cell;
      const gy = start + row * cell;
      const nx = (col + 0.5) / grid - 0.5;
      const ny = (row + 0.5) / grid - 0.5;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const wave = Math.sin(step * 3.2 - dist * 9 + (col % 2) * 0.6);
      const gap = cell * 0.08;
      const tw = cell - gap * 2;
      const bx = gx + gap;
      const by = gy + gap;
      const dx = wave * r * 0.014 * (1 + vol * 0.4) + Math.abs(wave) * 0;
      const dy = wave * r * 0.028 * vol;
      const tx = bx + dx;
      const ty = by + dy;

      ctx.save();
      ctx.globalAlpha = 0.78 + 0.22 * Math.abs(Math.sin(step * 2 + row * 0.5 + col * 0.3));
      // Se recorta la porción de la carátula que corresponde a cada azulejo y se desplaza
      ctx.translate(tx - bx, ty - by);
      roundRectPath(ctx, bx, by, tw, tw, r * 0.014);
      ctx.clip();
      paintCoverFitted(ctx, img, isLoaded, start + gap, start + gap, total - gap * 2, total - gap * 2, colors);
      ctx.restore();
    }
  }

  // Rejilla sutil y brillo diagonal
  ctx.save();
  ctx.beginPath();
  ctx.rect(start, start, total, total);
  ctx.clip();
  const shine = ctx.createLinearGradient(start, start, start + total, start + total);
  shine.addColorStop(0, 'rgba(255,255,255,0.18)');
  shine.addColorStop(0.35, 'rgba(255,255,255,0)');
  shine.addColorStop(0.7, 'rgba(255,255,255,0)');
  shine.addColorStop(1, 'rgba(255,255,255,0.08)');
  ctx.fillStyle = shine;
  ctx.fillRect(start, start, total, total);

  // Marco de píxeles animados
  const frame = Math.floor(step * 4);
  const pstep = cell * 0.5;
  for (let i = 0; i < grid * 2 + 1; i++) {
    const p = start - r * 0.06 + i * ((total + r * 0.12) / (grid * 2));
    const on = (i + frame) % 3 === 0;
    const col = i % 2 === 0 ? colors.primary : colors.accent;
    ctx.fillStyle = withAlpha(col, on ? 0.95 : 0.25);
    ctx.fillRect(p, start - r * 0.06, pstep * 0.9, pstep * 0.55);
    ctx.fillRect(p, start + total + r * 0.015, pstep * 0.9, pstep * 0.55);
    ctx.fillRect(start - r * 0.06, p, pstep * 0.55, pstep * 0.9);
    ctx.fillRect(start + total + r * 0.015, p, pstep * 0.55, pstep * 0.9);
  }
  ctx.restore();

  // Icono de píxel central sobre el mosaico
  const cxPix = Math.round(step * 2) % 2 === 0;
  ctx.fillStyle = '#ffffff';
  const ps = r * 0.028;
  ctx.fillRect(-ps * 2, -ps / 2, ps * 4, ps);
  ctx.fillRect(-ps / 2, -ps * 2, ps, ps * 4);
  ctx.fillStyle = withAlpha(colors.primary, 0.95);
  ctx.fillRect(-ps / 2, -ps / 2, ps, ps);

  ctx.restore();
};

// ============================================================================
// 53. CARTA HOLOGRÁFICA (carta coleccionable con foil arcoíris y la carátula)
// ============================================================================
export const renderCoverHoloCard: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.15, colors.accent, 0.36);

  const sway = Math.sin(step * 1.15) * 0.075;
  const squeeze = 0.94 + 0.06 * Math.abs(Math.cos(step * 1.15));
  const cw = r * 1.3;
  const ch = r * 1.86;

  ctx.save();
  ctx.rotate(sway);
  ctx.scale(squeeze, 1);

  const cardPath = () => roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, r * 0.1);

  // Sombra
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 9;
  cardPath();
  const cardBg = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
  cardBg.addColorStop(0, '#1e1b4b');
  cardBg.addColorStop(0.5, '#172554');
  cardBg.addColorStop(1, '#0f172a');
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Borde metálico
  cardPath();
  const borderGrad = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
  borderGrad.addColorStop(0, '#fde68a');
  borderGrad.addColorStop(0.33, '#f0abfc');
  borderGrad.addColorStop(0.66, '#67e8f9');
  borderGrad.addColorStop(1, '#fde68a');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = r * 0.05;
  ctx.stroke();

  ctx.save();
  cardPath();
  ctx.clip();

  // Fondo interior con estrellas
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
  for (let i = 0; i < 26; i++) {
    const sx = (prand(i + 3) - 0.5) * cw;
    const sy = (prand(i + 19) - 0.5) * ch;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.5 * Math.abs(Math.sin(step * 2 + i))})`;
    ctx.fillRect(sx, sy, r * 0.018, r * 0.018);
  }

  // Cabecera de la carta
  ctx.fillStyle = '#fef3c7';
  ctx.font = `900 ${Math.round(r * 0.095)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERCH', -cw * 0.37, -ch / 2 + r * 0.14);
  ctx.textAlign = 'right';
  ctx.fillStyle = colors.accent;
  ctx.fillText('★ RARE', cw * 0.37, -ch / 2 + r * 0.14);

  // Ventana de la carátula
  const artW = cw - r * 0.22;
  const artH = artW * 0.94;
  const artX = -artW / 2;
  const artY = -ch / 2 + r * 0.28;
  drawCoverRect(ctx, img, isLoaded, artX, artY, artW, artH, colors, r * 0.055);
  roundRectPath(ctx, artX, artY, artW, artH, r * 0.055);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.lineWidth = r * 0.022;
  ctx.stroke();

  // Panel de estadísticas
  const statY = artY + artH + r * 0.085;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRectPath(ctx, -cw * 0.41, statY, cw * 0.82, r * 0.31, r * 0.04);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 ${Math.round(r * 0.068)}px sans-serif`;
  ctx.fillText('ARMONÍA', -cw * 0.37, statY + r * 0.065);
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'right';
  ctx.font = `800 ${Math.round(r * 0.064)}px monospace`;
  ctx.fillText('100 HP', cw * 0.37, statY + r * 0.065);

  // Barras de poder con etiquetas a la izquierda
  const barX = -cw * 0.16;
  const barW = cw * 0.53;
  const statLabels = ['RITMO', 'BAJO', 'VOZ'];
  ['#f472b6', '#38bdf8', '#facc15'].forEach((col, i) => {
    const rowY = statY + r * (0.14 + i * 0.068);
    ctx.fillStyle = '#a5b4fc';
    ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(r * 0.044)}px monospace`;
    ctx.fillText(statLabels[i], -cw * 0.37, rowY);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRectPath(ctx, barX, rowY - r * 0.014, barW, r * 0.028, r * 0.014);
    ctx.fill();
    const fill = 0.45 + 0.5 * Math.abs(Math.sin(step * 1.7 + i * 1.4));
    ctx.fillStyle = col;
    roundRectPath(ctx, barX, rowY - r * 0.014, barW * fill, r * 0.028, r * 0.014);
    ctx.fill();
  });

  // Pie de carta
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = `600 ${Math.round(r * 0.046)}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('EDICIÓN HOLOGRÁFICA · 001/100', 0, ch / 2 - r * 0.055);

  // Barrido de foil arcoíris
  const sweepX = ((step * 0.35) % 1) * (cw * 2.4) - cw * 1.2;
  const foil = ctx.createLinearGradient(sweepX - cw * 0.6, -ch / 2, sweepX + cw * 0.6, ch / 2);
  foil.addColorStop(0, 'rgba(255,0,128,0)');
  foil.addColorStop(0.2, 'rgba(255,0,128,0.28)');
  foil.addColorStop(0.4, 'rgba(255,230,0,0.3)');
  foil.addColorStop(0.6, 'rgba(0,255,180,0.28)');
  foil.addColorStop(0.8, 'rgba(0,140,255,0.28)');
  foil.addColorStop(1, 'rgba(0,140,255,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = foil;
  const slant = r * 0.28;
  ctx.beginPath();
  ctx.moveTo(sweepX - cw * 0.24 + slant, -ch / 2);
  ctx.lineTo(sweepX + cw * 0.24 + slant, -ch / 2);
  ctx.lineTo(sweepX + cw * 0.24 - slant, ch / 2);
  ctx.lineTo(sweepX - cw * 0.24 - slant, ch / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Textura holográfica de líneas diagonales
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1;
  for (let i = -14; i < 20; i++) {
    ctx.beginPath();
    ctx.moveTo(-cw / 2 + i * r * 0.14, -ch / 2);
    ctx.lineTo(-cw / 2 + i * r * 0.14 + ch * 0.55, ch / 2);
    ctx.stroke();
  }

  ctx.restore();

  // Destellos fuera de la carta
  const tw = 0.5 + 0.5 * Math.abs(Math.sin(step * 2.2));
  drawStar(ctx, -r * 0.74, -r * 0.72, r * 0.085 * (0.7 + tw * 0.4), '#ffffff', 4, 0.28, 0);
  drawStar(ctx, r * 0.76, r * 0.62, r * 0.06 * (0.7 + (1 - tw) * 0.4), '#fde68a', 4, 0.28, 0.5);
  drawStar(ctx, r * 0.68, -r * 0.82, r * 0.04, '#f0abfc', 4, 0.28, 0.2);
  ctx.restore();

  ctx.restore();
};

// ============================================================================
// 54. ECUALIZADOR RADIAL CINÉTICO (barras de espectro con picos alrededor de la portada)
// ============================================================================
export const renderCoverRadialEqualizer: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.15, colors.primary, 0.3 + vol * 0.15);

  // Disco de fondo
  const disc = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r);
  disc.addColorStop(0, 'rgba(9, 9, 18, 0.95)');
  disc.addColorStop(0.8, 'rgba(15, 23, 42, 0.9)');
  disc.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  // Aro de ticks exterior
  ctx.save();
  ctx.rotate(-step * 0.2);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    const inner = i % 6 === 0 ? r * 0.93 : r * 0.955;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * r * 0.975, Math.sin(a) * r * 0.975);
    ctx.stroke();
  }
  ctx.restore();

  // Barras radiales con simetría especular
  const bars = 48;
  const baseR = r * 0.63;
  for (let i = 0; i < bars; i++) {
    const half = i < bars / 2 ? i : bars - 1 - i;
    const a = (i / bars) * TAU - Math.PI / 2;
    const env = 0.45 + 0.55 * Math.abs(Math.sin(step * 3.4 + half * 0.48));
    const amp = (0.16 + 0.84 * env) * (0.55 + vol * 0.45);
    const len = r * 0.05 + amp * r * 0.27;
    const x1 = Math.cos(a) * baseR;
    const y1 = Math.sin(a) * baseR;
    const x2 = Math.cos(a) * (baseR + len);
    const y2 = Math.sin(a) * (baseR + len);
    const mix = half / (bars / 2 - 1);
    ctx.strokeStyle = mix < 0.5 ? colors.primary : (mix < 0.82 ? colors.accent : '#ffffff');
    ctx.lineWidth = r * 0.032;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.62 + amp * 0.38;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Pico flotante
    const peak = baseR + len + r * (0.03 + 0.025 * Math.sin(step * 2 + half));
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * peak, Math.sin(a) * peak, r * 0.014, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Anillo interior segmentado
  ctx.save();
  ctx.rotate(step * 0.5);
  ctx.strokeStyle = withAlpha(colors.primary, 0.75);
  ctx.lineWidth = r * 0.022;
  ctx.setLineDash([r * 0.09, r * 0.045]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.61, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Onda circular exterior
  ctx.strokeStyle = withAlpha(colors.secondary, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * TAU;
    const rr = r * (0.9 + 0.035 * Math.sin(a * 8 + step * 4) * (0.4 + vol * 0.6));
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Carátula central
  const coverR = r * 0.52;
  glowCircle(ctx, 0, 0, coverR * 1.45, colors.primary, 0.42);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, coverR, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(colors.accent, 0.85);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.042, 0, TAU);
  ctx.stroke();

  // Etiquetas de frecuencia
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = `700 ${Math.round(r * 0.062)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('60 Hz', 0, -r * 0.8);
  ctx.fillText('12 kHz', 0, r * 0.81);
  ctx.textAlign = 'left';
  ctx.fillText('250', r * 0.8, 0);
  ctx.textAlign = 'right';
  ctx.fillText('4k', -r * 0.8, 0);

  ctx.restore();
};

// ============================================================================
// 55. MATRIZ LED (pantalla de puntos luminosos que reconstruyen la carátula)
// ============================================================================
export const renderCoverLedMatrix: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.12, colors.primary, 0.32);

  // Panel circular
  const panel = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  panel.addColorStop(0, '#0b1220');
  panel.addColorStop(1, '#020409');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = withAlpha(colors.primary, 0.7);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.995, 0, TAU);
  ctx.stroke();

  const grid = 17;
  const total = r * 1.76;
  const cell = total / grid;
  const start = -total / 2;
  const dotR = cell * 0.42;

  // Orificios apagados
  ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const x = start + (col + 0.5) * cell;
      const y = start + (row + 0.5) * cell;
      if (x * x + y * y > r * r * 0.88) continue;
      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, TAU);
      ctx.fill();
    }
  }

  // LEDs iluminados con la carátula
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      const x = start + (col + 0.5) * cell;
      const y = start + (row + 0.5) * cell;
      const dist = Math.sqrt(x * x + y * y) / r;
      if (dist > 0.9) continue;
      // Ola de brillo radial
      const wave = Math.sin(step * 3 - dist * 11 + row * 0.2);
      const rad = dotR * (0.84 + 0.16 * wave + (vol - 0.5) * 0.12);
      if (rad <= 0.5) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.clip();
      ctx.globalAlpha = 0.86 + 0.14 * Math.abs(wave);
      // La carátula completa se dibuja bajo la rejilla: cada LED toma el color de su zona
      paintCoverFitted(ctx, img, isLoaded, start, start, total, total, colors);
      ctx.restore();

      // Punto de brillo LED
      ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.max(0, wave)})`;
      ctx.beginPath();
      ctx.arc(x - rad * 0.28, y - rad * 0.3, rad * 0.2, 0, TAU);
      ctx.fill();
    }
  }

  // Anillo de LEDs perimetrales persiguiendo
  const chase = Math.floor(step * 3);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU - Math.PI / 2;
    const px = Math.cos(a) * r * 0.935;
    const py = Math.sin(a) * r * 0.935;
    const active = (i + chase) % 4 < 2;
    ctx.fillStyle = active ? withAlpha(i % 2 ? colors.accent : colors.primary, 0.95) : 'rgba(30,41,59,0.9)';
    ctx.beginPath();
    ctx.arc(px, py, r * 0.022, 0, TAU);
    ctx.fill();
  }

  // Reflejo de cristal
  const glass = ctx.createLinearGradient(-r, -r, r * 0.4, r * 0.4);
  glass.addColorStop(0, 'rgba(255,255,255,0.15)');
  glass.addColorStop(0.35, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.93, 0, TAU);
  ctx.fill();

  ctx.restore();
};

// ============================================================================
// 56. GLOBO WIREFRAME CON ESCANEO (esfera de meridianos alrededor de la carátula)
// ============================================================================
export const renderCoverWireframeGlobe: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.14, '#38bdf8', 0.32);

  const gR = r * 0.86;

  // Esfera oscura de fondo
  const sphere = ctx.createRadialGradient(-gR * 0.3, -gR * 0.3, gR * 0.1, 0, 0, gR);
  sphere.addColorStop(0, 'rgba(14, 116, 144, 0.28)');
  sphere.addColorStop(0.7, 'rgba(8, 47, 73, 0.35)');
  sphere.addColorStop(1, 'rgba(2, 6, 23, 0.7)');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(0, 0, gR, 0, TAU);
  ctx.fill();

  // Meridianos (elipses verticales cuyo ancho varía con la rotación)
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 8; k++) {
    const phase = step * 0.55 + (k * Math.PI) / 8;
    const rx = Math.abs(Math.cos(phase)) * gR;
    const front = Math.cos(phase) >= 0;
    ctx.strokeStyle = withAlpha(front ? '#7dd3fc' : colors.primary, front ? 0.72 : 0.28);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(1, rx), gR, 0, 0, TAU);
    ctx.stroke();
  }

  // Paralelos (elipses horizontales)
  for (let j = -3; j <= 3; j++) {
    const lat = (j / 4) * (Math.PI / 2);
    const y = Math.sin(lat) * gR;
    const rx = Math.cos(lat) * gR;
    ctx.strokeStyle = withAlpha('#67e8f9', 0.32 + 0.22 * Math.cos(lat));
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, y, rx, Math.max(1.5, rx * 0.16), 0, 0, TAU);
    ctx.stroke();
  }

  // Carátula dentro de la esfera
  const coverR = r * 0.55;
  glowCircle(ctx, 0, 0, coverR * 1.65, colors.primary, 0.45);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, coverR, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.035, 0, TAU);
  ctx.stroke();

  // Meridianos frontales tenues sobre la carátula (efecto de esfera de cristal)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, coverR, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
  ctx.lineWidth = 1;
  for (let k = 0; k < 4; k++) {
    const phase = step * 0.55 + (k * Math.PI) / 4;
    if (Math.cos(phase) < 0.15) continue;
    const rx = Math.abs(Math.cos(phase)) * coverR;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(1, rx), coverR, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Anillo de escaneo horizontal
  const scanPhase = Math.sin(step * 0.85);
  const scanY = scanPhase * gR * 0.92;
  const scanRx = Math.sqrt(Math.max(0, 1 - Math.pow(scanPhase * 0.92, 2))) * gR;
  ctx.strokeStyle = withAlpha('#f0f9ff', 0.95);
  ctx.lineWidth = 2.4;
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.ellipse(0, scanY, scanRx, Math.max(2, scanRx * 0.16), 0, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Estela del escaneo
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, scanY - r * 0.045, scanRx, Math.max(2, scanRx * 0.16), 0, 0, TAU);
  ctx.stroke();

  // Borde de la esfera
  ctx.strokeStyle = withAlpha('#7dd3fc', 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, gR, 0, TAU);
  ctx.stroke();

  // Aro de coordenadas exterior
  ctx.save();
  ctx.rotate(step * 0.22);
  ctx.strokeStyle = withAlpha(colors.accent, 0.75);
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 14, 3, 14]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // Marcas cardinales
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.032, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Satélite en órbita
  const satA = step * 1.4;
  const satX = Math.cos(satA) * r * 0.99;
  const satY = Math.sin(satA) * r * 0.3;
  glowCircle(ctx, satX, satY, r * 0.1, '#fde68a', 0.6);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(satX, satY, r * 0.026, 0, TAU);
  ctx.fill();

  drawStar(ctx, -r * 0.7, -r * 0.7, r * 0.045, '#ffffff', 4, 0.28, step * 0.4);

  ctx.restore();
};
