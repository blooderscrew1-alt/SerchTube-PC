#!/usr/bin/env node
/**
 * Limpieza segura de temporales para SerchTube Music.
 *
 * Se ejecuta:
 *   - Automaticamente antes de apagar la PC (lo llama server.ts).
 *   - A mano:  node scripts/limpiar-temporales.mjs
 *
 * Reglas de seguridad (pensadas para CUALQUIER PC):
 *   - Solo borra dentro de la carpeta temporal del sistema y de carpetas
 *     propias de SerchTube (logs y perfiles dedicados SerchTubeEdge*).
 *   - Solo borra archivos sin cambios en los ultimos N dias (7 por defecto).
 *   - No sigue enlaces simbolicos ni junctions.
 *   - Si un archivo esta en uso, lo salta (no rompe programas abiertos).
 *   - Tiene un presupuesto de tiempo (120 s por defecto) para no retrasar
 *     el apagado: si se agota, deja de borrar y termina correctamente.
 *
 * No toca documentos, descargas, cookies, historial, contrasenas ni el perfil
 * personal del navegador. Solo cache/temporales regenerables.
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGS = path.join(RAIZ, 'logs');
const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_POR_DEFECTO = 7;
const SEGUNDOS_POR_DEFECTO = 120;

// Carpetas de cache dentro de un perfil dedicado de SerchTube. Nunca se tocan
// cookies, historial, contrasenas, extensiones ni IndexedDB.
const SUBDIRS_CACHE_PERFIL = [
  'Default/Cache',
  'Default/Code Cache',
  'Default/GPUCache',
  'Default/ShaderCache',
  'Default/GrShaderCache',
  'Default/DawnCache',
  'Default/DawnGraphiteCache',
  'Default/DawnWebGPUCache',
  'Default/Service Worker/CacheStorage',
  'Default/Service Worker/ScriptCache',
  'ShaderCache',
  'GrShaderCache'
];

// Temporales de herramientas que pueden estar en uso mientras corre otro
// proceso (por ejemplo, un agente de IA). No son de SerchTube: no se tocan.
const TEMPORALES_PROTEGIDOS = new Set(['opencode', 'rea-node', 'rea-check']);

function mostrarAyuda() {
  console.log(`Limpieza de temporales de SerchTube Music

Uso:
  node scripts/limpiar-temporales.mjs [opciones]

Opciones:
  --days N           Solo borrar archivos sin cambios en N dias (1-365, defecto ${DIAS_POR_DEFECTO})
  --max-seconds N    Presupuesto maximo de tiempo (5-3600, defecto ${SEGUNDOS_POR_DEFECTO})
  --dry-run          Simular: cuenta lo que borraria sin borrar nada
  --json             Imprimir un resumen JSON (lo usa server.ts)
  --quiet            No imprimir el resumen por consola
  --verbose          Mostrar mas detalle
  --help, -h         Mostrar esta ayuda
`);
}

function parsearArgs(argv) {
  const opciones = {
    days: DIAS_POR_DEFECTO,
    maxSeconds: SEGUNDOS_POR_DEFECTO,
    dryRun: false,
    verbose: false,
    quiet: false,
    json: false,
    help: false
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const [clave, valorInline] = arg.split('=');
    const siguiente = () => (valorInline !== undefined ? valorInline : argv[++i]);

    switch (clave) {
      case '--days':
        opciones.days = Number(siguiente());
        break;
      case '--max-seconds':
        opciones.maxSeconds = Number(siguiente());
        break;
      case '--dry-run':
        opciones.dryRun = true;
        break;
      case '--verbose':
        opciones.verbose = true;
        break;
      case '--quiet':
        opciones.quiet = true;
        break;
      case '--json':
        opciones.json = true;
        break;
      case '--help':
      case '-h':
        opciones.help = true;
        break;
      default:
        if (clave.startsWith('--')) {
          console.warn(`[Limpieza] Opcion desconocida: ${arg} (se ignora)`);
        }
    }
  }

  return opciones;
}

function limitar(valor, minimo, maximo) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return minimo;
  return Math.min(maximo, Math.max(minimo, Math.round(n)));
}

const opts = parsearArgs(process.argv.slice(2));
if (opts.help) {
  mostrarAyuda();
  process.exit(0);
}

const DIAS = limitar(opts.days, 1, 365);
const MAX_SEGUNDOS = limitar(opts.maxSeconds, 5, 3600);
const inicio = Date.now();
const deadline = inicio + MAX_SEGUNDOS * 1000;
const cutoff = inicio - DIAS * DIA_MS;

const stats = {
  archivosRevisados: 0,
  archivosBorrados: 0,
  carpetasBorradas: 0,
  bytesLiberados: 0,
  omitidos: 0,
  errores: 0,
  carpetasRevisadas: 0,
  detenidoPorTiempo: false
};

// Raices permitidas: cualquier borrado fuera de ellas se rechaza.
const raicesPermitidas = new Set();

function normalizarRuta(p) {
  let r = path.resolve(p);
  if (process.platform === 'win32') r = r.toLowerCase();
  return r;
}

function registrarRaiz(p) {
  raicesPermitidas.add(normalizarRuta(p));
}

function dentroDe(raiz, objetivo) {
  const r = normalizarRuta(raiz);
  const o = normalizarRuta(objetivo);
  if (r === o) return true;
  return o.startsWith(r + path.sep);
}

function permitido(p, incluirRaiz = false) {
  const n = normalizarRuta(p);
  for (const raiz of raicesPermitidas) {
    if (n === raiz) return incluirRaiz;
    if (dentroDe(raiz, n)) return true;
  }
  return false;
}

function formatearBytes(bytes) {
  if (!bytes) return '0 B';
  const unidades = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(unidades.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${unidades[i]}`;
}

async function mapLimit(items, limite, fn) {
  if (items.length === 0) return;
  let indice = 0;
  const trabajadores = Array.from(
    { length: Math.min(limite, items.length) },
    async () => {
      while (indice < items.length) {
        const actual = indice++;
        await fn(items[actual]);
      }
    }
  );
  await Promise.all(trabajadores);
}

async function tamanoArbol(ruta) {
  let total = 0;
  const pendientes = [ruta];
  while (pendientes.length > 0) {
    const actual = pendientes.pop();
    let entradas;
    try {
      entradas = await fsp.readdir(actual, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entrada of entradas) {
      if (entrada.isSymbolicLink()) continue;
      const completo = path.join(actual, entrada.name);
      if (entrada.isDirectory()) {
        pendientes.push(completo);
      } else if (entrada.isFile()) {
        try {
          total += (await fsp.lstat(completo)).size;
        } catch {}
      }
    }
  }
  return total;
}

async function borrarArchivo(archivo, limiteMtime) {
  if (Date.now() > deadline) {
    stats.detenidoPorTiempo = true;
    return;
  }
  if (!permitido(archivo)) {
    stats.omitidos++;
    return;
  }

  stats.archivosRevisados++;

  let st;
  try {
    st = await fsp.lstat(archivo);
  } catch {
    stats.omitidos++;
    return;
  }

  if (!st.isFile() || st.isSymbolicLink()) {
    stats.omitidos++;
    return;
  }
  if (st.mtimeMs >= limiteMtime) {
    stats.omitidos++;
    return;
  }

  if (opts.dryRun) {
    stats.archivosBorrados++;
    stats.bytesLiberados += st.size;
    return;
  }

  try {
    await fsp.unlink(archivo);
    stats.archivosBorrados++;
    stats.bytesLiberados += st.size;
  } catch (err) {
    if (err && err.code === 'ENOENT') stats.omitidos++;
    else stats.errores++;
    if (opts.verbose && err) {
      console.warn(`[Limpieza] No se pudo borrar ${archivo}: ${err.code || err.message}`);
    }
  }
}

async function limpiarDirectorio(directorio, limiteMtime, permitirRaiz = false) {
  if (Date.now() > deadline) {
    stats.detenidoPorTiempo = true;
    return;
  }
  if (!permitido(directorio, permitirRaiz)) return;

  let entradas;
  try {
    entradas = await fsp.readdir(directorio, { withFileTypes: true });
  } catch {
    stats.omitidos++;
    return;
  }
  stats.carpetasRevisadas++;

  const archivos = [];
  const carpetas = [];
  for (const entrada of entradas) {
    if (entrada.isSymbolicLink()) continue;
    if (entrada.isDirectory()) {
      carpetas.push(entrada.name);
    } else if (entrada.isFile()) {
      archivos.push(entrada.name);
    }
  }

  await mapLimit(archivos, 16, (nombre) =>
    borrarArchivo(path.join(directorio, nombre), limiteMtime)
  );

  for (const nombre of carpetas) {
    if (Date.now() > deadline) {
      stats.detenidoPorTiempo = true;
      return;
    }
    const completo = path.join(directorio, nombre);

    // No seguir junctions ni enlaces simbolicos.
    try {
      const st = await fsp.lstat(completo);
      if (st.isSymbolicLink()) continue;
    } catch {
      continue;
    }

    await limpiarDirectorio(completo, limiteMtime);

    if (Date.now() > deadline) return;

    // Borrar la carpeta solo si quedo vacia y es antigua.
    try {
      const restantes = await fsp.readdir(completo);
      if (restantes.length === 0) {
        const st = await fsp.lstat(completo);
        if (st.mtimeMs < limiteMtime) {
          if (!opts.dryRun) await fsp.rmdir(completo);
          stats.carpetasBorradas++;
        }
      }
    } catch {}
  }
}

async function borrarArbol(ruta, limiteMtime) {
  if (Date.now() > deadline) {
    stats.detenidoPorTiempo = true;
    return;
  }
  if (!permitido(ruta, true)) return;

  let st;
  try {
    st = await fsp.lstat(ruta);
  } catch {
    return;
  }
  if (st.isSymbolicLink()) return;

  // Si la carpeta se uso hace poco, no se borra entera: solo lo viejo de dentro.
  if (st.mtimeMs >= limiteMtime) {
    if (st.isDirectory()) {
      await limpiarDirectorio(ruta, limiteMtime, true);
    } else {
      await borrarArchivo(ruta, limiteMtime);
    }
    return;
  }

  const tamano = await tamanoArbol(ruta);
  if (opts.dryRun) {
    stats.archivosBorrados++;
    stats.bytesLiberados += tamano;
    return;
  }

  try {
    await fsp.rm(ruta, { recursive: true, force: true, maxRetries: 2 });
    stats.carpetasBorradas++;
    stats.bytesLiberados += tamano;
  } catch (err) {
    stats.errores++;
    if (opts.verbose && err) {
      console.warn(`[Limpieza] No se pudo borrar ${ruta}: ${err.code || err.message}`);
    }
  }
}

function esTemporalSerchTube(nombre) {
  const n = nombre.toLowerCase();
  return (
    n === 'serchtube' ||
    n.startsWith('serchtube-') ||
    n.startsWith('serchtube_') ||
    n.startsWith('serch_') ||
    n.startsWith('edge-shot-serchtube') ||
    n.startsWith('serchtube-install')
  );
}

function esTemporalProtegido(nombre) {
  const n = nombre.toLowerCase();
  if (TEMPORALES_PROTEGIDOS.has(n)) return true;
  if (n.startsWith('opencode-')) return true;
  if (n.startsWith('rea-')) return true;
  return false;
}

async function limpiarTempSistema() {
  const tmp = path.resolve(os.tmpdir());
  registrarRaiz(tmp);

  let entradas;
  try {
    entradas = await fsp.readdir(tmp, { withFileTypes: true });
  } catch {
    return;
  }

  // 1) Restos propios de SerchTube: se pueden borrar con solo 1 dia de antiguedad.
  const limiteSerchTube = Date.now() - DIA_MS;
  for (const entrada of entradas) {
    if (!esTemporalSerchTube(entrada.name)) continue;
    await borrarArbol(path.join(tmp, entrada.name), limiteSerchTube);
  }

  // 2) Temporales generales del sistema: solo si llevan N dias sin tocarse.
  for (const entrada of entradas) {
    if (esTemporalSerchTube(entrada.name)) continue;
    if (esTemporalProtegido(entrada.name)) continue;

    const completo = path.join(tmp, entrada.name);
    if (entrada.isSymbolicLink()) continue;

    if (entrada.isDirectory()) {
      try {
        const st = await fsp.lstat(completo);
        if (st.isSymbolicLink()) continue;
      } catch {
        continue;
      }

      await limpiarDirectorio(completo, cutoff);

      // La carpeta de primer nivel tambien se borra si quedo vacia y es antigua.
      if (Date.now() <= deadline) {
        try {
          if ((await fsp.readdir(completo)).length === 0) {
            const st = await fsp.lstat(completo);
            if (st.mtimeMs < cutoff) {
              if (!opts.dryRun) await fsp.rmdir(completo);
              stats.carpetasBorradas++;
            }
          }
        } catch {}
      }
    } else if (entrada.isFile()) {
      await borrarArchivo(completo, cutoff);
    }
  }
}

async function limpiarLogs() {
  registrarRaiz(LOGS);
  let entradas;
  try {
    entradas = await fsp.readdir(LOGS, { withFileTypes: true });
  } catch {
    return;
  }

  // Los logs activos se estan escribiendo ahora: solo se borran los muy viejos.
  const limite = Date.now() - 30 * DIA_MS;
  for (const entrada of entradas) {
    if (!entrada.isFile() || entrada.isSymbolicLink()) continue;
    if (!/\.log$/i.test(entrada.name)) continue;
    await borrarArchivo(path.join(LOGS, entrada.name), limite);
  }
}

async function limpiarPerfilesSerchTube() {
  const base = process.env.LOCALAPPDATA;
  if (!base) return;

  let entradas;
  try {
    entradas = await fsp.readdir(base, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entrada of entradas) {
    if (!entrada.isDirectory() || entrada.isSymbolicLink()) continue;
    if (!/^SerchTubeEdge/i.test(entrada.name)) continue;

    const perfil = path.join(base, entrada.name);

    // Perfiles apartados por "Reparar perfil": si llevan 30 dias, ya no hacen falta.
    if (/\.bak-\d{8}-\d{6}$/i.test(entrada.name)) {
      registrarRaiz(perfil);
      await borrarArbol(perfil, Date.now() - 30 * DIA_MS);
      continue;
    }

    registrarRaiz(perfil);
    for (const sub of SUBDIRS_CACHE_PERFIL) {
      const objetivo = path.join(perfil, sub);
      try {
        const st = await fsp.lstat(objetivo);
        if (!st.isDirectory() || st.isSymbolicLink()) continue;
      } catch {
        continue;
      }
      await limpiarDirectorio(objetivo, cutoff);
    }
  }
}

async function main() {
  await limpiarTempSistema();
  await limpiarLogs();
  await limpiarPerfilesSerchTube();

  const duracionSegundos = Math.round(((Date.now() - inicio) / 1000) * 10) / 10;
  const resumen = {
    ok: true,
    simulacion: opts.dryRun,
    dias: DIAS,
    segundos: duracionSegundos,
    archivosRevisados: stats.archivosRevisados,
    archivosBorrados: stats.archivosBorrados,
    carpetasBorradas: stats.carpetasBorradas,
    mbLiberados: Math.round((stats.bytesLiberados / (1024 * 1024)) * 10) / 10,
    omitidos: stats.omitidos,
    errores: stats.errores,
    detenidoPorTiempo: stats.detenidoPorTiempo
  };

  const humano =
    `${opts.dryRun ? 'Simulacion: ' : ''}` +
    `${resumen.archivosBorrados} archivos, ` +
    `${formatearBytes(stats.bytesLiberados)} liberados ` +
    `en ${duracionSegundos}s` +
    (resumen.detenidoPorTiempo ? ' (se alcanzo el limite de tiempo)' : '');

  try {
    await fsp.mkdir(LOGS, { recursive: true });
    await fsp.appendFile(
      path.join(LOGS, 'limpieza.log'),
      `[${new Date().toISOString()}] ${humano}\n`,
      'utf8'
    );
  } catch {}

  if (opts.json) {
    console.log(JSON.stringify(resumen));
  } else if (!opts.quiet) {
    console.log(`[Limpieza] ${humano}`);
  }
}

main()
  .catch((err) => {
    console.error(`[Limpieza] Error inesperado: ${err && err.message ? err.message : err}`);
  })
  .finally(() => {
    // Nunca bloquear el apagado por un error de limpieza.
    process.exitCode = 0;
  });
