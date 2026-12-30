// Set 4 (57-64): estilos artísticos, arquitectónicos y objetos con la carátula integrada.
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
// 57. VITRAL GÓTICO (rosetón de vidrieras con la carátula en el centro)
// ============================================================================
export const renderCoverStainedGlass: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.16, '#fbbf24', 0.34);

  // Muro de piedra
  const outerR = r * 0.99;
  const wall = ctx.createRadialGradient(-outerR * 0.3, -outerR * 0.3, outerR * 0.2, 0, 0, outerR);
  wall.addColorStop(0, '#78716c');
  wall.addColorStop(0.6, '#44403c');
  wall.addColorStop(1, '#1c1917');
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, TAU);
  ctx.fill();

  const glassR = r * 0.86;
  const innerR = r * 0.55;
  const wedges = 12;
  const jewelColors = ['#dc2626', '#2563eb', '#f59e0b', '#7c3aed', '#059669', '#db2777', '#0891b2', '#ea580c'];

  // Luz que atraviesa la vidriera
  const light = ctx.createRadialGradient(0, 0, innerR, 0, 0, glassR);
  light.addColorStop(0, 'rgba(255, 251, 235, 0.55)');
  light.addColorStop(1, 'rgba(255, 251, 235, 0)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(0, 0, glassR, 0, TAU);
  ctx.fill();

  // Cuñas de vidrio de colores
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges) * TAU - Math.PI / 2 + 0.025;
    const a1 = ((i + 1) / wedges) * TAU - Math.PI / 2 - 0.025;
    const mid = (a0 + a1) / 2;
    const col = jewelColors[i % jewelColors.length];
    const shimmer = 0.72 + 0.28 * Math.abs(Math.sin(step * 1.8 + i * 1.3 + vol));

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, glassR - r * 0.02, a0, a1);
    ctx.arc(0, 0, innerR + r * 0.03, a1, a0, true);
    ctx.closePath();
    const g = ctx.createLinearGradient(
      Math.cos(mid) * innerR,
      Math.sin(mid) * innerR,
      Math.cos(mid) * glassR,
      Math.sin(mid) * glassR
    );
    g.addColorStop(0, withAlpha(col, 0.55 * shimmer));
    g.addColorStop(0.55, withAlpha(col, 0.9 * shimmer));
    g.addColorStop(1, withAlpha('#fff7ed', 0.72 * shimmer));
    ctx.fillStyle = g;
    ctx.fill();

    // Pliegue interior de la vidriera
    ctx.strokeStyle = withAlpha('#ffffff', 0.35);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(mid) * innerR, Math.sin(mid) * innerR);
    ctx.lineTo(Math.cos(mid) * (glassR - r * 0.03), Math.sin(mid) * (glassR - r * 0.03));
    ctx.stroke();

    // Pieza de vidrio secundaria (rombo)
    const dm = glassR * 0.87;
    const dx = Math.cos(mid) * dm;
    const dy = Math.sin(mid) * dm;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(mid + Math.PI / 4);
    ctx.fillStyle = withAlpha(i % 2 === 0 ? '#fef3c7' : jewelColors[(i + 3) % jewelColors.length], 0.85);
    ctx.fillRect(-r * 0.055, -r * 0.055, r * 0.11, r * 0.11);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = r * 0.022;
    ctx.strokeRect(-r * 0.055, -r * 0.055, r * 0.11, r * 0.11);
    ctx.restore();

    ctx.restore();
  }

  // Emplomado oscuro (plomo) de las cuñas
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = r * 0.034;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, glassR, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < wedges; i++) {
    const a = (i / wedges) * TAU - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    ctx.lineTo(Math.cos(a) * glassR, Math.sin(a) * glassR);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, TAU);
  ctx.stroke();

  // Arcos apuntados góticos dentro de cada cuña
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.75)';
  ctx.lineWidth = r * 0.018;
  for (let i = 0; i < wedges; i++) {
    const a = ((i + 0.5) / wedges) * TAU - Math.PI / 2;
    const midR = (innerR + glassR) / 2;
    const tx = Math.cos(a) * (glassR - r * 0.09);
    const ty = Math.sin(a) * (glassR - r * 0.09);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.12) * midR, Math.sin(a - 0.12) * midR);
    ctx.quadraticCurveTo(Math.cos(a - 0.03) * (glassR - r * 0.12), Math.sin(a - 0.03) * (glassR - r * 0.12), tx, ty);
    ctx.quadraticCurveTo(Math.cos(a + 0.03) * (glassR - r * 0.12), Math.sin(a + 0.03) * (glassR - r * 0.12), Math.cos(a + 0.12) * midR, Math.sin(a + 0.12) * midR);
    ctx.stroke();
  }

  // Rosetón central con la carátula
  const coverR = r * 0.44;
  glowCircle(ctx, 0, 0, coverR * 1.65, '#fef3c7', 0.5);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);

  // Marco de piedra y plomo alrededor de la carátula
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = r * 0.055;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.02, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.02, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, coverR - r * 0.01, 0, TAU);
  ctx.stroke();

  // Pequeñas gemas en el perímetro
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU - Math.PI / 2;
    const gx = Math.cos(a) * innerR;
    const gy = Math.sin(a) * innerR;
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(gx, gy, r * 0.028, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Aro de piedra exterior con juntas
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = r * 0.055;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.95, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.lineTo(Math.cos(a) * r * 0.995, Math.sin(a) * r * 0.995);
    ctx.stroke();
  }

  // Rayos de luz cálida
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + step * 0.12;
    const lg = ctx.createLinearGradient(0, 0, Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
    lg.addColorStop(0, 'rgba(254, 243, 199, 0.22)');
    lg.addColorStop(1, 'rgba(254, 243, 199, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.12) * r * 1.25, Math.sin(a - 0.12) * r * 1.25);
    ctx.lineTo(Math.cos(a + 0.12) * r * 1.25, Math.sin(a + 0.12) * r * 1.25);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
};

// ============================================================================
// 58. GRULLA DE ORIGAMI (figura de papel plegado con la carátula en el cuerpo)
// ============================================================================
export const renderCoverOrigamiCrane: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  // Cielo suave
  const sky = ctx.createLinearGradient(0, -r, 0, r);
  sky.addColorStop(0, '#1e1b4b');
  sky.addColorStop(0.55, '#4c1d95');
  sky.addColorStop(1, '#831843');
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  glowCircle(ctx, 0, 0, r * 1.05, '#fbcfe8', 0.3);

  // Lunas y nubes de papel
  ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.beginPath();
  ctx.arc(r * 0.55, -r * 0.56, r * 0.17, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(30, 27, 75, 0.92)';
  ctx.beginPath();
  ctx.arc(r * 0.62, -r * 0.62, r * 0.15, 0, TAU);
  ctx.fill();

  for (let i = 0; i < 14; i++) {
    const x = (prand(i + 4) - 0.5) * r * 1.7;
    const y = (prand(i + 20) - 0.5) * r * 1.6;
    ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.6 * Math.abs(Math.sin(step * 1.6 + i))})`;
    ctx.fillRect(x, y, r * 0.018, r * 0.018);
  }

  ctx.rotate(Math.sin(step * 0.8) * 0.08 + 0.04);
  const flap = Math.sin(step * 1.9) * r * 0.11 * (0.55 + vol * 0.45);

  const paper = (x0: number, y0: number, x1: number, y1: number, light: string, dark: string) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, light);
    g.addColorStop(0.55, '#f8fafc');
    g.addColorStop(1, dark);
    return g;
  };

  // Sombra flotante
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.88, r * 0.62, r * 0.09, 0, 0, TAU);
  ctx.fill();

  // Cola
  ctx.beginPath();
  ctx.moveTo(-r * 0.16, r * 0.12);
  ctx.lineTo(-r * 0.74, r * 0.64);
  ctx.lineTo(-r * 0.52, r * 0.2);
  ctx.closePath();
  ctx.fillStyle = paper(-r * 0.16, r * 0.12, -r * 0.74, r * 0.64, '#fef3c7', '#c4b5fd');
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 27, 75, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Cuello y cabeza
  ctx.beginPath();
  ctx.moveTo(r * 0.16, -r * 0.08);
  ctx.lineTo(r * 0.4, -r * 0.56);
  ctx.lineTo(r * 0.62, -r * 0.6);
  ctx.lineTo(r * 0.5, -r * 0.44);
  ctx.lineTo(r * 0.28, r * 0.06);
  ctx.closePath();
  ctx.fillStyle = paper(r * 0.16, -r * 0.08, r * 0.62, -r * 0.6, '#ffffff', '#e9d5ff');
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 27, 75, 0.35)';
  ctx.stroke();
  // Ojo
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(r * 0.55, -r * 0.545, r * 0.018, 0, TAU);
  ctx.fill();

  // Ala izquierda
  ctx.beginPath();
  ctx.moveTo(-r * 0.24, -r * 0.1);
  ctx.lineTo(-r * 0.99, -r * 0.56 + flap);
  ctx.lineTo(-r * 0.82, r * 0.14 + flap * 0.45);
  ctx.lineTo(-r * 0.26, r * 0.22);
  ctx.closePath();
  const lw = ctx.createLinearGradient(-r * 0.24, -r * 0.1, -r * 0.99, r * 0.14);
  lw.addColorStop(0, '#ffffff');
  lw.addColorStop(0.45, '#f5f3ff');
  lw.addColorStop(0.75, '#ddd6fe');
  lw.addColorStop(1, '#a78bfa');
  ctx.fillStyle = lw;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 27, 75, 0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Pliegues del ala izquierda
  ctx.strokeStyle = 'rgba(109, 40, 217, 0.32)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.26, r * 0.04);
  ctx.lineTo(-r * 0.96, -r * 0.52 + flap);
  ctx.moveTo(-r * 0.3, r * 0.15);
  ctx.lineTo(-r * 0.8, r * 0.1 + flap * 0.45);
  ctx.stroke();

  // Ala derecha
  ctx.beginPath();
  ctx.moveTo(r * 0.24, -r * 0.1);
  ctx.lineTo(r * 0.99, -r * 0.56 + flap);
  ctx.lineTo(r * 0.82, r * 0.14 + flap * 0.45);
  ctx.lineTo(r * 0.26, r * 0.22);
  ctx.closePath();
  const rw = ctx.createLinearGradient(r * 0.24, -r * 0.1, r * 0.99, r * 0.14);
  rw.addColorStop(0, '#fdf4ff');
  rw.addColorStop(0.45, '#fae8ff');
  rw.addColorStop(0.75, '#f0abfc');
  rw.addColorStop(1, '#c084fc');
  ctx.fillStyle = rw;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 27, 75, 0.4)';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(162, 28, 175, 0.3)';
  ctx.beginPath();
  ctx.moveTo(r * 0.26, r * 0.04);
  ctx.lineTo(r * 0.96, -r * 0.52 + flap);
  ctx.moveTo(r * 0.3, r * 0.15);
  ctx.lineTo(r * 0.8, r * 0.1 + flap * 0.45);
  ctx.stroke();

  // Cuerpo: rombo de papel con la carátula
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(r * 0.38, -r * 0.06);
    ctx.lineTo(0, r * 0.44);
    ctx.lineTo(-r * 0.38, -r * 0.06);
    ctx.closePath();
  };
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  bodyPath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.save();
  bodyPath();
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, -r * 0.4, -r * 0.5, r * 0.8, r * 0.96, colors);
  // Brillo de pliegue central
  const fold = ctx.createLinearGradient(-r * 0.38, -r * 0.48, r * 0.38, r * 0.44);
  fold.addColorStop(0, 'rgba(255,255,255,0.35)');
  fold.addColorStop(0.5, 'rgba(255,255,255,0)');
  fold.addColorStop(1, 'rgba(30,27,75,0.35)');
  ctx.fillStyle = fold;
  ctx.fillRect(-r * 0.4, -r * 0.5, r * 0.8, r * 0.96);
  ctx.restore();

  // Marco de papel y línea de pliegue
  bodyPath();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = r * 0.035;
  ctx.stroke();
  bodyPath();
  ctx.strokeStyle = 'rgba(30, 27, 75, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(0, r * 0.4);
  ctx.stroke();
  ctx.setLineDash([]);

  // Grullas pequeñas de papel flotando
  for (let i = 0; i < 3; i++) {
    const a = step * 0.5 + i * 2.1;
    const gx = Math.cos(a) * r * 0.74;
    const gy = Math.sin(a * 1.3) * r * 0.55;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(a);
    ctx.fillStyle = withAlpha(i === 0 ? '#fde68a' : '#fbcfe8', 0.9);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.055);
    ctx.lineTo(r * 0.085, r * 0.035);
    ctx.lineTo(0, r * 0.015);
    ctx.lineTo(-r * 0.085, r * 0.035);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
};

// ============================================================================
// 59. FAROL DE PAPEL (linterna colgante con paneles de la carátula y borla)
// ============================================================================
export const renderCoverPaperLantern: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  // Noche cálida
  const night = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  night.addColorStop(0, 'rgba(120, 53, 15, 0.35)');
  night.addColorStop(0.65, 'rgba(30, 27, 75, 0.55)');
  night.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
  ctx.fillStyle = night;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fill();

  // Farolillos lejanos
  for (let i = 0; i < 8; i++) {
    const lx = (prand(i + 2) - 0.5) * r * 1.7;
    const ly = -r * 0.35 + prand(i + 9) * r * 0.9;
    const tw = 0.25 + 0.6 * Math.abs(Math.sin(step * 1.5 + i * 1.7));
    glowCircle(ctx, lx, ly, r * 0.07, '#fb923c', tw * 0.6);
    ctx.fillStyle = `rgba(254, 215, 170, ${tw})`;
    ctx.beginPath();
    ctx.arc(lx, ly, r * 0.012, 0, TAU);
    ctx.fill();
  }

  glowCircle(ctx, 0, 0, r * 1.14, '#fb923c', 0.38 + vol * 0.14);

  // Todo el farol cuelga y se balancea desde la argolla superior
  ctx.translate(0, -r);
  ctx.rotate(Math.sin(step * 1.15) * 0.07);
  ctx.translate(0, r);

  // Cordón superior
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = r * 0.028;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(0, -r * 0.84);
  ctx.stroke();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.arc(0, -r * 0.97, r * 0.035, 0, TAU);
  ctx.stroke();

  // Cuerpo elíptico del farol
  const bodyRx = r * 0.72;
  const bodyRy = r * 0.78;
  const bodyCy = r * 0.04;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, bodyCy, bodyRx, bodyRy, 0, 0, TAU);
  ctx.clip();

  // Carátula como panel principal
  paintCoverFitted(ctx, img, isLoaded, -bodyRx, bodyCy - bodyRy, bodyRx * 2, bodyRy * 2, colors);

  // Tinte cálido de papel translúcido
  const warm = ctx.createRadialGradient(0, bodyCy, bodyRx * 0.1, 0, bodyCy, bodyRx * 1.05);
  warm.addColorStop(0, 'rgba(254, 215, 170, 0.32)');
  warm.addColorStop(0.55, 'rgba(251, 146, 60, 0.26)');
  warm.addColorStop(1, 'rgba(120, 53, 15, 0.56)');
  ctx.fillStyle = warm;
  ctx.fillRect(-bodyRx, bodyCy - bodyRy, bodyRx * 2, bodyRy * 2);

  // Costillas verticales curvas
  const ribCount = 7;
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.6)';
  ctx.lineWidth = r * 0.02;
  for (let i = 1; i < ribCount; i++) {
    const rx = bodyRx * Math.cos((i / ribCount) * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, bodyCy, Math.abs(rx), bodyRy, 0, 0, TAU);
    ctx.stroke();
  }

  // Costillas horizontales
  for (let j = -2; j <= 2; j++) {
    const t = j / 2.6;
    const ry = bodyRy * (1 - Math.abs(t) * 0.55);
    const yy = bodyCy + t * bodyRy * 0.8;
    ctx.beginPath();
    ctx.ellipse(0, yy, Math.sqrt(Math.max(0.01, 1 - Math.pow((yy - bodyCy) / bodyRy, 2))) * bodyRx, r * 0.035, 0, 0, TAU);
    ctx.stroke();
  }

  // Luz interior pulsante
  const innerGlow = ctx.createRadialGradient(0, bodyCy + r * 0.12, 0, 0, bodyCy + r * 0.12, bodyRx * 0.95);
  innerGlow.addColorStop(0, `rgba(255, 247, 237, ${0.3 + 0.18 * Math.abs(Math.sin(step * 2))})`);
  innerGlow.addColorStop(1, 'rgba(255, 247, 237, 0)');
  ctx.fillStyle = innerGlow;
  ctx.fillRect(-bodyRx, bodyCy - bodyRy, bodyRx * 2, bodyRy * 2);

  // Reflejo del papel
  const paperSheen = ctx.createLinearGradient(-bodyRx, -bodyRy, bodyRx * 0.4, bodyRy);
  paperSheen.addColorStop(0, 'rgba(255,255,255,0.24)');
  paperSheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  ctx.fillStyle = paperSheen;
  ctx.fillRect(-bodyRx, bodyCy - bodyRy, bodyRx * 2, bodyRy * 2);
  ctx.restore();

  // Contorno del farol
  ctx.strokeStyle = '#fdba74';
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.ellipse(0, bodyCy, bodyRx, bodyRy, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, bodyCy, bodyRx + r * 0.026, bodyRy + r * 0.02, 0, 0, TAU);
  ctx.stroke();

  // Tapa superior e inferior
  const capGrad = ctx.createLinearGradient(-r * 0.35, 0, r * 0.35, 0);
  capGrad.addColorStop(0, '#78350f');
  capGrad.addColorStop(0.5, '#fbbf24');
  capGrad.addColorStop(1, '#78350f');
  roundRectPath(ctx, -r * 0.32, -r * 0.875, r * 0.64, r * 0.12, r * 0.03);
  ctx.fillStyle = capGrad;
  ctx.fill();
  roundRectPath(ctx, -r * 0.27, r * 0.73, r * 0.54, r * 0.11, r * 0.03);
  ctx.fillStyle = capGrad;
  ctx.fill();

  // Marco decorativo inferior
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.22, r * 0.9);
  ctx.lineTo(r * 0.22, r * 0.9);
  ctx.stroke();

  // Borla oscilante
  const tasselSwing = Math.sin(step * 2.1 + 0.6) * 0.16;
  ctx.save();
  ctx.translate(0, r * 0.9);
  ctx.rotate(tasselSwing);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, r * 0.035, r * 0.055, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = r * 0.025;
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.016, r * 0.07);
    ctx.quadraticCurveTo(i * r * 0.03, r * 0.14, i * r * 0.035 + Math.sin(step * 2.5 + i) * r * 0.02, r * 0.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(0, r * 0.045, r * 0.034, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Carácter decorativo
  ctx.fillStyle = '#fef3c7';
  ctx.font = `700 ${Math.round(r * 0.085)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♪', 0, bodyCy - bodyRy * 0.78);

  ctx.restore();
};

// ============================================================================
// 60. RELOJ DE ARENA (la carátula es el núcleo y la arena dorada fluye a su alrededor)
// ============================================================================
export const renderCoverHourglass: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.12, '#fbbf24', 0.34);

  ctx.rotate(Math.sin(step * 0.7) * 0.06);
  const topY = -r * 0.9;
  const botY = r * 0.9;

  // Cristal de fondo (dos bulbos)
  const bulb = (dir: number) => {
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, dir * r * 0.86);
    ctx.bezierCurveTo(-r * 0.78, dir * r * 0.52, -r * 0.56, dir * r * 0.2, -r * 0.14, 0);
    ctx.lineTo(r * 0.14, 0);
    ctx.bezierCurveTo(r * 0.56, dir * r * 0.2, r * 0.78, dir * r * 0.52, r * 0.56, dir * r * 0.86);
    ctx.closePath();
  };

  [-1, 1].forEach(dir => {
    bulb(dir);
    const glass = ctx.createLinearGradient(-r * 0.6, 0, r * 0.6, 0);
    glass.addColorStop(0, 'rgba(186, 230, 253, 0.3)');
    glass.addColorStop(0.5, 'rgba(224, 242, 254, 0.08)');
    glass.addColorStop(1, 'rgba(125, 211, 252, 0.26)');
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = r * 0.022;
    ctx.stroke();
  });

  // Arena superior acumulada
  const sandGrad = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.75);
  sandGrad.addColorStop(0, '#fef3c7');
  sandGrad.addColorStop(0.5, '#fbbf24');
  sandGrad.addColorStop(1, '#b45309');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.48);
  ctx.quadraticCurveTo(-r * 0.2, -r * 0.56, 0, -r * 0.68);
  ctx.quadraticCurveTo(r * 0.2, -r * 0.56, r * 0.42, -r * 0.48);
  ctx.bezierCurveTo(r * 0.3, -r * 0.4, r * 0.13, -r * 0.32, 0, -r * 0.3);
  ctx.bezierCurveTo(-r * 0.13, -r * 0.32, -r * 0.3, -r * 0.4, -r * 0.42, -r * 0.48);
  ctx.closePath();
  ctx.fillStyle = sandGrad;
  ctx.fill();
  ctx.restore();

  // Arena inferior acumulada
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-r * 0.46, r * 0.55);
  ctx.quadraticCurveTo(-r * 0.22, r * 0.42, 0, r * 0.33);
  ctx.quadraticCurveTo(r * 0.22, r * 0.42, r * 0.46, r * 0.55);
  ctx.bezierCurveTo(r * 0.48, r * 0.72, r * 0.42, r * 0.8, r * 0.3, r * 0.84);
  ctx.lineTo(-r * 0.3, r * 0.84);
  ctx.bezierCurveTo(-r * 0.42, r * 0.8, -r * 0.48, r * 0.72, -r * 0.46, r * 0.55);
  ctx.closePath();
  ctx.fillStyle = sandGrad;
  ctx.fill();
  ctx.restore();

  // Hilos de arena cayendo a ambos lados de la carátula
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 12; i++) {
      const t = ((prand(i + (side > 0 ? 5 : 50)) + step * (0.14 + vol * 0.1)) % 1);
      const sx = side * r * (0.36 + Math.sin(t * Math.PI) * 0.16);
      const sy = -r * 0.5 + t * r * 1.02;
      const alpha = Math.sin(t * Math.PI) * 0.9;
      ctx.fillStyle = `rgba(253, 230, 138, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.012 + prand(i + 3) * 0.012), 0, TAU);
      ctx.fill();
    }
  }

  // Remolino de arena alrededor de la carátula
  ctx.save();
  ctx.rotate(step * 0.5);
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([r * 0.14, r * 0.06]);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.5, r * 0.24, 0.4, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Núcleo: carátula circular
  const coverR = r * 0.42;
  glowCircle(ctx, 0, 0, coverR * 1.7, '#fbbf24', 0.55);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = r * 0.045;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.012, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.042, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, coverR - r * 0.018, 0, TAU);
  ctx.stroke();

  // Reflejos de cristal
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = r * 0.03;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.58, -r * 0.68);
  ctx.quadraticCurveTo(-r * 0.65, -r * 0.48, -r * 0.45, -r * 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.56, r * 0.6);
  ctx.quadraticCurveTo(-r * 0.6, r * 0.74, -r * 0.36, r * 0.82);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.moveTo(r * 0.5, -r * 0.78);
  ctx.quadraticCurveTo(r * 0.64, -r * 0.55, r * 0.4, -r * 0.3);
  ctx.stroke();

  // Tapas de madera y latón
  const plateGrad = ctx.createLinearGradient(-r * 0.7, 0, r * 0.7, 0);
  plateGrad.addColorStop(0, '#3b1d0b');
  plateGrad.addColorStop(0.25, '#92400e');
  plateGrad.addColorStop(0.5, '#fbbf24');
  plateGrad.addColorStop(0.75, '#92400e');
  plateGrad.addColorStop(1, '#3b1d0b');

  roundRectPath(ctx, -r * 0.7, topY - r * 0.05, r * 1.4, r * 0.13, r * 0.04);
  ctx.fillStyle = plateGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  roundRectPath(ctx, -r * 0.7, botY - r * 0.08, r * 1.4, r * 0.13, r * 0.04);
  ctx.fillStyle = plateGrad;
  ctx.fill();
  ctx.stroke();

  // Columnas laterales
  [-1, 1].forEach(side => {
    const colGrad = ctx.createLinearGradient(side * r * 0.7, 0, side * r * 0.84, 0);
    colGrad.addColorStop(0, '#78350f');
    colGrad.addColorStop(0.5, '#fcd34d');
    colGrad.addColorStop(1, '#78350f');
    ctx.fillStyle = colGrad;
    roundRectPath(ctx, side * r * 0.74 - r * 0.04, topY, r * 0.08, botY - topY, r * 0.035);
    ctx.fill();
  });

  // Bulones dorados
  [-1, 1].forEach(side => {
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(side * r * 0.6, topY + r * 0.015, r * 0.032, 0, TAU);
    ctx.arc(side * r * 0.6, botY - r * 0.015, r * 0.032, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });

  ctx.restore();
};

// ============================================================================
// 61. CÁMARA ANTIGUA (cámara réflex de cuero con la carátula en el objetivo)
// ============================================================================
export const renderCoverVintageCamera: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(step * 0.75) * 0.045);

  glowCircle(ctx, 0, 0, r * 1.12, '#fbbf24', 0.3);

  // Correa
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = r * 0.055;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.25);
  ctx.quadraticCurveTo(-r * 1.0, r * 0.25, -r * 0.78, r * 0.5);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(-r * 0.83, -r * 0.2);
  ctx.quadraticCurveTo(-r * 0.96, r * 0.24, -r * 0.77, r * 0.46);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cuerpo principal
  const bodyW = r * 1.82;
  const bodyH = r * 1.18;
  const bodyY = -bodyH / 2 + r * 0.08;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, -bodyW / 2, bodyY, bodyW, bodyH, r * 0.12);
  const leather = ctx.createLinearGradient(0, bodyY, 0, bodyY + bodyH);
  leather.addColorStop(0, '#44403c');
  leather.addColorStop(0.45, '#292524');
  leather.addColorStop(1, '#0c0a09');
  ctx.fillStyle = leather;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Textura de cuero
  ctx.save();
  roundRectPath(ctx, -bodyW / 2, bodyY, bodyW, bodyH, r * 0.12);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = bodyY + 6; y < bodyY + bodyH; y += 9) {
    for (let x = -bodyW / 2 + 5 + ((Math.floor((y - bodyY) / 9) % 2) * 4); x < bodyW / 2; x += 9) {
      ctx.beginPath();
      ctx.arc(x, y, r * 0.011, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();

  // Parte superior metálica
  roundRectPath(ctx, -bodyW / 2 - r * 0.03, bodyY - r * 0.085, bodyW + r * 0.06, r * 0.15, r * 0.055);
  const topGrad = ctx.createLinearGradient(0, bodyY - r * 0.085, 0, bodyY + r * 0.07);
  topGrad.addColorStop(0, '#e7e5e4');
  topGrad.addColorStop(0.5, '#a8a29e');
  topGrad.addColorStop(1, '#57534e');
  ctx.fillStyle = topGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Visor superior
  roundRectPath(ctx, -r * 0.26, bodyY - r * 0.25, r * 0.52, r * 0.24, r * 0.06);
  const prism = ctx.createLinearGradient(-r * 0.26, bodyY - r * 0.25, r * 0.26, bodyY);
  prism.addColorStop(0, '#f5f5f4');
  prism.addColorStop(0.5, '#78716c');
  prism.addColorStop(1, '#292524');
  ctx.fillStyle = prism;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.stroke();

  // Dial de velocidades (izquierda)
  ctx.fillStyle = '#d6d3d1';
  ctx.beginPath();
  ctx.arc(-r * 0.5, bodyY - r * 0.12, r * 0.12, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#57534e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(-r * 0.5, bodyY - r * 0.12);
  ctx.rotate(step * 0.2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.085, Math.sin(a) * r * 0.085);
    ctx.lineTo(Math.cos(a) * r * 0.11, Math.sin(a) * r * 0.11);
    ctx.stroke();
  }
  ctx.restore();

  // Disparador (derecha)
  ctx.fillStyle = '#d6d3d1';
  roundRectPath(ctx, r * 0.42, bodyY - r * 0.19, r * 0.18, r * 0.11, r * 0.035);
  ctx.fill();
  ctx.strokeStyle = '#57534e';
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(r * 0.58, bodyY - r * 0.135, r * 0.035, 0, TAU);
  ctx.fill();

  // Visor telémetro
  roundRectPath(ctx, r * 0.2, bodyY + r * 0.1, r * 0.42, r * 0.22, r * 0.035);
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.strokeStyle = '#a8a29e';
  ctx.lineWidth = r * 0.03;
  ctx.stroke();
  const vf = ctx.createLinearGradient(r * 0.2, bodyY + r * 0.1, r * 0.62, bodyY + r * 0.32);
  vf.addColorStop(0, 'rgba(125, 211, 252, 0.65)');
  vf.addColorStop(0.5, 'rgba(30, 58, 138, 0.35)');
  vf.addColorStop(1, 'rgba(255,255,255,0.2)');
  roundRectPath(ctx, r * 0.235, bodyY + r * 0.13, r * 0.35, r * 0.16, r * 0.025);
  ctx.fillStyle = vf;
  ctx.fill();

  // Placa de marca
  ctx.fillStyle = '#fbbf24';
  ctx.font = `800 ${Math.round(r * 0.058)}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERCH·CA', -r * 0.84, bodyY + r * 0.24);

  // Objetivo principal
  const lensX = 0;
  const lensY = bodyY + bodyH * 0.56;
  const outerLens = r * 0.6;
  const lensGrad = ctx.createLinearGradient(lensX - outerLens, lensY - outerLens, lensX + outerLens, lensY + outerLens);
  lensGrad.addColorStop(0, '#f5f5f4');
  lensGrad.addColorStop(0.25, '#78716c');
  lensGrad.addColorStop(0.5, '#e7e5e4');
  lensGrad.addColorStop(0.75, '#44403c');
  lensGrad.addColorStop(1, '#d6d3d1');
  ctx.fillStyle = lensGrad;
  ctx.beginPath();
  ctx.arc(lensX, lensY, outerLens, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Anillo de enfoque con estrías giratorias
  ctx.save();
  ctx.translate(lensX, lensY);
  ctx.rotate(step * 0.45);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = r * 0.018;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * outerLens * 0.86, Math.sin(a) * outerLens * 0.86);
    ctx.lineTo(Math.cos(a) * outerLens * 0.97, Math.sin(a) * outerLens * 0.97);
    ctx.stroke();
  }
  // Marcas de distancia
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#f8fafc';
    ctx.font = `700 ${Math.round(r * 0.055)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String((i + 1) * 2), Math.cos(a) * outerLens * 0.78, Math.sin(a) * outerLens * 0.78);
  }
  ctx.restore();

  // Cristal del objetivo con la carátula
  const glassR = r * 0.44;
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(lensX, lensY, glassR + r * 0.025, 0, TAU);
  ctx.fill();
  drawCoverCircle(ctx, img, isLoaded, lensX, lensY, glassR, colors);
  // Tinte óptico
  ctx.save();
  ctx.beginPath();
  ctx.arc(lensX, lensY, glassR, 0, TAU);
  ctx.clip();
  const tint = ctx.createRadialGradient(lensX - glassR * 0.35, lensY - glassR * 0.35, glassR * 0.1, lensX, lensY, glassR);
  tint.addColorStop(0, 'rgba(186, 230, 253, 0.32)');
  tint.addColorStop(0.45, 'rgba(0,0,0,0)');
  tint.addColorStop(1, 'rgba(2, 6, 23, 0.55)');
  ctx.fillStyle = tint;
  ctx.fillRect(lensX - glassR, lensY - glassR, glassR * 2, glassR * 2);
  // Destello especular
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = r * 0.028;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(lensX, lensY, glassR * 0.8, Math.PI * 1.08, Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(lensX + glassR * 0.34, lensY + glassR * 0.34, r * 0.055, r * 0.032, -0.6, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = r * 0.026;
  ctx.beginPath();
  ctx.arc(lensX, lensY, glassR, 0, TAU);
  ctx.stroke();

  // Flash
  const flash = Math.pow(Math.max(0, Math.sin(step * 1.4)), 8);
  if (flash > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glowCircle(ctx, r * 0.62, bodyY - r * 0.22, r * 0.38, '#ffffff', 0.9 * flash);
    drawStar(ctx, r * 0.62, bodyY - r * 0.22, r * 0.26 * flash, 'rgba(255,255,255,0.95)', 4, 0.18, 0.3);
    ctx.restore();
  }

  ctx.restore();
};

// ============================================================================
// 62. TIRA DE PELÍCULA 35 MM (aro de fotogramas con la carátula y perforaciones)
// ============================================================================
export const renderCoverFilmProjector: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.14, '#fbbf24', 0.32);

  // Aro de película girando
  ctx.save();
  ctx.rotate(step * 0.28);

  const outer = r * 1.0;
  const inner = r * 0.77;
  ctx.strokeStyle = '#111114';
  ctx.lineWidth = outer - inner;
  ctx.beginPath();
  ctx.arc(0, 0, (outer + inner) / 2, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, outer, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, inner, 0, TAU);
  ctx.stroke();

  // Perforaciones de arrastre (dos filas)
  const holes = 34;
  [outer - r * 0.055, inner + r * 0.055].forEach(rad => {
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * TAU;
      ctx.save();
      ctx.rotate(a);
      const hx = rad;
      const hy = 0;
      const hw = r * 0.065;
      const hh = r * 0.052;
      roundRectPath(ctx, hx - hw / 2, hy - hh / 2, hw, hh, r * 0.014);
      ctx.fillStyle = 'rgba(253, 230, 138, 0.88)';
      ctx.fill();
      ctx.restore();
    }
  });

  // Fotogramas con la carátula
  const frames = 8;
  const frameR = (outer + inner) / 2;
  const frameSize = r * 0.2;
  for (let i = 0; i < frames; i++) {
    const a = (i / frames) * TAU;
    ctx.save();
    ctx.translate(Math.cos(a) * frameR, Math.sin(a) * frameR);
    ctx.rotate(a + Math.PI / 2);
    // Marco del fotograma
    roundRectPath(ctx, -frameSize / 2 - r * 0.012, -frameSize / 2 - r * 0.012, frameSize + r * 0.024, frameSize + r * 0.024, r * 0.018);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    drawCoverRect(ctx, img, isLoaded, -frameSize / 2, -frameSize / 2, frameSize, frameSize, colors, r * 0.01);
    // Tinte de película
    const fg = ctx.createLinearGradient(-frameSize / 2, -frameSize / 2, frameSize / 2, frameSize / 2);
    fg.addColorStop(0, 'rgba(254, 243, 199, 0.18)');
    fg.addColorStop(0.5, 'rgba(0,0,0,0)');
    fg.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = fg;
    ctx.fillRect(-frameSize / 2, -frameSize / 2, frameSize, frameSize);
    ctx.restore();
  }
  ctx.restore();

  // Interior oscuro de la tira
  const bg = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, inner);
  bg.addColorStop(0, 'rgba(30, 27, 75, 0.9)');
  bg.addColorStop(1, 'rgba(3, 7, 18, 0.96)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, inner, 0, TAU);
  ctx.fill();

  // Haz de luz del proyector
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(-r, -r * 0.4, 0, 0);
  beam.addColorStop(0, 'rgba(254, 243, 199, 0.35)');
  beam.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-inner, -r * 0.62);
  ctx.lineTo(-r * 0.1, -r * 0.35);
  ctx.lineTo(-r * 0.1, r * 0.35);
  ctx.lineTo(-inner, r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Cuenta regresiva de líder de película
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-inner, 0);
  ctx.lineTo(inner, 0);
  ctx.moveTo(0, -inner);
  ctx.lineTo(0, inner);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, inner * 0.82, 0, TAU);
  ctx.stroke();

  // Carátula central como fotograma principal
  const coverR = r * 0.55;
  glowCircle(ctx, 0, 0, coverR * 1.5, '#fde68a', 0.35 + vol * 0.15);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);

  // Marco de fotograma con esquinas redondeadas
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.arc(0, 0, coverR, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = r * 0.018;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.04, 0, TAU);
  ctx.stroke();

  // Texto 35 mm entre la carátula y el borde interior de la tira
  ctx.fillStyle = 'rgba(254, 243, 199, 0.88)';
  ctx.font = `700 ${Math.round(r * 0.062)}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('35 mm', 0, r * 0.675);

  // Destellos
  drawStar(ctx, r * 0.38, -r * 0.38, r * 0.085, '#ffffff', 4, 0.22, step * 0.3);
  drawStar(ctx, -r * 0.5, -r * 0.44, r * 0.05, '#fde68a', 4, 0.25, -step * 0.4);

  ctx.restore();
};

// ============================================================================
// 63. PLATO DE PORCELANA (vajilla fina con guardas de cobalto y oro, carátula al centro)
// ============================================================================
export const renderCoverPorcelainPlate: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  // Mantel de terciopelo
  glowCircle(ctx, 0, 0, r * 1.15, '#60a5fa', 0.28);

  // Sombra del plato
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.arc(r * 0.03, r * 0.055, r * 0.985, 0, TAU);
  ctx.fill();

  // Base de porcelana con borde festoneado
  const petals = 24;
  ctx.beginPath();
  for (let i = 0; i <= 240; i++) {
    const a = (i / 240) * TAU;
    const rr = r * (0.975 + 0.018 * Math.cos(a * petals));
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const plate = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  plate.addColorStop(0, '#ffffff');
  plate.addColorStop(0.5, '#f8fafc');
  plate.addColorStop(0.82, '#e2e8f0');
  plate.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = plate;
  ctx.fill();
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = r * 0.028;
  ctx.stroke();

  // Filete dorado interior
  ctx.strokeStyle = '#c28b0c';
  ctx.lineWidth = r * 0.016;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.88, 0, TAU);
  ctx.stroke();

  // Guarda de cobalto giratoria
  ctx.save();
  ctx.rotate(step * 0.12);
  ctx.strokeStyle = '#1d4ed8';
  ctx.fillStyle = '#1e40af';
  const motifs = 28;
  for (let i = 0; i < motifs; i++) {
    const a = (i / motifs) * TAU;
    ctx.save();
    ctx.rotate(a);
    const rad = r * 0.81;
    // Hoja / pétalo de cobalto
    ctx.beginPath();
    ctx.moveTo(rad - r * 0.075, 0);
    ctx.bezierCurveTo(rad - r * 0.035, -r * 0.06, rad + r * 0.035, -r * 0.06, rad + r * 0.075, 0);
    ctx.bezierCurveTo(rad + r * 0.035, r * 0.06, rad - r * 0.035, r * 0.06, rad - r * 0.075, 0);
    ctx.fillStyle = i % 2 === 0 ? '#1d4ed8' : '#3b82f6';
    ctx.fill();
    // Punto dorado entre hojas
    ctx.fillStyle = '#d4a017';
    ctx.beginPath();
    ctx.arc(rad, r * 0.055 * (i % 2 === 0 ? 1 : -1.6), r * 0.014, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Guarda fina contrarrotatoria
  ctx.save();
  ctx.rotate(-step * 0.2);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = r * 0.022;
  ctx.setLineDash([r * 0.06, r * 0.04, r * 0.018, r * 0.04]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.69, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // Puntos dorados
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    ctx.fillStyle = '#c28b0c';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.655, Math.sin(a) * r * 0.655, r * 0.018, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  // Parte honda con la carátula
  const coverR = r * 0.54;
  // Sombra interior
  const wellShadow = ctx.createRadialGradient(0, 0, coverR * 0.9, 0, 0, coverR * 1.14);
  wellShadow.addColorStop(0, 'rgba(15,23,42,0.3)');
  wellShadow.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = wellShadow;
  ctx.beginPath();
  ctx.arc(0, 0, coverR * 1.16, 0, TAU);
  ctx.fill();

  glowCircle(ctx, 0, 0, coverR * 1.5, colors.primary, 0.28);
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);

  // Marcos de la parte honda
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = r * 0.032;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.012, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = r * 0.02;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.052, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, coverR - r * 0.012, 0, TAU);
  ctx.stroke();

  // Brillo de esmalte sobre la carátula
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, coverR, 0, TAU);
  ctx.clip();
  const glaze = ctx.createLinearGradient(-coverR, -coverR, coverR * 0.5, coverR * 0.6);
  glaze.addColorStop(0, 'rgba(255,255,255,0.4)');
  glaze.addColorStop(0.32, 'rgba(255,255,255,0.08)');
  glaze.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = glaze;
  ctx.fillRect(-coverR, -coverR, coverR * 2, coverR * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = r * 0.03;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, coverR * 0.86, Math.PI * 1.08, Math.PI * 1.34);
  ctx.stroke();
  ctx.restore();

  // Destellos de loza
  const tw = 0.5 + 0.5 * Math.abs(Math.sin(step * 2));
  drawStar(ctx, -r * 0.76, -r * 0.58, r * 0.06 * (0.6 + tw * 0.5), '#ffffff', 4, 0.26, 0.2);
  drawStar(ctx, r * 0.7, r * 0.66, r * 0.045 * (1.1 - tw * 0.5), '#fef3c7', 4, 0.26, 0.6);

  ctx.restore();
};

// ============================================================================
// 64. CUBO ISOMÉTRICO (carátula proyectada en las tres caras de un cubo flotante)
// ============================================================================
export const renderCoverIsometricCube: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.16, colors.primary, 0.36);

  // Rejilla isométrica de fondo
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.99, 0, TAU);
  ctx.fillStyle = 'rgba(5, 8, 22, 0.88)';
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.25)';
  ctx.lineWidth = 1;
  for (let i = -8; i <= 8; i++) {
    const off = i * r * 0.18;
    ctx.beginPath();
    ctx.moveTo(-r + off, -r);
    ctx.lineTo(r + off, r);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r - off, -r);
    ctx.lineTo(-r - off, r);
    ctx.stroke();
  }
  ctx.restore();

  // Marco circular
  ctx.strokeStyle = withAlpha(colors.accent, 0.65);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.985, 0, TAU);
  ctx.stroke();

  const cubeScale = 0.92 + 0.05 * Math.sin(step * 1.5) + (vol - 0.5) * 0.05;
  ctx.save();
  ctx.rotate(Math.sin(step * 0.8) * 0.09);
  ctx.scale(cubeScale, cubeScale);

  // Vértices del cubo isométrico
  const A = { x: 0, y: -r * 0.84 };
  const B = { x: r * 0.72, y: -r * 0.45 };
  const C = { x: 0, y: -r * 0.06 };
  const D = { x: -r * 0.72, y: -r * 0.45 };
  const E = { x: r * 0.72, y: r * 0.42 };
  const F = { x: 0, y: r * 0.81 };
  const G = { x: -r * 0.72, y: r * 0.42 };

  // Sombra flotante
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.92, r * 0.5, r * 0.07, 0, 0, TAU);
  ctx.fill();

  const faces: Array<{ pts: Array<{ x: number; y: number }>; box: [number, number, number, number]; shade: string; edge: string }> = [
    { pts: [A, B, C, D], box: [-r * 0.72, -r * 0.84, r * 1.44, r * 0.78], shade: 'rgba(255,255,255,0.16)', edge: '#e0f2fe' },
    { pts: [B, E, F, C], box: [0, -r * 0.84, r * 0.72, r * 1.65], shade: 'rgba(2, 6, 23, 0.38)', edge: '#bae6fd' },
    { pts: [D, C, F, G], box: [-r * 0.72, -r * 0.84, r * 0.72, r * 1.65], shade: 'rgba(2, 6, 23, 0.14)', edge: '#bae6fd' }
  ];

  // Caras con la carátula proyectada
  faces.forEach((face, idx) => {
    ctx.save();
    ctx.beginPath();
    face.pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.clip();

    // Cada cara muestra una proyección distinta de la carátula
    if (idx === 0) {
      paintCoverFitted(ctx, img, isLoaded, -r * 0.78, -r * 0.96, r * 1.56, r * 0.95, colors);
    } else {
      paintCoverFitted(ctx, img, isLoaded, face.box[0], face.box[1], face.box[2], face.box[3], colors);
    }
    // Sombra de la cara
    ctx.fillStyle = face.shade;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();

    // Arista luminosa
    ctx.beginPath();
    face.pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = face.edge;
    ctx.lineWidth = r * 0.022;
    ctx.lineJoin = 'round';
    ctx.shadowColor = colors.primary;
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  // Juntas interiores
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = r * 0.014;
  ctx.beginPath();
  ctx.moveTo(C.x, C.y);
  ctx.lineTo(A.x, A.y);
  ctx.moveTo(C.x, C.y);
  ctx.lineTo(F.x, F.y);
  ctx.stroke();

  // Vértices con pequeños nodos
  [A, B, C, D, E, F, G].forEach((p, i) => {
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(step * 2 + i));
    glowCircle(ctx, p.x, p.y, r * 0.08, colors.accent, 0.5 * pulse);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.022, 0, TAU);
    ctx.fill();
  });

  ctx.restore();

  // Mosaicos flotantes alrededor del cubo
  for (let i = 0; i < 4; i++) {
    const a = step * 0.45 + (i / 4) * TAU + 0.3;
    const orbR = r * 0.86;
    const tx = Math.cos(a) * orbR;
    const ty = Math.sin(a) * orbR * 0.72;
    const size = r * (0.07 + 0.018 * Math.sin(step * 2 + i));
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(Math.PI / 4 + Math.sin(step * 1.4 + i) * 0.4);
    ctx.fillStyle = withAlpha(i % 2 === 0 ? colors.primary : colors.secondary, 0.9);
    roundRectPath(ctx, -size / 2, -size / 2, size, size, r * 0.015);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  drawStar(ctx, -r * 0.68, -r * 0.68, r * 0.055, '#ffffff', 4, 0.26, step * 0.4);
  drawStar(ctx, r * 0.72, -r * 0.6, r * 0.04, withAlpha(colors.accent, 0.9), 4, 0.28, -step * 0.5);

  ctx.restore();
};
