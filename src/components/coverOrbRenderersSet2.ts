// Set 2 (41-49): versiones con carátula de los arquetipos clásicos.
import {
  CoverOrbRenderer,
  TAU,
  prand,
  withAlpha,
  paintCoverFitted,
  drawCoverCircle,
  glowCircle,
  hexPath,
  polygonPath
} from './coverOrbShared';

/* 41. MEDUSA — Campana translúcida con la carátula dentro y tentáculos bioluminiscentes ondulantes. */
export const renderCoverMedusa: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.3) + vol * 0.25;
  const bob = Math.sin(step * 1.05) * r * 0.035;
  const aqua = '#67e8f9';
  const violet = colors.secondary || '#a78bfa';

  // Fondo oceánico
  const bg = ctx.createRadialGradient(0, -r * 0.1, r * 0.05, 0, 0, r);
  bg.addColorStop(0, '#083344');
  bg.addColorStop(0.55, '#031a2c');
  bg.addColorStop(1, '#010712');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  glowCircle(ctx, 0, -r * 0.05 + bob, r * 1.1, aqua, 0.26 + 0.1 * pulse);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.clip();

  // Tentáculos ondulantes
  const baseY = r * 0.05 + bob;
  const tentacleCols = [aqua, violet, colors.primary, '#f0abfc', '#a5f3fc', violet, aqua];
  for (let i = 0; i < 7; i++) {
    const off = i - 3;
    const sx = off * r * 0.145;
    const len = r * (0.72 + 0.16 * prand(i + 5));
    const phase = step * 1.5 + i * 1.15;
    const c1 = Math.sin(phase) * r * 0.2;
    const c2 = Math.cos(phase * 0.9 + 0.8) * r * 0.24;
    const ex = sx + Math.sin(phase + 1.4) * r * 0.12;
    const ey = baseY + len;
    const col = tentacleCols[i % tentacleCols.length];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = withAlpha(col, 0.28);
    ctx.lineWidth = r * 0.045;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.bezierCurveTo(sx + c1, baseY + len * 0.33, sx - c2, baseY + len * 0.68, ex, ey);
    ctx.stroke();

    ctx.strokeStyle = withAlpha(col, 0.8);
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    ctx.bezierCurveTo(sx + c1, baseY + len * 0.33, sx - c2, baseY + len * 0.68, ex, ey);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = withAlpha('#ffffff', 0.75);
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.022, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Brazos orales rizados alrededor del centro
  for (let i = 0; i < 4; i++) {
    const phase = step * 1.3 + i * 1.7;
    const sx = (i - 1.5) * r * 0.11;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = withAlpha(i % 2 ? '#f0abfc' : aqua, 0.55);
    ctx.lineWidth = r * 0.03;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let s = 0; s <= 16; s++) {
      const t = s / 16;
      const px = sx + Math.sin(phase + t * 7) * r * 0.055;
      const py = baseY + r * 0.1 + t * r * 0.55;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Burbujas ascendentes
  for (let i = 0; i < 16; i++) {
    const p = (step * 0.12 + prand(i + 4)) % 1;
    const bx = (prand(i + 30) - 0.5) * r * 1.45 + Math.sin(step * 2 + i) * r * 0.04;
    const by = r * 0.72 - p * r * 1.55;
    const br = r * (0.012 + 0.018 * prand(i + 60));
    ctx.strokeStyle = withAlpha(aqua, (1 - p) * 0.75);
    ctx.lineWidth = r * 0.009;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = withAlpha('#ffffff', (1 - p) * 0.5);
    ctx.beginPath();
    ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.27, 0, TAU);
    ctx.fill();
  }

  // Campana: carátula translúcida
  const bellY = -r * 0.07 + bob;
  const bellRx = r * 0.66;
  const bellRy = r * 0.55;
  const coreR = r * (0.36 + 0.012 * Math.sin(step * 2.3) + vol * 0.012);
  glowCircle(ctx, 0, bellY, coreR * 1.6, aqua, 0.32 + 0.14 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, bellY, coreR, colors);

  // Túnica translúcida de la campana
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, bellY, bellRx, bellRy, 0, 0, TAU);
  ctx.clip();
  const bellGrad = ctx.createLinearGradient(0, bellY - bellRy, 0, bellY + bellRy);
  bellGrad.addColorStop(0, 'rgba(224,242,254,0.34)');
  bellGrad.addColorStop(0.35, withAlpha(aqua, 0.12));
  bellGrad.addColorStop(0.75, withAlpha(violet, 0.2));
  bellGrad.addColorStop(1, withAlpha(aqua, 0.4));
  ctx.fillStyle = bellGrad;
  ctx.fillRect(-bellRx, bellY - bellRy, bellRx * 2, bellRy * 2);
  // Nervaduras radiales de la medusa
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI + (i / 7) * Math.PI;
    ctx.strokeStyle = withAlpha('#e0f2fe', 0.28);
    ctx.lineWidth = r * 0.012;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * bellRx * 0.16, bellY + bellRy * 0.72);
    ctx.quadraticCurveTo(Math.cos(a) * bellRx * 0.72, bellY + Math.sin(a) * bellRy * 0.55, Math.cos(a) * bellRx * 0.94, bellY + Math.sin(a) * bellRy * 0.38);
    ctx.stroke();
  }
  ctx.restore();

  // Contorno de la campana y borde festoneado
  ctx.save();
  ctx.strokeStyle = withAlpha('#cffafe', 0.85);
  ctx.lineWidth = r * 0.024;
  ctx.shadowColor = aqua;
  ctx.shadowBlur = 14 + 8 * pulse;
  ctx.beginPath();
  ctx.ellipse(0, bellY, bellRx, bellRy, 0, Math.PI * 0.98, Math.PI * 2.02);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Faldón inferior con 6 ondas
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const x0 = -bellRx + (i / 6) * bellRx * 2;
    const x1 = -bellRx + ((i + 0.5) / 6) * bellRx * 2;
    const x2 = -bellRx + ((i + 1) / 6) * bellRx * 2;
    const arcY = bellY + bellRy * Math.sqrt(Math.max(0, 1 - Math.pow(x1 / bellRx, 2))) * 0.72;
    if (i === 0) ctx.moveTo(x0, bellY + r * 0.02);
    ctx.quadraticCurveTo(x1, arcY + r * 0.09, x2, bellY + r * 0.02 + Math.sin(i * 1.3) * r * 0.02);
  }
  ctx.strokeStyle = withAlpha(aqua, 0.7);
  ctx.lineWidth = r * 0.02;
  ctx.stroke();
  ctx.restore();

  // Puntos bioluminiscentes en el borde
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.08 + (i / 8) * 0.84);
    const bx = Math.cos(a) * bellRx * 0.93;
    const by = bellY + Math.sin(a) * bellRy * 0.93;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(step * 2.5 + i * 1.4));
    glowCircle(ctx, bx, by, r * 0.07, i % 2 ? '#f0abfc' : aqua, 0.7 * tw);
    ctx.fillStyle = withAlpha('#ffffff', 0.85 * tw);
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.018, 0, TAU);
    ctx.fill();
  }

  // Brillo especular de la cúpula
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = r * 0.028;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, bellY, bellRx * 0.84, bellRy * 0.84, 0, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
};

/* 42. ACELERADOR — Anillos de partículas concéntricos con la carátula en el blanco y paquetes de energía. */
export const renderCoverAccelerator: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.3) + vol * 0.3;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.16, colors.primary, 0.26 + 0.1 * pulse);
  ctx.restore();

  // Fondo tecnológico
  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#10233f');
  bg.addColorStop(0.6, '#07101f');
  bg.addColorStop(1, '#01030a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  const tracks = [
    { rad: r * 0.56, speed: 2.9, dir: 1, col: colors.primary, width: 0.075 },
    { rad: r * 0.73, speed: -2.3, dir: -1, col: colors.secondary, width: 0.075 },
    { rad: r * 0.9, speed: 1.9, dir: 1, col: '#fbbf24', width: 0.07 }
  ];

  // Imán/espolones giratorios entre pistas
  ctx.save();
  ctx.rotate(step * 0.25);
  for (let i = 0; i < 20; i++) {
    const a = (i * TAU) / 20;
    const glow = Math.max(0, Math.sin(a * 3 - step * 5));
    ctx.save();
    ctx.rotate(a);
    ctx.translate(r * 0.82, 0);
    ctx.fillStyle = glow > 0.55 ? withAlpha('#7dd3fc', 0.55 + 0.4 * glow) : 'rgba(30,41,59,0.95)';
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = r * 0.008;
    ctx.beginPath();
    ctx.roundRect(-r * 0.035, -r * 0.06, r * 0.07, r * 0.12, r * 0.015);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Pistas metálicas
  tracks.forEach((t) => {
    ctx.strokeStyle = 'rgba(15,23,42,0.95)';
    ctx.lineWidth = r * t.width;
    ctx.beginPath();
    ctx.arc(0, 0, t.rad, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = r * 0.01;
    ctx.beginPath();
    ctx.arc(0, 0, t.rad + r * t.width * 0.48, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = withAlpha(t.col, 0.5);
    ctx.lineWidth = r * 0.014;
    ctx.beginPath();
    ctx.arc(0, 0, t.rad, 0, TAU);
    ctx.stroke();
  });

  // Paquetes de energía con estela
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  tracks.forEach((t, ti) => {
    const packets = ti === 1 ? 2 : 3;
    for (let k = 0; k < packets; k++) {
      const head = (k * TAU) / packets + ti * 0.9 + t.dir * step * t.speed;
      for (let s = 12; s >= 0; s--) {
        const a = head - t.dir * s * 0.04;
        const px = Math.cos(a) * t.rad;
        const py = Math.sin(a) * t.rad;
        const life = 1 - s / 13;
        if (s === 0) {
          glowCircle(ctx, px, py, r * 0.16, t.col, 0.95);
          glowCircle(ctx, px, py, r * 0.07, '#ffffff', 0.95);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, r * 0.034, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillStyle = withAlpha(t.col, life * 0.65);
          ctx.beginPath();
          ctx.arc(px, py, r * 0.032 * life, 0, TAU);
          ctx.fill();
        }
      }
    }
  });
  ctx.restore();

  // Haces de inyección desde el centro
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const a = step * 0.5 + i * Math.PI;
    const beam = ctx.createLinearGradient(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
    beam.addColorStop(0, withAlpha('#ffffff', 0.7 + 0.2 * pulse));
    beam.addColorStop(1, withAlpha(colors.primary, 0.9));
    ctx.strokeStyle = beam;
    ctx.lineWidth = r * 0.035;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
    ctx.lineTo(Math.cos(a) * r * 0.57, Math.sin(a) * r * 0.57);
    ctx.stroke();
  }
  ctx.restore();

  // Cámara de colisión: carátula
  const coreR = r * (0.35 + 0.011 * Math.sin(step * 3.3) + vol * 0.012);
  glowCircle(ctx, 0, 0, coreR * 1.55, colors.primary, 0.32 + 0.16 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.026;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 16 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Segmentos de contención girando
  ctx.save();
  ctx.rotate(-step * 0.7);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    ctx.strokeStyle = withAlpha(i % 2 ? colors.secondary : '#ffffff', 0.85);
    ctx.lineWidth = r * 0.022;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.03, a, a + 0.55);
    ctx.stroke();
  }
  ctx.restore();

  // Arcos de sincrotrón
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const p = (step * 0.55 + k / 3) % 1;
    ctx.strokeStyle = withAlpha(colors.primary, (1 - p) * 0.45);
    ctx.lineWidth = r * 0.018 * (1 - p) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.42 + p * 0.5), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
};

/* 43. TACTICAL HUD — Retícula militar con radar, barrido, blips y la carátula como objetivo central. */
export const renderCoverTacticalHud: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const hud = '#4ade80';
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.1) + vol * 0.2;

  // Fondo radar
  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#071f16');
  bg.addColorStop(0.65, '#03120d');
  bg.addColorStop(1, '#010604');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, TAU);
  ctx.clip();

  // Retícula de radar
  [0.56, 0.78, 0.96].forEach((f, i) => {
    ctx.strokeStyle = withAlpha(hud, i === 2 ? 0.55 : 0.25);
    ctx.lineWidth = r * (i === 2 ? 0.016 : 0.01);
    ctx.beginPath();
    ctx.arc(0, 0, r * f, 0, TAU);
    ctx.stroke();
  });
  ctx.strokeStyle = withAlpha(hud, 0.2);
  ctx.lineWidth = r * 0.008;
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + Math.PI / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
    ctx.stroke();
  }
  // Cuadrícula tenue
  for (let i = -3; i <= 3; i++) {
    const d = i * r * 0.24;
    ctx.strokeStyle = withAlpha(hud, 0.07);
    ctx.beginPath();
    ctx.moveTo(d, -r);
    ctx.lineTo(d, r);
    ctx.moveTo(-r, d);
    ctx.lineTo(r, d);
    ctx.stroke();
  }

  // Carátula objetivo
  const coreR = r * (0.33 + 0.01 * Math.sin(step * 3.1) + vol * 0.012);
  glowCircle(ctx, 0, 0, coreR * 1.55, hud, 0.22 + 0.1 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  // Tinte táctico sobre la carátula
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.clip();
  ctx.fillStyle = withAlpha(hud, 0.1);
  ctx.fillRect(-coreR, -coreR, coreR * 2, coreR * 2);
  ctx.strokeStyle = withAlpha(hud, 0.75);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.moveTo(0, -coreR);
  ctx.lineTo(0, coreR);
  ctx.moveTo(-coreR, 0);
  ctx.lineTo(coreR, 0);
  ctx.stroke();
  ctx.strokeStyle = withAlpha('#ffffff', 0.65);
  ctx.lineWidth = r * 0.012;
  ctx.beginPath();
  ctx.arc(0, 0, coreR * 0.55, 0, TAU);
  ctx.stroke();
  ctx.restore();

  // Barrido de radar giratorio
  ctx.save();
  ctx.rotate(step * 0.95);
  ctx.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 14; s++) {
    const a = -s * 0.046;
    ctx.fillStyle = withAlpha(hud, 0.12 * (1 - s / 14) + 0.01);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 0.96, a - 0.046, a);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = withAlpha('#bbf7d0', 0.85);
  ctx.lineWidth = r * 0.016;
  ctx.shadowColor = hud;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 0.96, 0);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.restore();

  // Blips con retícula de objetivo
  for (let i = 0; i < 6; i++) {
    const a = prand(i + 21) * TAU + Math.sin(step * 0.35 + i) * 0.1;
    const d = r * (0.6 + 0.33 * prand(i + 50));
    const bx = Math.cos(a) * d;
    const by = Math.sin(a) * d;
    const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(step * 2.2 + i * 1.9), 2);
    glowCircle(ctx, bx, by, r * 0.07, hud, 0.7 * tw);
    ctx.fillStyle = withAlpha('#dcfce7', tw);
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.018, 0, TAU);
    ctx.fill();
    if (i % 2 === 0) {
      const bs = r * 0.055 + r * 0.012 * Math.sin(step * 2 + i);
      ctx.strokeStyle = withAlpha(hud, 0.45 + 0.4 * tw);
      ctx.lineWidth = r * 0.01;
      ctx.strokeRect(bx - bs, by - bs, bs * 2, bs * 2);
    }
    const p = (step * 0.4 + i / 6) % 1;
    ctx.strokeStyle = withAlpha(hud, (1 - p) * 0.45);
    ctx.lineWidth = r * 0.008;
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.03 + p * r * 0.1, 0, TAU);
    ctx.stroke();
  }

  // Línea de escaneo vertical
  const scanY = ((step * 0.3) % 1) * r * 1.9 - r * 0.95;
  const scan = ctx.createLinearGradient(0, scanY - r * 0.08, 0, scanY);
  scan.addColorStop(0, withAlpha(hud, 0));
  scan.addColorStop(1, withAlpha(hud, 0.22));
  ctx.fillStyle = scan;
  ctx.fillRect(-r, scanY - r * 0.08, r * 2, r * 0.08);

  ctx.restore();

  // Aro exterior con marcas
  ctx.save();
  ctx.rotate(-step * 0.12);
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48;
    const long = i % 4 === 0;
    ctx.strokeStyle = withAlpha(hud, long ? 0.85 : 0.35);
    ctx.lineWidth = long ? r * 0.014 : r * 0.008;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.965, Math.sin(a) * r * 0.965);
    ctx.lineTo(Math.cos(a) * r * (long ? 0.91 : 0.935), Math.sin(a) * r * (long ? 0.91 : 0.935));
    ctx.stroke();
  }
  ctx.restore();

  // Corchetes de esquina
  ctx.strokeStyle = withAlpha('#bbf7d0', 0.75);
  ctx.lineWidth = r * 0.02;
  const bx0 = r * 0.78;
  const bl = r * 0.12;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(sx * bx0 - sx * bl, sy * bx0);
    ctx.lineTo(sx * bx0, sy * bx0);
    ctx.lineTo(sx * bx0, sy * bx0 - sy * bl);
    ctx.stroke();
  });

  // Lecturas HUD
  ctx.font = `700 ${Math.round(r * 0.065)}px monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = withAlpha('#bbf7d0', 0.9);
  ctx.textAlign = 'left';
  ctx.fillText('TGT LOCK', -r * 0.74, -r * 0.63);
  ctx.textAlign = 'right';
  ctx.fillStyle = withAlpha(hud, 0.85);
  ctx.fillText(`SCAN ${Math.round(88 + 10 * pulse)}%`, r * 0.72, -r * 0.63);
  ctx.textAlign = 'left';
  ctx.font = `700 ${Math.round(r * 0.052)}px monospace`;
  ctx.fillStyle = withAlpha(hud, 0.75);
  ctx.fillText('AZ 042', -r * 0.72, r * 0.66);
  ctx.textAlign = 'right';
  ctx.fillText('RNG 7.2', r * 0.72, r * 0.66);

  ctx.restore();
};

/* 44. ECLIPSE — Sol coronado con la carátula como disco lunar y anillo de diamante orbitando. */
export const renderCoverEclipse: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.1) + vol * 0.2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.18, '#fb923c', 0.3 + 0.1 * pulse);
  ctx.restore();

  // Espacio profundo
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.clip();
  const bg = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, r);
  bg.addColorStop(0, '#27132e');
  bg.addColorStop(0.55, '#0b0820');
  bg.addColorStop(1, '#010109');
  ctx.fillStyle = bg;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // Estrellas
  for (let i = 0; i < 55; i++) {
    const a = prand(i + 7) * TAU;
    const d = Math.sqrt(prand(i + 50)) * r * 0.96;
    const tw = 0.3 + 0.6 * Math.abs(Math.sin(step * 1.9 + i * 1.7));
    ctx.fillStyle = `rgba(254,243,199,${tw})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.006 + 0.009 * prand(i + 100)), 0, TAU);
    ctx.fill();
  }

  const coreR = r * (0.36 + 0.01 * Math.sin(step * 2.1) + vol * 0.01);

  // Corona solar: rayos radiales
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.rotate(step * 0.06);
  const rays = 90;
  for (let i = 0; i < rays; i++) {
    const a = (i * TAU) / rays;
    const flick = 0.55 + 0.45 * Math.sin(step * 2.8 + i * 1.9);
    const len = r * (0.04 + 0.13 * prand(i + 9) + 0.05 * flick);
    const inner = coreR * 1.03;
    const outer = inner + len;
    const g = ctx.createLinearGradient(Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * outer, Math.sin(a) * outer);
    g.addColorStop(0, 'rgba(255,237,213,0.85)');
    g.addColorStop(0.35, withAlpha(i % 3 === 0 ? '#fb923c' : '#fde68a', 0.55));
    g.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = r * (0.014 + 0.012 * prand(i + 30));
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.stroke();
  }
  ctx.restore();

  // Llamaradas / prominencias solares
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const base = i * 1.31 + 0.5 + Math.sin(step * 0.4 + i) * 0.12;
    const flick = 0.6 + 0.4 * Math.abs(Math.sin(step * 2.3 + i * 1.6));
    const rad = coreR * (1.11 + 0.03 * Math.sin(step * 1.7 + i));
    ctx.strokeStyle = withAlpha(i % 2 ? '#fb923c' : '#fde047', 0.75 * flick);
    ctx.lineWidth = r * 0.035;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, rad, base - 0.15, base + 0.15);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = withAlpha('#fff7ed', 0.65 * flick);
    ctx.beginPath();
    ctx.arc(Math.cos(base) * rad, Math.sin(base) * rad, r * 0.022, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Anillo de fuego exterior
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) {
    ctx.strokeStyle = withAlpha('#fdba74', 0.32 - k * 0.12);
    ctx.lineWidth = r * (0.07 + k * 0.045);
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * (0.04 + k * 0.03), 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Disco lunar: carátula
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  // Oscurecimiento hacia el borde para efecto eclipse
  ctx.save();
  const occ = ctx.createRadialGradient(0, 0, coreR * 0.4, 0, 0, coreR);
  occ.addColorStop(0, 'rgba(0,0,0,0)');
  occ.addColorStop(0.72, 'rgba(0,0,0,0.12)');
  occ.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = occ;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Borde incandescente
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = r * 0.03;
  ctx.shadowColor = '#fb923c';
  ctx.shadowBlur = 22 + 12 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.004, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#fdba74', 0.95);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.028, 0, TAU);
  ctx.stroke();

  // Segundo resplandor
  ctx.strokeStyle = withAlpha('#fef3c7', 0.55);
  ctx.lineWidth = r * 0.012;
  ctx.beginPath();
  ctx.arc(0, 0, coreR - r * 0.04, Math.PI * 1.05, Math.PI * 1.4);
  ctx.stroke();

  // Anillo de diamante
  const da = -Math.PI * 0.72 + Math.sin(step * 0.55) * 0.35;
  const dd = coreR + r * 0.075;
  const dx = Math.cos(da) * dd;
  const dy = Math.sin(da) * dd;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, dx, dy, r * 0.26, '#fef3c7', 0.85 + 0.1 * pulse);
  ctx.strokeStyle = 'rgba(255,247,237,0.9)';
  ctx.lineWidth = r * 0.02;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(dx - Math.cos(da) * r * 0.24, dy - Math.sin(da) * r * 0.24);
  ctx.lineTo(dx + Math.cos(da) * r * 0.24, dy + Math.sin(da) * r * 0.24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(dx + Math.sin(da) * r * 0.13, dy - Math.cos(da) * r * 0.13);
  ctx.lineTo(dx - Math.sin(da) * r * 0.13, dy + Math.cos(da) * r * 0.13);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(dx, dy, r * 0.045, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Diamante secundario tenue
  const da2 = da + Math.PI * 0.9;
  const dx2 = Math.cos(da2) * (coreR + r * 0.05);
  const dy2 = Math.sin(da2) * (coreR + r * 0.05);
  const tw2 = 0.3 + 0.5 * Math.abs(Math.sin(step * 3 + 1));
  glowCircle(ctx, dx2, dy2, r * 0.12, '#fef3c7', 0.6 * tw2);
  ctx.fillStyle = `rgba(255,255,255,${tw2})`;
  ctx.beginPath();
  ctx.arc(dx2, dy2, r * 0.025, 0, TAU);
  ctx.fill();

  ctx.restore();
  ctx.restore();
};

/* 45. STEALTH HEX — Coraza hexagonal blindada que se entreabre y revela la carátula en el núcleo. */
export const renderCoverStealthHex: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3.2) + vol * 0.3;
  const neon = colors.primary || '#22d3ee';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.14, neon, 0.24 + 0.1 * pulse);
  ctx.restore();

  // Núcleo energético bajo las placas
  const under = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  under.addColorStop(0, '#0e7490');
  under.addColorStop(0.55, '#0c2a3f');
  under.addColorStop(1, '#02060d');
  ctx.fillStyle = under;
  hexPath(ctx, 0, 0, r * 0.99, 0);
  ctx.fill();
  ctx.strokeStyle = withAlpha(neon, 0.6 + 0.3 * pulse);
  ctx.lineWidth = r * 0.025;
  ctx.shadowColor = neon;
  ctx.shadowBlur = 16;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Carátula recortada en hexágono
  const coreHex = r * 0.6;
  ctx.save();
  hexPath(ctx, 0, 0, coreHex, 0);
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, -coreHex, -coreHex, coreHex * 2, coreHex * 2, colors);
  // Tinte frío y línea de escaneo
  ctx.fillStyle = withAlpha(neon, 0.12);
  ctx.fillRect(-coreHex, -coreHex, coreHex * 2, coreHex * 2);
  const sy = ((step * 0.35) % 1) * coreHex * 2 - coreHex;
  ctx.fillStyle = withAlpha('#ffffff', 0.3);
  ctx.fillRect(-coreHex, sy, coreHex * 2, r * 0.022);
  ctx.restore();

  // Marco interior luminoso
  hexPath(ctx, 0, 0, coreHex, 0);
  ctx.strokeStyle = withAlpha('#e0f2fe', 0.9);
  ctx.lineWidth = r * 0.022;
  ctx.shadowColor = neon;
  ctx.shadowBlur = 14 + 8 * pulse;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Seis placas de armadura que respiran y rotan levemente
  const outerR = r * 0.985;
  const innerR = r * 0.635;
  const plateRot = Math.sin(step * 1.4) * 0.05 + step * 0.08;
  for (let i = 0; i < 6; i++) {
    const a0 = i * (TAU / 6) + plateRot;
    const a1 = a0 + TAU / 6;
    const mid = (a0 + a1) / 2;
    const open = r * (0.015 + 0.02 * (0.5 + 0.5 * Math.sin(step * 1.8 + i * 1.1)) + vol * 0.015);
    const gap = 0.055;
    const o0: [number, number] = [Math.cos(a0 + gap) * outerR, Math.sin(a0 + gap) * outerR];
    const o1: [number, number] = [Math.cos(a1 - gap) * outerR, Math.sin(a1 - gap) * outerR];
    const midOuterR = outerR * 0.93 + open * 0.4;
    const om: [number, number] = [Math.cos(mid) * midOuterR, Math.sin(mid) * midOuterR];
    const i0: [number, number] = [Math.cos(a0 + gap * 1.25) * innerR, Math.sin(a0 + gap * 1.25) * innerR];
    const i1: [number, number] = [Math.cos(a1 - gap * 1.25) * innerR, Math.sin(a1 - gap * 1.25) * innerR];
    const im: [number, number] = [Math.cos(mid) * (innerR + open * 0.5), Math.sin(mid) * (innerR + open * 0.5)];

    ctx.save();
    const grad = ctx.createLinearGradient(om[0], om[1], im[0], im[1]);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.35, '#1e293b');
    grad.addColorStop(0.8, '#0b1220');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = r * 0.02;
    polygonPath(ctx, [o0, om, o1, i1, im, i0]);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Bisel exterior
    ctx.strokeStyle = 'rgba(148,163,184,0.6)';
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    ctx.moveTo(o0[0], o0[1]);
    ctx.lineTo(om[0], om[1]);
    ctx.lineTo(o1[0], o1[1]);
    ctx.stroke();

    // Junta interior neón
    ctx.strokeStyle = withAlpha(neon, 0.65 + 0.35 * pulse);
    ctx.lineWidth = r * 0.018;
    ctx.shadowColor = neon;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(i0[0], i0[1]);
    ctx.lineTo(im[0], im[1]);
    ctx.lineTo(i1[0], i1[1]);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Línea de panel central
    ctx.strokeStyle = 'rgba(2,6,23,0.7)';
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.moveTo(om[0], om[1]);
    ctx.lineTo(im[0], im[1]);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = r * 0.008;
    ctx.beginPath();
    ctx.moveTo(om[0] - r * 0.008, om[1] + r * 0.008);
    ctx.lineTo(im[0] - r * 0.008, im[1] + r * 0.008);
    ctx.stroke();

    // Remaches y luz de estado
    ctx.fillStyle = 'rgba(203,213,225,0.8)';
    ctx.beginPath();
    ctx.arc(o0[0] * 0.93 + i0[0] * 0.07, o0[1] * 0.93 + i0[1] * 0.07, r * 0.015, 0, TAU);
    ctx.fill();
    ctx.fillStyle = withAlpha(i % 2 ? colors.accent || '#f43f5e' : neon, 0.55 + 0.45 * Math.abs(Math.sin(step * 2.6 + i * 1.5)));
    ctx.beginPath();
    ctx.arc(om[0] * 0.82 + im[0] * 0.18 + Math.cos(mid + Math.PI / 2) * r * 0.07, om[1] * 0.82 + im[1] * 0.18 + Math.sin(mid + Math.PI / 2) * r * 0.07, r * 0.02, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Aro de escaneo exterior
  ctx.save();
  ctx.rotate(-step * 0.35);
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.12;
    ctx.strokeStyle = withAlpha(neon, 0.65);
    ctx.lineWidth = r * 0.016;
    ctx.setLineDash([r * 0.09, r * 0.11]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.99, a, a + TAU / 6 - 0.24);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // Chispas de energía en las juntas
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const a = i * (TAU / 6) + plateRot - 0.02;
    const tw = Math.pow(0.5 + 0.5 * Math.sin(step * 3.4 + i * 1.8), 3);
    const sx = Math.cos(a) * r * 0.78;
    const sy = Math.sin(a) * r * 0.78;
    glowCircle(ctx, sx, sy, r * 0.1, '#ffffff', 0.7 * tw);
    ctx.fillStyle = `rgba(224,242,254,${0.85 * tw})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.02, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
};

/* 46. FLOR DE VIDA — Geometría sagrada de círculos entrelazados girando alrededor de la carátula. */
export const renderCoverFlowerOfLife: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.5) + vol * 0.25;
  const palette = [colors.primary, colors.secondary, colors.accent || '#f472b6', '#fde68a', '#a5f3fc', '#ffffff'];

  // Fondo sagrado
  const bg = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  bg.addColorStop(0, '#1e1b4b');
  bg.addColorStop(0.55, '#0b0a20');
  bg.addColorStop(1, '#010108');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.1, colors.secondary, 0.24);
  ctx.restore();

  // Retícula Flor de Vida
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  const s = r * 0.265;
  ctx.rotate(step * 0.16);
  const centers: Array<{ x: number; y: number; d: number }> = [];
  for (let q = -4; q <= 4; q++) {
    for (let rr = -4; rr <= 4; rr++) {
      const x = s * (q + rr / 2);
      const y = s * (rr * Math.sqrt(3) / 2);
      const d = Math.hypot(x, y);
      if (d <= s * 2.08) centers.push({ x, y, d });
    }
  }
  // Relleno tenue de pétalos
  centers.forEach((c, idx) => {
    if (c.d < 0.01) return;
    const col = palette[(idx + Math.floor(c.d / (s * 0.6))) % palette.length];
    const breathe = 0.06 + 0.06 * Math.max(0, Math.sin(step * 2.2 - c.d / s * 1.2 + idx * 0.2));
    ctx.fillStyle = withAlpha(col, breathe);
    ctx.beginPath();
    ctx.arc(c.x, c.y, s, 0, TAU);
    ctx.fill();
  });
  centers.forEach((c, idx) => {
    const col = palette[(idx + Math.floor(c.d / (s * 0.6))) % palette.length];
    const tw = 0.42 + 0.3 * Math.abs(Math.sin(step * 2.4 - c.d * 1.4 + idx * 0.35));
    ctx.strokeStyle = withAlpha(col, c.d < 0.01 ? 0.85 : tw);
    ctx.lineWidth = r * (c.d < 0.01 ? 0.018 : 0.013);
    ctx.beginPath();
    ctx.arc(c.x, c.y, s, 0, TAU);
    ctx.stroke();
  });
  ctx.restore();

  // Anillos exteriores
  ctx.strokeStyle = withAlpha('#fde68a', 0.65);
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.stroke();
  ctx.save();
  ctx.rotate(-step * 0.4);
  ctx.strokeStyle = withAlpha(colors.primary, 0.55);
  ctx.lineWidth = r * 0.02;
  ctx.setLineDash([r * 0.03, r * 0.08]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.895, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Doce puntos dorados en órbita
  for (let i = 0; i < 12; i++) {
    const a = step * 0.45 + (i * TAU) / 12;
    const d = r * 0.84;
    const px = Math.cos(a) * d;
    const py = Math.sin(a) * d;
    const tw = 0.5 + 0.5 * Math.abs(Math.sin(step * 2.8 + i));
    glowCircle(ctx, px, py, r * 0.075, '#fde68a', 0.75 * tw);
    ctx.fillStyle = withAlpha('#fffbeb', 0.9);
    ctx.beginPath();
    ctx.arc(px, py, r * 0.02, 0, TAU);
    ctx.fill();
  }

  // Círculo central: carátula
  const coreR = r * (0.3 + 0.01 * Math.sin(step * 2.5) + vol * 0.015);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, coreR * 1.7, '#fde68a', 0.34 + 0.14 * pulse);
  ctx.restore();
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);

  // Aro sagrado doble
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = r * 0.026;
  ctx.shadowColor = '#fbbf24';
  ctx.shadowBlur = 16 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.004, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = withAlpha('#fde68a', 0.85);
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.arc(0, 0, coreR + r * 0.036, 0, TAU);
  ctx.stroke();
  ctx.save();
  ctx.rotate(step * 0.55);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    ctx.fillStyle = withAlpha('#ffffff', 0.8);
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (coreR + r * 0.036), Math.sin(a) * (coreR + r * 0.036), r * 0.012, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
};

/* 47. TESERACTO — Hipercubo 4D girando en proyección alrededor de la carátula. */
export const renderCoverTesseract: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 3) + vol * 0.25;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.16, colors.primary, 0.26 + 0.1 * pulse);
  glowCircle(ctx, 0, 0, r * 0.8, colors.secondary, 0.18);
  ctx.restore();

  // Fondo
  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#1e1b4b');
  bg.addColorStop(0.6, '#0a0a1c');
  bg.addColorStop(1, '#010106');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  // Carátula central
  const coreR = r * (0.32 + 0.01 * Math.sin(step * 3) + vol * 0.012);
  glowCircle(ctx, 0, 0, coreR * 1.6, colors.primary, 0.34 + 0.14 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.022;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Proyección 4D -> 2D
  const a = step * 0.5;
  const b = step * 0.34;
  const c = step * 0.21;
  const ca = Math.cos(a), sa = Math.sin(a);
  const cb = Math.cos(b), sb = Math.sin(b);
  const cc = Math.cos(c), sc = Math.sin(c);

  interface P4 { px: number; py: number; outer: boolean; z: number }
  const pts: P4[] = [];
  for (let m = 0; m < 16; m++) {
    const x = (m & 1) ? 1 : -1;
    const y = (m & 2) ? 1 : -1;
    const z = (m & 4) ? 1 : -1;
    const w = (m & 8) ? 1 : -1;
    const x1 = x * ca - w * sa;
    const w1 = x * sa + w * ca;
    const y1 = y * cb - w1 * sb;
    const w2 = y * sb + w1 * cb;
    const x2 = x1 * cc - y1 * sc;
    const y2 = x1 * sc + y1 * cc;
    const persp = 2.75 / (2.75 - z * 0.55 - w2 * 0.42);
    pts.push({
      px: x2 * persp * r * 0.66,
      py: y2 * persp * r * 0.66,
      outer: (m & 8) !== 0,
      z: z + w2 * 0.7
    });
  }

  // Aristas del teseracto
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    for (let bit = 0; bit < 4; bit++) {
      const j = i ^ (1 << bit);
      if (j <= i) continue;
      const p = pts[i];
      const q = pts[j];
      const edgeCol = bit === 3 ? '#f0abfc' : bit === 2 ? colors.primary : '#a5f3fc';
      const g = ctx.createLinearGradient(p.px, p.py, q.px, q.py);
      g.addColorStop(0, withAlpha(edgeCol, 0.85));
      g.addColorStop(0.5, withAlpha('#ffffff', 0.7));
      g.addColorStop(1, withAlpha(edgeCol, 0.85));
      ctx.strokeStyle = g;
      ctx.lineWidth = r * (bit === 3 ? 0.018 : 0.024);
      ctx.shadowColor = edgeCol;
      ctx.shadowBlur = 8 + 6 * pulse;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(q.px, q.py);
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;

  // Vértices luminosos
  pts.forEach((p, i) => {
    const tw = 0.55 + 0.45 * Math.abs(Math.sin(step * 2.8 + i * 1.1));
    glowCircle(ctx, p.px, p.py, r * 0.075, p.outer ? '#f0abfc' : '#67e8f9', 0.8 * tw);
    ctx.fillStyle = withAlpha('#ffffff', 0.75 + 0.25 * tw);
    ctx.beginPath();
    ctx.arc(p.px, p.py, r * (p.outer ? 0.028 : 0.022), 0, TAU);
    ctx.fill();
  });
  ctx.restore();

  // Anillo orbital exterior
  ctx.save();
  ctx.rotate(-step * 0.3);
  ctx.strokeStyle = withAlpha(colors.accent || '#f472b6', 0.45);
  ctx.lineWidth = r * 0.016;
  ctx.setLineDash([r * 0.05, r * 0.06]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.95, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    const oa = (i * TAU) / 4;
    glowCircle(ctx, Math.cos(oa) * r * 0.95, Math.sin(oa) * r * 0.95, r * 0.07, '#ffffff', 0.7);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.cos(oa) * r * 0.95, Math.sin(oa) * r * 0.95, r * 0.018, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
};

/* 48. ESPIRAL — Vórtice de brazos espirales y materia cayendo hacia la carátula. */
export const renderCoverSpiral: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.6) + vol * 0.25;

  // Fondo vórtice
  const bg = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#3b0764');
  bg.addColorStop(0.5, '#140a33');
  bg.addColorStop(1, '#02010a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.15, colors.secondary, 0.3);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, TAU);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';

  // Brazos espirales
  const armPalette = [colors.primary, colors.secondary, colors.accent || '#f472b6', '#fde68a', '#a5f3fc'];
  const arms = 5;
  for (let arm = 0; arm < arms; arm++) {
    const col = armPalette[arm % armPalette.length];
    ctx.strokeStyle = withAlpha(col, 0.6);
    ctx.lineWidth = r * 0.03;
    ctx.lineCap = 'round';
    ctx.shadowColor = col;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let s = 0; s <= 30; s++) {
      const t = s / 30;
      const a = arm * (TAU / arms) + t * 4.2 + step * 0.65;
      const d = r * (0.4 + t * 0.6);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Partículas a lo largo del brazo
    for (let j = 0; j < 12; j++) {
      const t = (j / 12 + step * 0.11) % 1;
      const a = arm * (TAU / arms) + t * 4.2 + step * 0.65;
      const d = r * (0.4 + t * 0.6);
      const size = r * (0.018 + 0.026 * t);
      ctx.fillStyle = withAlpha(col, (0.3 + 0.65 * t) * (0.7 + 0.3 * Math.sin(step * 4 + j)));
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, size, 0, TAU);
      ctx.fill();
    }
  }

  // Estrellas fugaces cayendo en espiral
  for (let k = 0; k < 7; k++) {
    const p = (step * 0.34 + k / 7) % 1;
    const ang = k * 1.7 + p * 4.6;
    const d = r * (0.98 - p * 0.5);
    const x = Math.cos(ang) * d;
    const y = Math.sin(ang) * d;
    ctx.strokeStyle = withAlpha(k % 2 ? '#fde68a' : '#ffffff', (1 - p) * 0.85);
    ctx.lineWidth = r * 0.018 * (1 - p * 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(Math.cos(ang + 0.16) * (d - r * 0.13), Math.sin(ang + 0.16) * (d - r * 0.13));
    ctx.stroke();
  }
  ctx.restore();

  // Anillos de perspectiva
  for (let k = 0; k < 3; k++) {
    ctx.save();
    ctx.rotate(-0.3 + k * 0.3 + Math.sin(step * 0.4 + k) * 0.1);
    ctx.strokeStyle = withAlpha(k % 2 ? colors.primary : colors.accent || '#f472b6', 0.28);
    ctx.lineWidth = r * 0.014;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * (0.92 - k * 0.1), r * (0.42 - k * 0.06), 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Ojo del vórtice: carátula
  const coreR = r * (0.335 + 0.01 * Math.sin(step * 2.6) + vol * 0.012);
  glowCircle(ctx, 0, 0, coreR * 1.65, colors.primary, 0.34 + 0.15 * pulse);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coreR, colors);
  ctx.strokeStyle = '#f5f3ff';
  ctx.lineWidth = r * 0.028;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 18 + 10 * pulse;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Aro segmentado giratorio
  ctx.save();
  ctx.rotate(step * 0.8);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    ctx.strokeStyle = withAlpha(armPalette[i], 0.85);
    ctx.lineWidth = r * 0.02;
    ctx.beginPath();
    ctx.arc(0, 0, coreR + r * 0.032, a, a + 0.75);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
};

/* 49. CRISTAL COVER — Gema tallada que encierra la carátula con facetas, destellos y luz refractada. */
export const renderCoverCrystalCover: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.5 + 0.5 * Math.sin(step * 2.8) + vol * 0.25;

  // Resplandor prismático de fondo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowCircle(ctx, 0, 0, r * 1.18, colors.primary, 0.28 + 0.1 * pulse);
  glowCircle(ctx, 0, 0, r * 0.9, '#f0abfc', 0.16);
  // Haces de luz refractada
  ctx.save();
  ctx.rotate(step * 0.1);
  const rayCols = ['#f472b6', '#fbbf24', '#4ade80', '#22d3ee', '#818cf8'];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.25;
    const spread = 0.16 + 0.04 * Math.sin(step * 1.6 + i);
    const g = ctx.createLinearGradient(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12);
    g.addColorStop(0, withAlpha(rayCols[i], 0.3));
    g.addColorStop(1, withAlpha(rayCols[i], 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.07) * r * 0.25, Math.sin(a - 0.07) * r * 0.25);
    ctx.lineTo(Math.cos(a - spread) * r * 1.12, Math.sin(a - spread) * r * 1.12);
    ctx.lineTo(Math.cos(a + spread) * r * 1.12, Math.sin(a + spread) * r * 1.12);
    ctx.lineTo(Math.cos(a + 0.07) * r * 0.25, Math.sin(a + 0.07) * r * 0.25);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Gema tallada flotante
  const sway = Math.sin(step * 0.75) * 0.05;
  const squeeze = 0.92 + 0.08 * Math.cos(step * 0.9);
  const bob = Math.sin(step * 1.1) * r * 0.015;

  // Pequeñas gemas en órbita
  ctx.save();
  ctx.rotate(step * 0.35);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + 0.3;
    const gx = Math.cos(a) * r * 0.95;
    const gy = Math.sin(a) * r * 0.95;
    const tw = 0.55 + 0.45 * Math.abs(Math.sin(step * 2.6 + i * 1.7));
    glowCircle(ctx, gx, gy, r * 0.09, rayCols[i], 0.7 * tw);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(step * 0.8 + i);
    ctx.fillStyle = withAlpha('#ffffff', 0.85);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.05);
    ctx.lineTo(r * 0.035, 0);
    ctx.lineTo(0, r * 0.05);
    ctx.lineTo(-r * 0.035, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = withAlpha(rayCols[i], 0.9);
    ctx.lineWidth = r * 0.01;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(sway);
  ctx.scale(squeeze, 1);

  // Silueta de diamante brillante
  const topY = -r * 0.66;
  const girdleY = -r * 0.2;
  const tipY = r * 0.88;
  const halfTop = r * 0.4;
  const halfGirdle = r * 0.74;
  const gem: Array<[number, number]> = [
    [-halfTop, topY],
    [halfTop, topY],
    [halfGirdle, girdleY],
    [0, tipY],
    [-halfGirdle, girdleY]
  ];

  // Sombra de la gema
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = r * 0.05;
  polygonPath(ctx, gem);
  ctx.fillStyle = '#0b1020';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Interior de la gema: carátula
  ctx.save();
  polygonPath(ctx, gem);
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, -halfGirdle, topY, halfGirdle * 2, tipY - topY, colors);

  // Facetas del coronamiento
  const crownSplits = [-0.37, 0, 0.37, 0.74];
  const topSplits = [-0.4, -0.13, 0.13, 0.4];
  for (let i = 0; i < 3; i++) {
    polygonPath(ctx, [
      [topSplits[i] * r, topY],
      [topSplits[i + 1] * r, topY],
      [crownSplits[i + 1] * r, girdleY],
      [crownSplits[i] * r, girdleY]
    ]);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(186,230,253,0.14)';
    ctx.fill();
  }
  // Facetas laterales del coronamiento
  polygonPath(ctx, [[-halfGirdle * r, girdleY], [-0.37 * r, girdleY], [topSplits[0] * r, topY], [-halfTop * r, topY]]);
  ctx.fillStyle = 'rgba(244,114,182,0.18)';
  ctx.fill();
  polygonPath(ctx, [[halfGirdle * r, girdleY], [0.37 * r, girdleY], [topSplits[3] * r, topY], [halfTop * r, topY]]);
  ctx.fillStyle = 'rgba(103,232,249,0.2)';
  ctx.fill();

  // Facetas del pabellón
  for (let i = 0; i < 4; i++) {
    polygonPath(ctx, [
      [crownSplits[i] * r, girdleY],
      [crownSplits[i + 1] * r, girdleY],
      [0, tipY]
    ]);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(129,140,248,0.2)';
    ctx.fill();
  }
  // Destello superior
  const sheen = ctx.createLinearGradient(-halfGirdle, topY, halfGirdle, tipY);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.7, 'rgba(192,132,252,0.15)');
  sheen.addColorStop(1, 'rgba(56,189,248,0.2)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-r, topY, r * 2, tipY - topY);

  // Línea de barrido de brillo
  const sheenX = ((step * 0.35) % 1) * 3 * r - 1.5 * r;
  const sweep = ctx.createLinearGradient(sheenX - r * 0.15, 0, sheenX + r * 0.15, 0);
  sweep.addColorStop(0, 'rgba(255,255,255,0)');
  sweep.addColorStop(0.5, 'rgba(255,255,255,0.42)');
  sweep.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sweep;
  ctx.fillRect(-r, topY, r * 2, tipY - topY);
  ctx.restore();

  // Aristas de la gema
  ctx.strokeStyle = withAlpha('#ffffff', 0.82);
  ctx.lineWidth = r * 0.014;
  ctx.lineJoin = 'round';
  const edges: Array<Array<[number, number]>> = [
    [[-halfTop, topY], [halfTop, topY]],
    [[-halfGirdle, girdleY], [halfGirdle, girdleY]],
    [[-halfTop, topY], [-halfGirdle, girdleY]],
    [[halfTop, topY], [halfGirdle, girdleY]],
    [[-halfGirdle, girdleY], [0, tipY]],
    [[halfGirdle, girdleY], [0, tipY]]
  ];
  for (let i = 0; i < 3; i++) {
    edges.push([[topSplits[i] * r, topY], [topSplits[i + 1] * r, topY]]);
  }
  for (let i = 0; i < 3; i++) {
    edges.push([[topSplits[i] * r, topY], [crownSplits[i] * r, girdleY]]);
    edges.push([[topSplits[i + 1] * r, topY], [crownSplits[i + 1] * r, girdleY]]);
  }
  for (let i = 0; i < 4; i++) {
    edges.push([[crownSplits[i] * r, girdleY], [crownSplits[i + 1] * r, girdleY]]);
    edges.push([[crownSplits[i] * r, girdleY], [0, tipY]]);
  }
  ctx.save();
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 10;
  edges.forEach(([p, q]) => {
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  });
  ctx.restore();

  // Contorno luminoso
  polygonPath(ctx, gem);
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = r * 0.026;
  ctx.shadowColor = colors.primary;
  ctx.shadowBlur = 14 + 10 * pulse;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.restore();

  // Destellos en los vértices
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sparkles: Array<[number, number]> = [
    [-halfTop * 0.95, topY + bob],
    [halfTop * 0.95, topY + bob],
    [-halfGirdle * 0.98 * squeeze, girdleY + bob],
    [halfGirdle * 0.98 * squeeze, girdleY + bob],
    [0, tipY + bob]
  ];
  sparkles.forEach(([sx, sy], i) => {
    const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(step * 2.5 + i * 1.6), 2);
    const len = r * (0.05 + 0.04 * tw);
    glowCircle(ctx, sx, sy, r * 0.13, '#ffffff', 0.55 * tw);
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * tw})`;
    ctx.lineWidth = r * 0.015;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - len, sy);
    ctx.lineTo(sx + len, sy);
    ctx.moveTo(sx, sy - len);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();
  });

  // Gran destello superior
  const fa = -Math.PI * 0.72 + Math.sin(step * 0.5) * 0.25;
  const fx = Math.cos(fa) * r * 0.62;
  const fy = Math.sin(fa) * r * 0.62 - r * 0.1;
  const ftw = 0.5 + 0.5 * Math.abs(Math.sin(step * 2.2));
  glowCircle(ctx, fx, fy, r * 0.2, '#ffffff', 0.75 * ftw);
  ctx.strokeStyle = `rgba(255,255,255,${0.9 * ftw})`;
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.moveTo(fx - r * 0.18, fy);
  ctx.lineTo(fx + r * 0.18, fy);
  ctx.moveTo(fx, fy - r * 0.18);
  ctx.lineTo(fx, fy + r * 0.18);
  ctx.stroke();
  ctx.fillStyle = `rgba(255,255,255,${ftw})`;
  ctx.beginPath();
  ctx.arc(fx, fy, r * 0.03, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.restore();
};
