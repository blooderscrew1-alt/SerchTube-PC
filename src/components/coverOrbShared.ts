// Helpers compartidos por los orbes que integran la carátula de la canción actual.
export type OrbColors = { primary: string; secondary: string; accent: string };

export type CoverOrbRenderer = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  step: number,
  colors: OrbColors,
  vol: number,
  img: HTMLImageElement | null,
  isLoaded: boolean
) => void;

export const TAU = Math.PI * 2;

/** PRNG determinista para partículas estables entre cuadros. */
export function prand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Convierte un color hexadecimal (#rgb o #rrggbb) a rgba con el alfa indicado. */
export function withAlpha(hex: string, alpha: number): string {
  const clean = (hex || '').replace('#', '').trim();
  let h = clean;
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length === 6 && /^[0-9a-f]+$/i.test(h)) {
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  return hex || `rgba(255,255,255,${alpha})`;
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  const rr = Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawFallbackArt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: OrbColors
) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, colors.secondary || '#7c3aed');
  grad.addColorStop(0.55, colors.primary || '#0ea5e9');
  grad.addColorStop(1, '#09090f');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Nota musical estilizada como respaldo elegante
  const u = Math.min(w, h);
  const nx = x + w / 2;
  const ny = y + h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(nx - u * 0.14, ny + u * 0.14, u * 0.12, u * 0.09, -0.35, 0, TAU);
  ctx.ellipse(nx + u * 0.16, ny + u * 0.05, u * 0.12, u * 0.09, -0.35, 0, TAU);
  ctx.fill();
  ctx.fillRect(nx - u * 0.05, ny - u * 0.24, u * 0.06, u * 0.39);
  ctx.fillRect(nx + u * 0.25, ny - u * 0.33, u * 0.06, u * 0.39);
  ctx.beginPath();
  ctx.moveTo(nx - u * 0.05, ny - u * 0.24);
  ctx.lineTo(nx + u * 0.31, ny - u * 0.34);
  ctx.lineTo(nx + u * 0.31, ny - u * 0.24);
  ctx.lineTo(nx - u * 0.05, ny - u * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Pinta la carátula cubriendo exactamente el rectángulo (recorte tipo object-fit: cover). */
export function paintCoverFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  isLoaded: boolean,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: OrbColors
) {
  if (img && isLoaded && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const targetAspect = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgAspect > targetAspect) {
      sw = img.naturalHeight * targetAspect;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / targetAspect;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  } else {
    drawFallbackArt(ctx, x, y, w, h, colors);
  }
}

/** Carátula dentro de un rectángulo con esquinas redondeadas. */
export function drawCoverRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  isLoaded: boolean,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: OrbColors,
  radius = 0
) {
  ctx.save();
  if (radius > 0) {
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  paintCoverFitted(ctx, img, isLoaded, x, y, w, h, colors);
  ctx.restore();
}

/** Carátula circular centrada en (x, y). */
export function drawCoverCircle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  isLoaded: boolean,
  x: number,
  y: number,
  radius: number,
  colors: OrbColors,
  borderColor?: string,
  borderWidth = 0
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.clip();
  paintCoverFitted(ctx, img, isLoaded, x - radius, y - radius, radius * 2, radius * 2, colors);
  ctx.restore();

  if (borderWidth > 0) {
    ctx.save();
    ctx.strokeStyle = borderColor || colors.primary;
    ctx.lineWidth = borderWidth;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

/** Halo radial suave. */
export function glowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 0.55
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(0.55, withAlpha(color, alpha * 0.35));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

/** Estrella / destello de 4 o 5 puntas. */
export function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  color: string,
  points = 4,
  innerRatio = 0.35,
  rotation = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? outer : outer * innerRatio;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Corazón sencillo (usado por el orbe romántico). */
export function heartPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.85, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.85, x + s * 0.9, y - s * 0.25, x, y + s * 0.3);
  ctx.closePath();
}

/** Hexágono regular (flat-top) centrado en (x, y). */
export function hexPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation = 0
) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = rotation + (i * TAU) / 6;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Traza un polígono a partir de una lista de puntos [x, y]. */
export function polygonPath(ctx: CanvasRenderingContext2D, points: Array<[number, number]>) {
  ctx.beginPath();
  points.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}
