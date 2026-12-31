import { createHash } from 'node:crypto';

/**
 * Token Sec-MS-GEC v2 que exige el servicio "Leer en voz alta" de Microsoft Edge.
 *
 * El algoritmo v1 (SHA-256 de los tics de Windows + el token) dejó de servir:
 * Microsoft responde HTTP 403 al WebSocket. El v2 antepone el aviso de copyright
 * de Microsoft y calcula, además de SHA-256, un hash de 64 bits ("CS64").
 *
 * Implementación en TypeScript del algoritmo publicado por la comunidad de
 * edge-tts (https://github.com/rany2/edge-tts/issues/490#issuecomment-6126621790).
 * Toda la aritmética de 32 bits usa Math.imul para reproducir el desbordamiento
 * sin perder precisión; los tics de Windows se manejan con BigInt porque superan
 * el entero exacto de JavaScript.
 */

const EDGE_GEC_COPYRIGHT = 'Copyright (C) Microsoft Corporation. All rights reserved.';
const WINDOWS_EPOCH_US = 11_644_473_600n * 1_000_000n;
const GEC_WINDOW_US = 300_000_000n;

function rol16(valor: number): number {
  return ((valor << 16) | (valor >>> 16)) >>> 0;
}

/** Palabras de 32 bits little-endian, completando a una cantidad par. */
function palabrasLe32(data: Buffer): number[] {
  const faltan = data.length % 4;
  const relleno = faltan === 0 ? data : Buffer.concat([data, Buffer.alloc(4 - faltan)]);
  const palabras: number[] = [];
  for (let i = 0; i < relleno.length; i += 4) {
    palabras.push(relleno.readUInt32LE(i));
  }
  if (palabras.length % 2 === 1) palabras.push(0);
  return palabras;
}

/** cadena CS64 "word swap": dos acumuladores que recorren pares de palabras. */
function cs64WordSwap(palabras: number[], claves: number[]): [number, number] {
  const a = (claves[0] | 1) >>> 0;
  const b = (claves[1] | 1) >>> 0;
  let acumulador = 0;
  let ultimo = 0;

  for (let i = 0; i < palabras.length; i += 2) {
    const x = palabras[i];
    const y = palabras[i + 1];

    let t = (Math.imul(rol16(x), 0xEF0569FB) + Math.imul(x, a)) >>> 0;
    t = rol16(t);
    let q = Math.imul(t, 0x76F50F34) >>> 0;
    q = (Math.imul(rol16(q), 0xC3EFEA97) + q) >>> 0;
    acumulador = (acumulador + q) >>> 0;

    t = (Math.imul(rol16(y), 0xC31713DB) + Math.imul(y, b)) >>> 0;
    t = rol16(t);
    q = Math.imul(t, 0x1881CE3C) >>> 0;
    ultimo = (Math.imul(rol16(q), 0x35BD1EC9) + q) >>> 0;
    acumulador = (acumulador + ultimo) >>> 0;
  }

  return [ultimo, acumulador];
}

/** cadena CS64 reversible: mezcla cada par con el estado anterior. */
function cs64Reversible(palabras: number[], claves: number[]): [number, number] {
  const a = (claves[0] | 1) >>> 0;
  const b = (claves[1] | 1) >>> 0;
  let estado = 0;
  let acumulador = 0;

  for (let i = 0; i < palabras.length; i += 2) {
    const x = palabras[i];
    const y = palabras[i + 1];

    estado = Math.imul((estado + x) >>> 0, a) >>> 0;
    for (const constante of [0xCF98B111, 0x87085B9F, 0x12CEB96D, 0x257E1D83]) {
      estado = Math.imul(rol16(estado), constante) >>> 0;
    }

    let t = Math.imul((y + estado) >>> 0, b) >>> 0;
    t = Math.imul(rol16(t), 0xA27416F5) >>> 0;
    t = Math.imul(rol16(t), 0xD38396FF) >>> 0;
    t = rol16(t);

    acumulador = (acumulador + estado) >>> 0;
    estado = Math.imul(rol16(Math.imul(t, 0x7C932B89) >>> 0), 0xBFA49F69) >>> 0;
    acumulador = (acumulador + estado) >>> 0;
  }

  return [estado, acumulador];
}

/** Devuelve el hash CS64 (16 hex) y SHA-256 (64 hex) del mismo bloque de datos. */
function patentHash(data: Buffer): [string, string] {
  const sha256 = createHash('sha256').update(data).digest();
  const palabrasDatos = palabrasLe32(data);
  const palabrasClave = palabrasLe32(sha256);

  const a = cs64WordSwap(palabrasDatos, palabrasClave);
  const b = cs64Reversible(palabrasDatos, palabrasClave);

  const crudo = Buffer.alloc(8);
  crudo.writeUInt32LE((a[0] ^ b[0]) >>> 0, 0);
  crudo.writeUInt32LE((a[1] ^ b[1]) >>> 0, 4);

  return [crudo.toString('hex').toUpperCase(), sha256.toString('hex').toUpperCase()];
}

/**
 * Genera `Sec-MS-GEC` en formato v2 (`16 hex-64 hex`) para el instante dado.
 * Microsoft agrupa el token en ventanas de 5 minutos; dentro de cada ventana
 * el valor es constante. Se exporta la fecha para poder probar vectores fijos.
 */
export function generateEdgeGecToken(fechaUnixMs: number = Date.now()): string {
  const unixUs = BigInt(Math.trunc(fechaUnixMs)) * 1000n;
  const tics = ((unixUs + WINDOWS_EPOCH_US) / GEC_WINDOW_US) * GEC_WINDOW_US * 10n;
  const datos = Buffer.from(
    `${EDGE_GEC_COPYRIGHT}${tics.toString()}6A5AA1D4EAFF4E9FB37E23D68491D6F4`,
    'ascii'
  );
  const [cs64, sha256] = patentHash(datos);
  return `${cs64}-${sha256}`;
}
