import { generateEdgeGecToken } from '../src/server/edgeGec.ts';

/**
 * Vectores de regresión del token Sec-MS-GEC v2.
 *
 * Si Microsoft vuelve a cambiar el protocolo de "Leer en voz alta", el
 * servidor recibirá 403 y la app caerá a la voz local (no a Google Translate).
 * Estos valores se compararon con edge-tts 7.4.3 para la misma marca de tiempo.
 */
const vectores: Array<{ ms: number; esperado: string }> = [
  {
    ms: 1700000000000,
    esperado: '2CD23A2CA0B2595A-F3C846C370E05F9CC83ACC5F995C5F5D87A4D0F14CE8936A0F902E64099E38A2',
  },
  {
    ms: 1767225599000,
    esperado: '51E6B697CEBD13D7-EA2508760AB3BFDB0BBD30F65D80CF299642FA4018B40FB8F58C2946C2B080E7',
  },
  {
    ms: 1798675200000,
    esperado: '62349204274C19AF-1F9CF8FD807FC65B6195A62536DB12CD5DD06703199FFD2B5591B9A336C16A98',
  },
  {
    ms: 1798700000500,
    esperado: '3214606D85CFE277-76B11B4FB136A1D04BBE43F741F5ECA8156F775D977CF852CFE356EA36FA7859',
  },
];

let fallos = 0;
for (const { ms, esperado } of vectores) {
  const obtenido = generateEdgeGecToken(ms);
  const ok = obtenido === esperado;
  console.log(`${ok ? 'OK  ' : 'FALL'} ${new Date(ms).toISOString()} → ${obtenido}`);
  if (!ok) {
    fallos++;
    console.error(`     Esperado: ${esperado}`);
  }
}

const actual = generateEdgeGecToken();
if (!/^[0-9A-F]{16}-[0-9A-F]{64}$/.test(actual)) {
  fallos++;
  console.error(`FALL Formato del token actual inválido: ${actual}`);
} else {
  console.log(`OK   Token actual: ${actual.slice(0, 24)}… (formato v2)`);
}

if (fallos > 0) {
  console.error(`\n${fallos} prueba(s) fallaron.`);
  process.exit(1);
}
console.log('\nTodas las pruebas del token Sec-MS-GEC v2 pasaron.');
