/**
 * Prueba de integración del servidor REAL de SerchTube con la jerarquía de
 * micrófonos PC / satélites. Usa un puente de audio simulado porque el equipo
 * de pruebas puede no tener VB-Cable; los WebSocket, la política y el relevo
 * entre teléfonos son los del servidor de producción.
 *
 * Ejecutar después de `npm run build`:  npm run prueba-armonia
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.platform !== 'win32') {
  console.log('Prueba de armonía omitida: el puente virtual solo existe en Windows.');
  process.exit(0);
}

const TEST_ROOT = path.join(ROOT, '.serchtube-runtime', 'prueba-armonia');
const DIST_LINK = path.join(TEST_ROOT, 'dist');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function removeTestRoot() {
  try {
    // El enlace al dist real se quita primero: nunca se debe borrar el dist del proyecto.
    if (fs.existsSync(DIST_LINK) && fs.lstatSync(DIST_LINK).isSymbolicLink()) fs.unlinkSync(DIST_LINK);
  } catch {}
  try { fs.rmSync(TEST_ROOT, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }); } catch {}
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitUntil(check, label, timeout = 7000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await check()) return;
    await sleep(60);
  }
  throw new Error(`Tiempo agotado esperando: ${label}`);
}

async function main() {
  removeTestRoot();
  fs.mkdirSync(path.join(TEST_ROOT, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(TEST_ROOT, '.serchtube-runtime'), { recursive: true });
  fs.symlinkSync(path.join(ROOT, 'dist'), DIST_LINK, 'junction');
  fs.writeFileSync(
    path.join(TEST_ROOT, 'scripts', 'virtual-mic-bridge.ps1'),
    [
      'param([int]$SampleRate = 16000)',
      '[Console]::Out.WriteLine("READY|CABLE Input (prueba)")',
      '[Console]::Out.Flush()',
      '$stream = [Console]::OpenStandardInput()',
      '$buffer = New-Object byte[] 4096',
      'while ($stream.Read($buffer, 0, $buffer.Length) -gt 0) { }',
      ''
    ].join('\r\n'),
    'utf8'
  );

  const port = await getFreePort();
  const base = `http://127.0.0.1:${port}`;
  const wsBase = `ws://127.0.0.1:${port}/ws`;
  const logs = [];
  const server = spawn(process.execPath, [path.join(DIST_LINK, 'server.cjs')], {
    cwd: TEST_ROOT,
    env: { ...process.env, PORT: String(port), NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });
  server.stdout.on('data', data => logs.push(String(data)));
  server.stderr.on('data', data => logs.push(String(data)));
  const sockets = new Set();

  const api = async route => {
    const response = await fetch(`${base}${route}`);
    assert.equal(response.status, 200, `GET ${route}`);
    return response.json();
  };

  async function connect(role, nodeId, room) {
    const ws = new WebSocket(wsBase);
    const messages = [];
    sockets.add(ws);
    ws.on('message', raw => {
      try { messages.push(JSON.parse(raw.toString())); } catch {}
    });
    ws.on('close', () => sockets.delete(ws));
    await new Promise((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('error', reject);
    });
    ws.send(JSON.stringify({
      type: role === 'master' ? 'register_master' : 'register_satellite',
      nodeId,
      nodeName: nodeId,
      role,
      room
    }));
    await sleep(180);
    return { ws, messages, nodeId, room };
  }

  async function waitMessage(client, predicate, label, timeout = 6000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const found = client.messages.find(predicate);
      if (found) return found;
      await sleep(50);
    }
    throw new Error(`Sin mensaje esperado: ${label}`);
  }

  async function setPolicy(pc, priority, pcMicActive) {
    pc.messages.length = 0;
    pc.ws.send(JSON.stringify({
      type: 'mic_policy',
      micPriority: priority,
      pcMicActive,
      role: 'master',
      nodeId: pc.nodeId,
      room: pc.room
    }));
    await waitMessage(pc, m => m.type === 'mic_policy_ack', 'mic_policy_ack');
  }

  async function startDirect(phone) {
    phone.messages.length = 0;
    phone.ws.send(JSON.stringify({
      type: 'direct_mic_start',
      nodeId: phone.nodeId,
      nodeName: phone.nodeId,
      room: phone.room,
      sampleRate: 16000
    }));
    return waitMessage(phone, m => m.type === 'direct_mic_state', `direct_mic_state de ${phone.nodeId}`, 10000);
  }

  async function stopDirect(phone) {
    phone.ws.send(JSON.stringify({ type: 'direct_mic_stop', nodeId: phone.nodeId }));
    await waitUntil(async () => !(await api('/api/virtual-mic/status')).active, `${phone.nodeId} termine`);
  }

  async function wakeWord(phone) {
    phone.messages.length = 0;
    phone.ws.send(JSON.stringify({
      type: 'command',
      commandType: 'ACTIVATE_MIC',
      action: 'activate_mic',
      songQuery: 'activa tu micrófono',
      rawSpokenText: 'activa tu micrófono',
      activateMic: true,
      payload: {
        action: 'activate_mic',
        commandType: 'ACTIVATE_MIC',
        activateMic: true,
        hostMicActive: true,
        startListening: true,
        wakeWord: 'música'
      },
      nodeId: phone.nodeId,
      senderName: phone.nodeId,
      timestamp: Date.now()
    }));
    const ack = await waitMessage(phone, m => m.type === 'command_ack', `ACK de despertar para ${phone.nodeId}`);
    assert.equal(ack.success, true);
  }

  try {
    await waitUntil(async () => {
      try { return (await fetch(`${base}/api/health`)).ok; } catch { return false; }
    }, 'servidor de prueba', 15000);

    /* A. PC primero: PC en espera, despierta por teléfono 1, teléfono 2 espera. */
    const roomA = 'armonia-a';
    const pcA = await connect('master', 'pc-a', roomA);
    const phoneA1 = await connect('satellite', 'phone-a1', roomA);
    const phoneA2 = await connect('satellite', 'phone-a2', roomA);
    await setPolicy(pcA, 'pc_first', false);
    let state = await startDirect(phoneA1);
    assert.equal(state.ok, true);
    assert.equal(state.active, true);
    await wakeWord(phoneA1);
    await waitMessage(pcA, m => m.event === 'ACTIVATE_MIC' && m.nodeId === phoneA1.nodeId, 'ACTIVATE_MIC en PC A');
    pcA.messages.length = 0;
    await setPolicy(pcA, 'pc_first', true); // La PC ya quedó escuchando la orden.
    assert.equal((await api('/api/virtual-mic/status')).nodeId, phoneA1.nodeId, 'el cambio de política no debe cortar el stream activo');
    state = await startDirect(phoneA2);
    assert.equal(state.active, false);
    assert.equal(state.error, 'PC_MIC_PRIORITY');
    assert.equal((await api('/api/virtual-mic/status')).nodeId, phoneA1.nodeId, 'el teléfono 2 no debe desplazar al 1');
    await stopDirect(phoneA1);
    await setPolicy(pcA, 'pc_first', false); // La ventana de orden de la PC terminó.
    state = await startDirect(phoneA2);
    assert.equal(state.active, true);
    await stopDirect(phoneA2);
    console.log('OK A. PC primero: despertar por teléfono, bloqueo del segundo y relevo al quedar libre.');
    [pcA, phoneA1, phoneA2].forEach(c => c.ws.close());

    /* B. PC primero: PC ocupada; el teléfono puede despertarla pero no transmitir. */
    const roomB = 'armonia-b';
    const pcB = await connect('master', 'pc-b', roomB);
    const phoneB = await connect('satellite', 'phone-b', roomB);
    await setPolicy(pcB, 'pc_first', true);
    state = await startDirect(phoneB);
    assert.equal(state.active, false);
    assert.equal(state.error, 'PC_MIC_PRIORITY');
    await wakeWord(phoneB);
    await waitMessage(pcB, m => m.event === 'ACTIVATE_MIC' && m.nodeId === phoneB.nodeId, 'ACTIVATE_MIC en PC B');
    assert.equal((await api('/api/virtual-mic/status')).active, false);
    await setPolicy(pcB, 'pc_first', false);
    state = await startDirect(phoneB);
    assert.equal(state.active, true);
    await stopDirect(phoneB);
    console.log('OK B. PC primero con PC ocupada: micrófono directo bloqueado, despertar igualmente entregado.');
    [pcB, phoneB].forEach(c => c.ws.close());

    /* C. PC primero: al desconectarse la PC no queda pegada la prioridad. */
    const roomC = 'armonia-c';
    const pcC = await connect('master', 'pc-c', roomC);
    const phoneC = await connect('satellite', 'phone-c', roomC);
    await setPolicy(pcC, 'pc_first', true);
    assert.equal((await api('/api/mic-priority')).pcMicActive, true);
    pcC.ws.close();
    await waitUntil(async () => (await api('/api/mic-priority')).pcMicActive === false, 'liberar prioridad al cerrar PC C');
    state = await startDirect(phoneC);
    assert.equal(state.active, true);
    await stopDirect(phoneC);
    console.log('OK C. Desconexión de la PC: pcMicActive se libera y el teléfono puede transmitir.');
    phoneC.ws.close();

    /* D. Satélites primero: un segundo satélite toma el relevo y el primero se detiene. */
    const roomD = 'armonia-d';
    const pcD = await connect('master', 'pc-d', roomD);
    const phoneD1 = await connect('satellite', 'phone-d1', roomD);
    const phoneD2 = await connect('satellite', 'phone-d2', roomD);
    await setPolicy(pcD, 'satellite_first', false);
    state = await startDirect(phoneD1);
    assert.equal(state.active, true);
    await wakeWord(phoneD1);
    await waitMessage(pcD, m => m.event === 'ACTIVATE_MIC' && m.nodeId === phoneD1.nodeId, 'ACTIVATE_MIC en PC D');
    phoneD1.messages.length = 0;
    pcD.messages.length = 0;
    state = await startDirect(phoneD2);
    assert.equal(state.active, true);
    const replaced = await waitMessage(
      phoneD1,
      m => m.type === 'direct_mic_state' && m.active === false && m.error === 'REPLACED',
      'aviso REPLACED al teléfono D1'
    );
    assert.equal(replaced.error, 'REPLACED');
    await waitMessage(pcD, m => m.type === 'direct_mic_status' && m.active === true && m.nodeId === phoneD2.nodeId, 'estado activo del teléfono D2');
    assert.equal((await api('/api/virtual-mic/status')).nodeId, phoneD2.nodeId);
    await stopDirect(phoneD2);
    console.log('OK D. Satélites primero: el segundo teléfono toma el relevo y el primero recibe REPLACED.');
    [pcD, phoneD1, phoneD2].forEach(c => c.ws.close());

    /* E. Cierre inesperado del teléfono que transmite: el micrófono virtual queda libre. */
    const roomE = 'armonia-e';
    const pcE = await connect('master', 'pc-e', roomE);
    const phoneE = await connect('satellite', 'phone-e', roomE);
    await setPolicy(pcE, 'pc_first', false);
    state = await startDirect(phoneE);
    assert.equal(state.active, true);
    phoneE.ws.close();
    await waitUntil(async () => !(await api('/api/virtual-mic/status')).active, 'liberar micrófono al cerrar teléfono E');
    pcE.ws.close();
    await waitUntil(async () => (await api('/api/mic-priority')).pcMicActive === false, 'liberar prioridad al cerrar PC E');
    console.log('OK E. Desconexión inesperada del teléfono: el micrófono virtual se libera.');

    /* F. Controles táctiles: acciones directas no bloqueadas por turno/deduplicación. */
    const roomF = 'armonia-f';
    const pcF = await connect('master', 'pc-f', roomF);
    const phoneF = await connect('satellite', 'phone-f', roomF);
    const controles = [
      { action: 'pause', query: '', event: 'PAUSE' },
      { action: 'resume', query: '', event: 'RESUME' },
      { action: 'skip', query: 'Siguiente', event: 'NEXT' },
      { action: 'skip', query: 'Siguiente', event: 'NEXT' },
      { action: 'previous', query: 'Anterior', event: 'PREV' },
      { action: 'volume', query: '47', event: 'SET_VOLUME', extra: { value: 47, volume: 47, level: 47, percent: 47, vol100: 47, vol15: 7 } },
      { action: 'mute', query: 'Silenciar', event: 'MUTE', extra: { isMuted: true } },
      { action: 'play', query: 'Reanudar música', event: 'RESUME' }
    ];
    for (const control of controles) {
      pcF.messages.length = 0;
      phoneF.messages.length = 0;
      phoneF.ws.send(JSON.stringify({
        type: 'command',
        directControl: true,
        payload: {
          action: control.action,
          query: control.query,
          directControl: true,
          ...(control.extra || {})
        },
        nodeId: phoneF.nodeId,
        senderName: phoneF.nodeId,
        timestamp: Date.now()
      }));
      const event = await waitMessage(pcF, m => m.event === control.event, `evento ${control.event} del control táctil`, 2000);
      assert.equal(event.event, control.event);
      const ack = await waitMessage(phoneF, m => m.type === 'command_ack', `ACK de ${control.action}`);
      assert.equal(ack.success, true);
      assert.ok(!String(ack.message || '').includes('Turno en curso'), `El control ${control.action} no debe quedar bloqueado por turno`);
    }
    console.log('OK F. Controles táctiles: pausa, reanudar, siguiente x2, anterior, volumen, mute y play llegan al PC sin bloqueo de turno.');
    [pcF, phoneF].forEach(c => c.ws.close());

    console.log('Armonía PC/satélites: 6 escenarios de integración superados.');
  } catch (error) {
    console.error('FALLÓ la prueba de armonía:', error.message);
    if (logs.length) console.error(logs.join('').slice(-3000));
    process.exitCode = 1;
  } finally {
    for (const ws of sockets) {
      try { ws.terminate(); } catch {}
    }
    try { server.kill(); } catch {}
    await sleep(400);
    removeTestRoot();
  }
}

await main();
