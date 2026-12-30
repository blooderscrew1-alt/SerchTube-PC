// Set 1 (33-40): estilos editoriales, táctiles y musicales con carátula integrada.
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
// 33. PILA DE POLAROIDS (fotos instantáneas apiladas con la carátula al frente)
// ============================================================================
export const renderCoverPolaroidStack: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.08, colors.primary, 0.35);

  const cardW = r * 1.16;
  const cardH = r * 1.42;

  const drawPolaroid = (dx: number, dy: number, rot: number, scale: number, shade: number, tape: boolean) => {
    ctx.save();
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.translate(dx, dy);

    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, r * 0.05);
    const paper = ctx.createLinearGradient(-cardW / 2, -cardH / 2, cardW / 2, cardH / 2);
    paper.addColorStop(0, '#ffffff');
    paper.addColorStop(1, '#e7e2d6');
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const pad = r * 0.075;
    const photo = cardW - pad * 2;
    const photoY = -cardH / 2 + pad;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-photo / 2, photoY, photo, photo);
    ctx.clip();
    paintCoverFitted(ctx, img, isLoaded, -photo / 2, photoY, photo, photo, colors);
    // Virado vintage en las fotos traseras
    if (shade > 0) {
      ctx.fillStyle = `rgba(24, 16, 8, ${shade})`;
      ctx.fillRect(-photo / 2, photoY, photo, photo);
    } else {
      // Brillo cálido sutil
      const sheen = ctx.createLinearGradient(-photo / 2, photoY, photo / 2, photoY + photo);
      sheen.addColorStop(0, 'rgba(255,240,200,0.12)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-photo / 2, photoY, photo, photo);
    }
    ctx.restore();

    // Marco interior de la fotografía
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-photo / 2, photoY, photo, photo);

    // Pie de foto manuscrito
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = Math.max(1.5, r * 0.022);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-photo * 0.36, photoY + photo + r * 0.13);
    ctx.quadraticCurveTo(0, photoY + photo + r * 0.11, photo * 0.24, photoY + photo + r * 0.135);
    ctx.stroke();
    ctx.strokeStyle = colors.primary;
    ctx.beginPath();
    ctx.moveTo(photo * 0.30, photoY + photo + r * 0.13);
    ctx.lineTo(photo * 0.40, photoY + photo + r * 0.13);
    ctx.stroke();

    if (tape) {
      ctx.save();
      ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(245, 222, 160, 0.72)';
      ctx.fillRect(-r * 0.2, -cardH / 2 - r * 0.075, r * 0.4, r * 0.15);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-r * 0.2, -cardH / 2 - r * 0.075, r * 0.4, r * 0.15);
      ctx.restore();
    }
    ctx.restore();
  };

  const swing = Math.sin(step * 1.3) * 0.055 * (0.6 + vol * 0.4);
  drawPolaroid(-r * 0.2, r * 0.02, -0.24 + swing * 0.4, 0.9, 0.42, false);
  drawPolaroid(r * 0.24, -r * 0.02, 0.22 - swing * 0.4, 0.94, 0.3, false);
  drawPolaroid(0, 0, swing, 1.0, 0, true);

  // Destellos y corazón de washi tape
  drawStar(ctx, -r * 0.58, -r * 0.62, r * 0.08, '#fde68a', 4, 0.32, step * 0.5);
  drawStar(ctx, r * 0.62, r * 0.5, r * 0.055, '#ffffff', 4, 0.3, -step * 0.4);

  ctx.restore();
};

// ============================================================================
// 34. COLLAGE EDITORIAL (revista alternativa con recortes y cinta adhesiva)
// ============================================================================
export const renderCoverEditorialCollage: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.12, colors.accent, 0.3);

  // Recorte de papel rasgado detrás
  ctx.save();
  ctx.rotate(-0.22 + Math.sin(step * 0.8) * 0.02);
  ctx.beginPath();
  const tearR = r * 0.94;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    const rad = tearR + prand(i * 3.7) * r * 0.09 - r * 0.04;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = withAlpha(colors.secondary, 0.92);
  ctx.fill();
  ctx.restore();

  // Bloque de color diagonal
  ctx.save();
  ctx.rotate(0.5);
  ctx.fillStyle = withAlpha(colors.primary, 0.88);
  ctx.fillRect(-r * 1.05, -r * 0.24, r * 2.1, r * 0.42);
  ctx.restore();

  // Retícula de semitono
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let gy = 0; gy < 5; gy++) {
    for (let gx = 0; gx < 5; gx++) {
      ctx.beginPath();
      ctx.arc(-r * 0.86 + gx * r * 0.075, r * 0.6 + gy * r * 0.07, r * 0.016, 0, TAU);
      ctx.fill();
    }
  }

  // Foto principal tipo editorial
  ctx.save();
  ctx.rotate(-0.11 + Math.sin(step * 1.1) * 0.025);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#f8fafc';
  roundRectPath(ctx, -r * 0.74, -r * 0.78, r * 1.48, r * 1.56, r * 0.03);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const pad = r * 0.055;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-r * 0.74 + pad, -r * 0.78 + pad, r * 1.48 - pad * 2, r * 1.56 - pad * 2);
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, -r * 0.74 + pad, -r * 0.78 + pad, r * 1.48 - pad * 2, r * 1.56 - pad * 2, colors);
  // Tramado de revista
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#000';
  for (let y = -r * 0.78; y < r * 0.8; y += 6) ctx.fillRect(-r * 0.78, y, r * 1.56, 1.5);
  ctx.globalAlpha = 1;
  ctx.restore();

  // Titular de portada
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-r * 0.66, -r * 0.66, r * 0.52, r * 0.11);
  ctx.fillStyle = colors.primary;
  ctx.fillRect(-r * 0.66, -r * 0.51, r * 0.34, r * 0.055);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(r * 0.1)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EDICIÓN', -r * 0.64, -r * 0.607);
  ctx.restore();

  // Círculo adhesivo "PLAY"
  const stickerX = r * 0.62;
  const stickerY = -r * 0.56;
  ctx.save();
  ctx.translate(stickerX, stickerY);
  ctx.rotate(step * 0.5);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.21, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.rotate(-step * 0.5);
  ctx.fillStyle = '#111827';
  ctx.font = `900 ${Math.round(r * 0.1)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PLAY', 0, 1);
  ctx.restore();

  // Código de barras
  ctx.save();
  ctx.translate(-r * 0.2, r * 0.83);
  ctx.rotate(-0.02);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-r * 0.48, -r * 0.11, r * 0.96, r * 0.23);
  ctx.fillStyle = '#0f172a';
  for (let i = 0; i < 26; i++) {
    const bw = prand(i + 4) > 0.55 ? 3 : 1.5;
    ctx.fillRect(-r * 0.42 + i * r * 0.031, -r * 0.07, bw, r * 0.15);
  }
  ctx.restore();

  // Cinta adhesiva superior
  ctx.save();
  ctx.rotate(0.2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(r * 0.18, -r * 0.92, r * 0.5, r * 0.13);
  ctx.restore();

  ctx.restore();
};

// ============================================================================
// 35. CARTA ARCANA (tarot artúrgico con arco dorado y la carátula como arcano)
// ============================================================================
export const renderCoverArcanaCard: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.15, '#fbbf24', 0.32 + Math.sin(step * 2) * 0.06);

  // Rayos solares giratorios
  ctx.save();
  ctx.rotate(step * 0.25);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const inner = r * (i % 2 === 0 ? 0.88 : 0.94);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * r * 1.04, Math.sin(a) * r * 1.04);
    ctx.stroke();
  }
  ctx.restore();

  // Carta con arco superior
  const w = r * 1.34;
  const h = r * 1.86;
  const archPath = () => {
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2 - r * 0.06);
    ctx.lineTo(-w / 2, -h / 2 + w / 2);
    ctx.arc(0, -h / 2 + w / 2, w / 2, Math.PI, 0, false);
    ctx.lineTo(w / 2, h / 2 - r * 0.06);
    ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - r * 0.06, h / 2);
    ctx.lineTo(-w / 2 + r * 0.06, h / 2);
    ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r * 0.06);
    ctx.closePath();
  };

  ctx.save();
  ctx.rotate(Math.sin(step * 0.9) * 0.035);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 9;
  archPath();
  const cardGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  cardGrad.addColorStop(0, '#1e1b4b');
  cardGrad.addColorStop(0.55, '#0f0a2e');
  cardGrad.addColorStop(1, '#090615');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Marco dorado exterior e interior
  archPath();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = r * 0.035;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Ventana de la carátula (arco menor)
  const cw = w * 0.7;
  const ch = cw * 1.04;
  const cTop = -h * 0.34;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-cw / 2, cTop + ch - r * 0.03);
  ctx.lineTo(-cw / 2, cTop + cw / 2);
  ctx.arc(0, cTop + cw / 2, cw / 2, Math.PI, 0, false);
  ctx.lineTo(cw / 2, cTop + ch - r * 0.03);
  ctx.quadraticCurveTo(cw / 2, cTop + ch, cw / 2 - r * 0.03, cTop + ch);
  ctx.lineTo(-cw / 2 + r * 0.03, cTop + ch);
  ctx.quadraticCurveTo(-cw / 2, cTop + ch, -cw / 2, cTop + ch - r * 0.03);
  ctx.closePath();
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, -cw / 2, cTop, cw, ch, colors);
  // Tinte místico
  const tint = ctx.createLinearGradient(0, cTop, 0, cTop + ch);
  tint.addColorStop(0, 'rgba(49, 46, 129, 0.22)');
  tint.addColorStop(0.5, 'rgba(0,0,0,0)');
  tint.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
  ctx.fillStyle = tint;
  ctx.fillRect(-cw / 2, cTop, cw, ch);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-cw / 2, cTop + ch - r * 0.03);
  ctx.lineTo(-cw / 2, cTop + cw / 2);
  ctx.arc(0, cTop + cw / 2, cw / 2, Math.PI, 0, false);
  ctx.lineTo(cw / 2, cTop + ch - r * 0.03);
  ctx.quadraticCurveTo(cw / 2, cTop + ch, cw / 2 - r * 0.03, cTop + ch);
  ctx.lineTo(-cw / 2 + r * 0.03, cTop + ch);
  ctx.quadraticCurveTo(-cw / 2, cTop + ch, -cw / 2, cTop + ch - r * 0.03);
  ctx.closePath();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Luna y estrellas sobre el arco
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -h * 0.43, r * 0.07, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.arc(r * 0.03, -h * 0.44, r * 0.062, 0, TAU);
  ctx.fill();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + step * 0.15;
    const sx = Math.cos(a) * w * 0.32;
    const sy = cTop - r * 0.02 + Math.sin(a) * r * 0.08 - r * 0.02;
    drawStar(ctx, sx, sy, r * 0.035, '#fef3c7', 4, 0.3, step * 0.4 + i);
  }

  // Filigranas y rombo inferior
  const filigreeY = h / 2 - r * 0.24;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-r * 0.36, filigreeY);
  ctx.quadraticCurveTo(-r * 0.18, filigreeY - r * 0.13, 0, filigreeY);
  ctx.quadraticCurveTo(r * 0.18, filigreeY - r * 0.13, r * 0.36, filigreeY);
  ctx.stroke();
  ctx.save();
  ctx.translate(0, filigreeY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-r * 0.065, -r * 0.065, r * 0.13, r * 0.13);
  ctx.restore();

  // Número romano
  ctx.fillStyle = '#fef3c7';
  ctx.font = `700 ${Math.round(r * 0.11)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('XXI', 0, h / 2 - r * 0.1);

  // Esquinas ornamentales
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.7)';
  ctx.lineWidth = 1.5;
  [-1, 1].forEach(sx => {
    ctx.beginPath();
    ctx.arc(sx * w * 0.36, h / 2 - r * 0.36, r * 0.07, 0, TAU);
    ctx.stroke();
  });

  ctx.restore();
  ctx.restore();
};

// ============================================================================
// 36. BOLA DE NIEVE (globo de cristal con la carátula y nevada animada)
// ============================================================================
export const renderCoverSnowGlobe: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(step * 1.05) * 0.035);

  glowCircle(ctx, 0, -r * 0.08, r * 1.08, '#bae6fd', 0.32);

  const gy = -r * 0.1;
  const gr = r * 0.88;

  // Base de madera
  const baseGrad = ctx.createLinearGradient(0, gy + gr * 0.68, 0, gy + gr + r * 0.16);
  baseGrad.addColorStop(0, '#7c4a22');
  baseGrad.addColorStop(0.45, '#4a2a12');
  baseGrad.addColorStop(1, '#1f0f06');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.moveTo(-gr * 0.62, gy + gr * 0.68);
  ctx.quadraticCurveTo(-gr * 0.55, gy + gr * 0.78, -gr * 0.68, gy + gr + r * 0.13);
  ctx.lineTo(gr * 0.68, gy + gr + r * 0.13);
  ctx.quadraticCurveTo(gr * 0.55, gy + gr * 0.78, gr * 0.62, gy + gr * 0.68);
  ctx.closePath();
  ctx.fill();

  // Placa dorada en la base
  roundRectPath(ctx, -r * 0.3, gy + gr + r * 0.005, r * 0.6, r * 0.085, r * 0.02);
  ctx.fillStyle = '#d4a017';
  ctx.fill();
  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#3b230d';
  ctx.font = `700 ${Math.round(r * 0.06)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RECUERDOS', 0, gy + gr + r * 0.048);

  // Interior del globo
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, gy, gr, 0, TAU);
  ctx.clip();

  const inner = ctx.createRadialGradient(-gr * 0.3, gy - gr * 0.35, gr * 0.1, 0, gy, gr);
  inner.addColorStop(0, '#e0f2fe');
  inner.addColorStop(0.45, '#7dd3fc');
  inner.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = inner;
  ctx.fillRect(-gr, gy - gr, gr * 2, gr * 2);

  // Carátula como centro del globo
  const coverR = gr * 0.58;
  glowCircle(ctx, 0, gy, coverR * 1.5, colors.primary, 0.5);
  drawCoverCircle(ctx, img, isLoaded, 0, gy, coverR, colors, '#f0f9ff', r * 0.035);

  // Nieve removida por el pulso musical
  for (let i = 0; i < 46; i++) {
    const a = prand(i + 1) * TAU + step * (0.25 + prand(i + 9) * 0.35);
    const rad = gr * (0.4 + prand(i + 21) * 0.58);
    const sx = Math.cos(a) * rad + Math.sin(step * 2 + i) * r * 0.03;
    const fall = ((prand(i + 41) + step * (0.045 + vol * 0.035)) % 1);
    const sy = gy - gr * 0.92 + fall * gr * 1.84 * 0.92;
    const inGlobe = sx * sx + (sy - gy) * (sy - gy) < gr * gr * 0.94;
    if (!inGlobe) continue;
    const size = r * (0.012 + prand(i + 61) * 0.024);
    ctx.fillStyle = `rgba(255,255,255,${0.45 + prand(i + 5) * 0.5})`;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, TAU);
    ctx.fill();
  }

  // Nieve acumulada en la base
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.ellipse(0, gy + gr * 0.93, gr * 0.82, gr * 0.24, 0, Math.PI, TAU);
  ctx.fill();
  ctx.restore();

  // Reflejos del cristal
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = r * 0.03;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, gy, gr * 0.93, Math.PI * 1.08, Math.PI * 1.38);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = r * 0.022;
  ctx.beginPath();
  ctx.arc(0, gy, gr * 0.88, Math.PI * 0.08, Math.PI * 0.25);
  ctx.stroke();
  ctx.restore();

  // Borde del globo
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, gy, gr, 0, TAU);
  ctx.stroke();

  ctx.restore();
};

// ============================================================================
// 37. PECERA DE BURBUJAS (ojo de buey marino con carátula y burbujas ascendentes)
// ============================================================================
export const renderCoverBubbleAquarium: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.1, '#22d3ee', 0.32);

  // Marco metálico exterior
  const ringGrad = ctx.createLinearGradient(-r, -r, r, r);
  ringGrad.addColorStop(0, '#e0f2fe');
  ringGrad.addColorStop(0.25, '#64748b');
  ringGrad.addColorStop(0.5, '#f8fafc');
  ringGrad.addColorStop(0.75, '#475569');
  ringGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.0, 0, TAU);
  ctx.fill();

  const innerR = r * 0.88;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, innerR, 0, TAU);
  ctx.clip();

  const water = ctx.createLinearGradient(0, -innerR, 0, innerR);
  water.addColorStop(0, '#0e7490');
  water.addColorStop(0.5, '#164e63');
  water.addColorStop(1, '#082f49');
  ctx.fillStyle = water;
  ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);

  // Cáusticas ondulantes
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    for (let x = -innerR; x <= innerR; x += 8) {
      const y = -innerR * 0.72 + i * innerR * 0.3 + Math.sin(x * 0.045 + step * 1.5 + i) * r * 0.045;
      if (x === -innerR) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Algas meciéndose
  ctx.lineCap = 'round';
  const seaweed = (bx: number, len: number, phase: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = r * 0.035;
    ctx.beginPath();
    ctx.moveTo(bx, innerR);
    ctx.bezierCurveTo(
      bx + Math.sin(step * 1.2 + phase) * r * 0.16, innerR - len * 0.4,
      bx - Math.sin(step * 1.2 + phase) * r * 0.18, innerR - len * 0.75,
      bx + Math.sin(step * 1.2 + phase + 1) * r * 0.06, innerR - len
    );
    ctx.stroke();
  };
  seaweed(-innerR * 0.66, r * 0.62, 0.4, '#2dd4bf');
  seaweed(-innerR * 0.48, r * 0.4, 1.7, '#10b981');
  seaweed(innerR * 0.68, r * 0.55, 2.6, '#34d399');

  // Burbujas detrás de la carátula
  for (let i = 0; i < 22; i++) {
    const seed = i + 100;
    const bx = (prand(seed) - 0.5) * innerR * 1.65;
    const rise = ((prand(seed + 50) + step * (0.06 + prand(seed + 9) * 0.06)) % 1);
    const by = innerR * 0.95 - rise * innerR * 1.9;
    const br = r * (0.018 + prand(seed + 31) * 0.05);
    const wobble = Math.sin(step * 3 + i) * r * 0.025;
    ctx.strokeStyle = 'rgba(207, 250, 254, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx + wobble, by, br, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(bx + wobble - br * 0.32, by - br * 0.32, Math.max(0.8, br * 0.24), 0, TAU);
    ctx.fill();
  }

  // Carátula central enmarcada como escotilla
  const coverR = innerR * 0.62;
  drawCoverCircle(ctx, img, isLoaded, 0, 0, coverR, colors);
  ctx.strokeStyle = '#a5f3fc';
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.arc(0, 0, coverR, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(8, 47, 73, 0.9)';
  ctx.lineWidth = r * 0.012;
  ctx.beginPath();
  ctx.arc(0, 0, coverR + r * 0.022, 0, TAU);
  ctx.stroke();

  // Reflejo del vidrio
  const glass = ctx.createLinearGradient(-innerR, -innerR, innerR * 0.2, innerR * 0.3);
  glass.addColorStop(0, 'rgba(255,255,255,0.32)');
  glass.addColorStop(0.35, 'rgba(255,255,255,0.04)');
  glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass;
  ctx.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = r * 0.035;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.86, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();

  ctx.restore();

  // Remaches del marco
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    const rx = Math.cos(a) * r * 0.94;
    const ry = Math.sin(a) * r * 0.94;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(rx, ry, r * 0.03, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(rx - r * 0.008, ry - r * 0.008, r * 0.011, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
};

// ============================================================================
// 38. FUNDA DE VINILO (portada cuadrada con el disco deslizándose hacia afuera)
// ============================================================================
export const renderCoverVinylSleeve: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.12, colors.primary, 0.35);

  const slide = r * (0.2 + Math.sin(step * 1.3) * 0.065 * (0.5 + vol * 0.5));
  const recX = slide + r * 0.12;
  const recR = r * 0.61;

  // Disco parcialmente extraído
  ctx.save();
  ctx.translate(recX, r * 0.02);
  ctx.rotate(step * 1.9);
  const discGrad = ctx.createRadialGradient(0, 0, recR * 0.2, 0, 0, recR);
  discGrad.addColorStop(0, '#27272a');
  discGrad.addColorStop(0.7, '#0c0c0e');
  discGrad.addColorStop(1, '#000000');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(0, 0, recR, 0, TAU);
  ctx.fill();

  // Surcos
  for (let i = 1; i <= 6; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + i * 0.018})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, recR * (0.42 + i * 0.085), 0.15 + i, Math.PI * 1.1 + i);
    ctx.stroke();
  }
  // Reflejo satinado
  const sheen = ctx.createLinearGradient(-recR, -recR, recR, recR);
  sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.48, 'rgba(255,255,255,0.2)');
  sheen.addColorStop(0.56, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, recR, 0, TAU);
  ctx.fill();

  // Etiqueta central con carátula
  drawCoverCircle(ctx, img, isLoaded, 0, 0, recR * 0.36, colors, '#f4f4f5', 1.5);
  ctx.fillStyle = '#0a0a0a';
  ctx.beginPath();
  ctx.arc(0, 0, recR * 0.035, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Funda cuadrada de cartón
  ctx.save();
  ctx.rotate(-0.06 + Math.sin(step * 1.3 + 0.4) * 0.025);
  const sw = r * 1.26;
  const sh = r * 1.3;
  const sx = -r * 0.24;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, sx - sw / 2, -sh / 2, sw, sh, r * 0.025);
  ctx.fillStyle = '#111114';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Borde desgastado blanco
  roundRectPath(ctx, sx - sw / 2, -sh / 2, sw, sh, r * 0.025);
  ctx.strokeStyle = 'rgba(244,244,245,0.85)';
  ctx.lineWidth = r * 0.026;
  ctx.stroke();

  // Arte de portada
  const inset = r * 0.06;
  drawCoverRect(ctx, img, isLoaded, sx - sw / 2 + inset, -sh / 2 + inset, sw - inset * 2, sh - inset * 2, colors, r * 0.012);

  // Brillo y desgaste de la funda
  const sleeveSheen = ctx.createLinearGradient(sx - sw / 2, -sh / 2, sx + sw / 2, sh / 2);
  sleeveSheen.addColorStop(0, 'rgba(255,255,255,0.16)');
  sleeveSheen.addColorStop(0.3, 'rgba(255,255,255,0)');
  sleeveSheen.addColorStop(1, 'rgba(0,0,0,0.22)');
  roundRectPath(ctx, sx - sw / 2 + inset, -sh / 2 + inset, sw - inset * 2, sh - inset * 2, r * 0.012);
  ctx.fillStyle = sleeveSheen;
  ctx.fill();

  // Abertura superior de la funda
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(sx - sw * 0.34, -sh / 2 + r * 0.012, sw * 0.68, r * 0.035);

  // Esquinas con pequeño desgaste
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(sx + sw / 2 - r * 0.08, -sh / 2 + r * 0.08, r * 0.025, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Destellos
  drawStar(ctx, recX + recR * 0.72, -recR * 0.62, r * 0.075, '#ffffff', 4, 0.28, step * 0.4);
  drawStar(ctx, -r * 0.66, -r * 0.68, r * 0.05, withAlpha(colors.accent, 0.9), 4, 0.3, -step * 0.5);

  ctx.restore();
};

// ============================================================================
// 39. DOBLE PLATINA DJ (dos discos con la carátula, brazos y mesa de mezclas)
// ============================================================================
export const renderCoverDjDualDeck: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);

  glowCircle(ctx, 0, 0, r * 1.12, colors.primary, 0.32);

  const discR = r * 0.45;
  const discY = r * 0.12;

  const drawDeck = (dx: number, dir: number, tint: string) => {
    ctx.save();
    ctx.translate(dx, discY);

    // Plato metálico
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, discR * 1.08, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, discR * 1.06, 0, TAU);
    ctx.stroke();

    // Disco
    ctx.save();
    ctx.rotate(step * 2.2 * dir);
    const vinyl = ctx.createRadialGradient(-discR * 0.3, -discR * 0.3, discR * 0.1, 0, 0, discR);
    vinyl.addColorStop(0, '#303036');
    vinyl.addColorStop(0.72, '#0b0b0e');
    vinyl.addColorStop(1, '#000000');
    ctx.fillStyle = vinyl;
    ctx.beginPath();
    ctx.arc(0, 0, discR, 0, TAU);
    ctx.fill();

    for (let g = 1; g <= 4; g++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, discR * (0.46 + g * 0.11), 0, TAU);
      ctx.stroke();
    }

    // Posición de aguja (marca de fase)
    const markA = -Math.PI / 2 + Math.sin(step * 0.9) * 0.35;
    ctx.strokeStyle = '#fafafa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(markA) * discR * 0.62, Math.sin(markA) * discR * 0.62);
    ctx.lineTo(Math.cos(markA) * discR * 0.8, Math.sin(markA) * discR * 0.8);
    ctx.stroke();

    // Etiqueta con carátula
    drawCoverCircle(ctx, img, isLoaded, 0, 0, discR * 0.46, colors, '#f4f4f5', 1.8);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, 0, discR * 0.055, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, discR * 0.022, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Brazo tocadiscos
    const pivotX = dx + dir * r * 0.42;
    const pivotY = discY - r * 0.55;
    ctx.save();
    ctx.strokeStyle = '#d4d4d8';
    ctx.lineWidth = r * 0.028;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX - dir * r * 0.07, pivotY + r * 0.26);
    ctx.lineTo(pivotX - dir * r * 0.16, discY + r * 0.12);
    ctx.stroke();
    ctx.fillStyle = '#a1a1aa';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, r * 0.06, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, r * 0.025, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  };

  drawDeck(-r * 0.49, 1, colors.primary);
  drawDeck(r * 0.49, -1, colors.secondary);

  // Mezclador central
  ctx.save();
  roundRectPath(ctx, -r * 0.12, -r * 0.34, r * 0.24, r * 0.86, r * 0.035);
  const mx = ctx.createLinearGradient(-r * 0.12, 0, r * 0.12, 0);
  mx.addColorStop(0, '#18181b');
  mx.addColorStop(0.5, '#3f3f46');
  mx.addColorStop(1, '#18181b');
  ctx.fillStyle = mx;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Vúmetros LED
  for (let i = 0; i < 6; i++) {
    const level = Math.abs(Math.sin(step * 2.4 + i * 0.7)) * (0.45 + vol * 0.55);
    for (let j = 0; j < 5; j++) {
      const on = j / 5 < level;
      const col = j < 3 ? '#22c55e' : j === 3 ? '#facc15' : '#ef4444';
      ctx.fillStyle = on ? col : 'rgba(255,255,255,0.08)';
      ctx.fillRect(-r * 0.09 + (i % 2) * r * 0.1, r * 0.36 - j * r * 0.055, r * 0.032, r * 0.03);
      if (i < 2) ctx.fillRect(-r * 0.09 + i * r * 0.1, r * 0.36 - j * r * 0.055, r * 0.032, r * 0.03);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';

  // Crossfader
  const fx = Math.sin(step * 0.9) * r * 0.055;
  ctx.fillStyle = '#09090b';
  roundRectPath(ctx, -r * 0.09, -r * 0.3, r * 0.18, r * 0.05, r * 0.015);
  ctx.fill();
  roundRectPath(ctx, -r * 0.03 + fx, -r * 0.31, r * 0.06, r * 0.07, r * 0.012);
  ctx.fillStyle = colors.primary;
  ctx.fill();
  ctx.restore();

  // Barras de espectro inferiores
  const bars = 22;
  for (let i = 0; i < bars; i++) {
    const t = i / (bars - 1);
    const x = -r * 0.9 + t * r * 1.8;
    const h = Math.max(0.015, (0.35 + 0.65 * Math.abs(Math.sin(step * 2.6 + i * 0.55))) * r * 0.14 * (0.5 + vol * 0.5));
    ctx.fillStyle = withAlpha(i % 2 === 0 ? colors.primary : colors.secondary, 0.85);
    ctx.fillRect(x, r * 0.88 - h, r * 0.028, h);
  }

  drawStar(ctx, -r * 0.7, -r * 0.76, r * 0.05, '#ffffff', 4, 0.3, step * 0.4);
  drawStar(ctx, r * 0.74, -r * 0.7, r * 0.06, withAlpha(colors.accent, 0.9), 4, 0.3, -step * 0.4);

  ctx.restore();
};

// ============================================================================
// 40. CASETE MIXTAPE (etiqueta con carátula, carretes girando y cinta magnética)
// ============================================================================
export const renderCoverCassetteMixtape: CoverOrbRenderer = (ctx, cx, cy, r, step, colors, vol, img, isLoaded) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(step * 0.85) * 0.045);

  glowCircle(ctx, 0, 0, r * 1.1, colors.secondary, 0.34);

  const bodyW = r * 1.82;
  const bodyH = r * 1.16;

  // Cuerpo del casete
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r * 0.09);
  const bodyGrad = ctx.createLinearGradient(0, -bodyH / 2, 0, bodyH / 2);
  bodyGrad.addColorStop(0, '#3f3f46');
  bodyGrad.addColorStop(0.18, '#27272a');
  bodyGrad.addColorStop(0.82, '#18181b');
  bodyGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  roundRectPath(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r * 0.09);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Tornillos
  const screw = (sx: number, sy: number) => {
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.028, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#71717a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.018, sy - r * 0.01);
    ctx.lineTo(sx + r * 0.018, sy + r * 0.01);
    ctx.stroke();
  };
  screw(-bodyW / 2 + r * 0.075, -bodyH / 2 + r * 0.075);
  screw(bodyW / 2 - r * 0.075, -bodyH / 2 + r * 0.075);
  screw(-bodyW / 2 + r * 0.075, bodyH / 2 - r * 0.085);
  screw(bodyW / 2 - r * 0.075, bodyH / 2 - r * 0.085);

  // Etiqueta adhesiva
  const labelW = bodyW - r * 0.2;
  const labelH = r * 0.56;
  const labelY = -bodyH / 2 + r * 0.13;
  roundRectPath(ctx, -labelW / 2, labelY, labelW, labelH, r * 0.035);
  const labelGrad = ctx.createLinearGradient(0, labelY, 0, labelY + labelH);
  labelGrad.addColorStop(0, '#fef9c3');
  labelGrad.addColorStop(0.5, '#fde68a');
  labelGrad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = labelGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Franja de color superior
  ctx.save();
  roundRectPath(ctx, -labelW / 2, labelY, labelW, labelH, r * 0.035);
  ctx.clip();
  ctx.fillStyle = colors.primary;
  ctx.fillRect(-labelW / 2, labelY, labelW, r * 0.075);
  ctx.fillStyle = withAlpha(colors.secondary, 0.85);
  ctx.fillRect(-labelW / 2, labelY + r * 0.075, labelW, r * 0.022);
  ctx.restore();

  // Miniatura de la carátula dentro de la etiqueta
  const thumb = r * 0.4;
  const thumbX = -labelW / 2 + r * 0.055;
  const thumbY = labelY + r * 0.12;
  drawCoverRect(ctx, img, isLoaded, thumbX, thumbY, thumb, thumb, colors, r * 0.018);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1;
  ctx.strokeRect(thumbX, thumbY, thumb, thumb);

  // Líneas de título escrito a mano
  ctx.strokeStyle = '#78350f';
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.035;
  ctx.beginPath();
  ctx.moveTo(thumbX + thumb + r * 0.06, labelY + r * 0.21);
  ctx.lineTo(thumbX + thumb + r * 0.4, labelY + r * 0.21);
  ctx.stroke();
  ctx.lineWidth = r * 0.02;
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.7)';
  ctx.beginPath();
  ctx.moveTo(thumbX + thumb + r * 0.06, labelY + r * 0.3);
  ctx.lineTo(thumbX + thumb + r * 0.32, labelY + r * 0.3);
  ctx.moveTo(thumbX + thumb + r * 0.06, labelY + r * 0.365);
  ctx.lineTo(thumbX + thumb + r * 0.25, labelY + r * 0.365);
  ctx.stroke();
  ctx.fillStyle = colors.primary;
  ctx.font = `900 ${Math.round(r * 0.075)}px sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('MIXTAPE', labelW / 2 - r * 0.07, labelY + labelH - r * 0.075);

  // Ventana de los carretes
  const winW = r * 1.08;
  const winH = r * 0.32;
  const winY = r * 0.13;
  roundRectPath(ctx, -winW / 2, winY, winW, winH, r * 0.06);
  ctx.fillStyle = '#09090b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cinta magnética entre carretes
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(-winW * 0.25, winY + winH * 0.42, winW * 0.5, winH * 0.2);

  const reelSpin = step * 2.2;
  [-1, 1].forEach(side => {
    const rx = side * winW * 0.265;
    const ry = winY + winH / 2;
    const rr = winH * 0.38;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(reelSpin * (side === -1 ? 1 : 0.82));
    // Cantidad de cinta enrollada (varía con el tiempo)
    const pack = rr * (0.76 + 0.18 * Math.sin(step * 0.5 + side));
    ctx.fillStyle = '#5b3a24';
    ctx.beginPath();
    ctx.arc(0, 0, pack, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f4f4f5';
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.62, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#18181b';
    for (let t = 0; t < 6; t++) {
      const ta = (t / 6) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(ta) * rr * 0.4, Math.sin(ta) * rr * 0.4, rr * 0.09, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e4e4e7';
    ctx.beginPath();
    ctx.arc(0, 0, rr * 0.07, 0, TAU);
    ctx.fill();
    ctx.restore();
  });

  // Cabezal y rodillos inferiores
  ctx.fillStyle = '#52525b';
  roundRectPath(ctx, -r * 0.24, bodyH / 2 - r * 0.22, r * 0.48, r * 0.11, r * 0.025);
  ctx.fill();
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.arc(-r * 0.14, bodyH / 2 - r * 0.165, r * 0.032, 0, TAU);
  ctx.arc(r * 0.14, bodyH / 2 - r * 0.165, r * 0.032, 0, TAU);
  ctx.fill();
  ctx.fillStyle = colors.accent;
  ctx.fillRect(-r * 0.06, bodyH / 2 - r * 0.2, r * 0.12, r * 0.035);

  // Línea de cinta decorativa
  ctx.strokeStyle = withAlpha(colors.primary, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-bodyW / 2 + r * 0.1, bodyH / 2 - r * 0.055);
  ctx.lineTo(bodyW / 2 - r * 0.1, bodyH / 2 - r * 0.055);
  ctx.stroke();

  // Brillo plástico
  const gloss = ctx.createLinearGradient(-bodyW / 2, -bodyH / 2, bodyW / 2, bodyH / 2);
  gloss.addColorStop(0, 'rgba(255,255,255,0.16)');
  gloss.addColorStop(0.25, 'rgba(255,255,255,0)');
  gloss.addColorStop(1, 'rgba(255,255,255,0.05)');
  roundRectPath(ctx, -bodyW / 2, -bodyH / 2, bodyW, bodyH, r * 0.09);
  ctx.fillStyle = gloss;
  ctx.fill();

  drawStar(ctx, -r * 0.78, -r * 0.68, r * 0.06, '#fde68a', 4, 0.3, step * 0.4);
  drawStar(ctx, r * 0.8, r * 0.64, r * 0.05, '#ffffff', 4, 0.3, -step * 0.5);

  ctx.restore();
};
