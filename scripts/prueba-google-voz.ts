/**
 * Prueba sin red del corrector de Google usado por la búsqueda de voz.
 * Se simulan las respuestas de Google Suggest (Web y YouTube).
 */
import assert from 'node:assert/strict';
import { correctQueryWithGoogle } from '../googleSearchCorrector.ts';

const fetchOriginal = globalThis.fetch;

function mockSuggestions(chrome: string[], youtube: string[] = []) {
  globalThis.fetch = (async (input: any) => {
    const url = String(input);
    if (url.includes('client=chrome')) {
      return { ok: true, json: async () => ['consulta', chrome] } as any;
    }
    if (url.includes('client=youtube')) {
      const payload = JSON.stringify(['consulta', youtube.map(text => [text])]);
      return { ok: true, text: async () => `window.google.ac.h(${payload})` } as any;
    }
    throw new Error('URL inesperada en la prueba: ' + url);
  }) as typeof fetch;
}

try {
  mockSuggestions(['neverita']);
  const typo = await correctQueryWithGoogle('neberita');
  assert.equal(typo.changed, true);
  assert.equal(typo.correctedQuery, 'neverita');
  assert.equal(typo.source, 'google_chrome');

  mockSuggestions(['correccion typo qwert'], ['correccion typo qwert']);
  const simple = await correctQueryWithGoogle('correccion typo qwer');
  assert.equal(simple.changed, true);
  assert.equal(simple.correctedQuery, 'correccion typo qwert');

  mockSuggestions(['bad bunny neverita test'], ['bad bunny neverita test']);
  const multi = await correctQueryWithGoogle('bad boni neverita test');
  assert.equal(multi.changed, true);
  assert.equal(multi.correctedQuery, 'bad bunny neverita test');

  mockSuggestions(['otra cosa totalmente distinta'], ['otra cosa totalmente distinta']);
  const intact = await correctQueryWithGoogle('artista original unico');
  assert.equal(intact.changed, false);
  assert.equal(intact.correctedQuery, 'artista original unico');
  assert.equal(intact.source, 'verified_intact');

  mockSuggestions(['consulta exacta de prueba'], ['consulta exacta de prueba']);
  const exact = await correctQueryWithGoogle('consulta exacta de prueba');
  assert.equal(exact.changed, false);
  assert.equal(exact.correctedQuery, 'consulta exacta de prueba');

  console.log('Google voz: 5 pruebas del corrector OK');
} finally {
  globalThis.fetch = fetchOriginal;
}
