import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BluetoothAudioMonitor, sanitizePriority } from '../bluetoothAudioMonitor.ts';
import type { BluetoothAudioDevice, BluetoothPairedDevice } from '../src/types/bluetooth.ts';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function device(id: string, name: string, isBluetooth = true, address = ''): BluetoothAudioDevice {
  return {
    id,
    name,
    deviceDesc: name,
    enumerator: isBluetooth ? 'BTHENUM' : 'HDAUDIO',
    isBluetooth,
    address: isBluetooth ? address : '',
    isDefault: false
  };
}

function pairedDevice(address: string, name: string): BluetoothPairedDevice {
  return { address, name, connected: false, authenticated: true, remembered: true, isAudio: true };
}

async function main() {
  if (process.argv.includes('--real')) {
    const monitor = new BluetoothAudioMonitor();
    monitor.start();
    let snapshot = monitor.getSnapshot();
    try {
      for (let attempt = 0; attempt < 80; attempt++) {
        snapshot = monitor.getSnapshot();
        if (snapshot.active && (snapshot.audioDevices.length > 0 || snapshot.error)) break;
        await delay(100);
      }
      let sameEndpointSwitchOk: boolean | null = null;
      const currentDefault = snapshot.audioDevices.find(item => item.isDefault);
      if (currentDefault) {
        // Se reafirma la salida que ya esta activa: valida IPolicyConfig sin cambiar el audio del usuario.
        sameEndpointSwitchOk = (await monitor.setDefaultNow(currentDefault.id)).ok;
      }

      // Valida las funciones Bluetooth reales sin tocar ningun equipo emparejado.
      (monitor as any).startAutoConnect('020000000000', 'Prueba sin emparejar');
      for (let attempt = 0; attempt < 60; attempt++) {
        if (!(monitor as any).pendingConnect) break;
        await delay(100);
      }
      snapshot = monitor.getSnapshot();
      console.log(JSON.stringify({
        supported: snapshot.supported,
        active: snapshot.active,
        error: snapshot.error,
        defaultDeviceId: snapshot.defaultDeviceId,
        sameEndpointSwitchOk,
        pairedDevices: snapshot.pairedDevices,
        rejectedUnknownAddress: snapshot.lastConnect,
        audioDevices: snapshot.audioDevices.map(item => ({ name: item.name, enumerator: item.enumerator, isBluetooth: item.isBluetooth, isDefault: item.isDefault }))
      }, null, 2));
      if (!snapshot.supported || !snapshot.active || snapshot.error || snapshot.audioDevices.length === 0) {
        throw new Error('El ayudante de audio de Windows no respondio con dispositivos activos.');
      }
      if (sameEndpointSwitchOk === false) {
        throw new Error('Windows rechazo el cambio de salida de audio.');
      }
      if (!snapshot.lastConnect || snapshot.lastConnect.ok) {
        throw new Error('La API Bluetooth no rechazo una direccion inexistente como se esperaba.');
      }
    } finally {
      monitor.stop();
    }
    console.log('OK  ayudante real de Windows y API Bluetooth');
    return;
  }

  // 1. Validacion, direccion Bluetooth y normalizacion de la lista.
  const sanitized = sanitizePriority([
    '  Audifonos  ',
    { id: 'a', name: 'Audífonos' },
    { id: 'a', name: 'Duplicado por id' },
    { id: 'b', name: '  Bocina ', address: 'aa:bb:cc:dd:ee:f0' },
    { id: 'c', name: 'Bocina' },
    { id: 'd', name: 'Sin direccion valida', address: 'no-es-una-mac' },
    null,
    123,
    ...Array.from({ length: 40 }, (_, index) => ({ id: `extra-${index}`, name: `Extra ${index}` }))
  ]);
  assert.equal(sanitized[0].name, 'Audifonos');
  assert.equal(sanitized.filter(item => item.name.toLowerCase() === 'bocina').length, 1);
  assert.equal(sanitized.find(item => item.name === 'Bocina')?.address, 'AABBCCDDEEF0');
  assert.equal(sanitized.find(item => item.name === 'Sin direccion valida')?.address, undefined);
  assert.equal(sanitized.length, 32);
  assert.equal(new Set(sanitized.filter(item => item.id).map(item => item.id)).size, sanitized.filter(item => item.id).length);
  assert.deepEqual(sanitizePriority('no-es-lista'), []);
  console.log('OK  validacion de prioridad y direccion Bluetooth');

  // 2. Simulador del ayudante de Windows: misma interfaz stdin/stdout que el proceso real.
  const runtimeDir = path.join(process.cwd(), '.serchtube-runtime');
  fs.mkdirSync(runtimeDir, { recursive: true });
  const configFile = path.join(runtimeDir, `test-bluetooth-${process.pid}.json`);
  fs.rmSync(configFile, { force: true });

  const wired = device('render-wired', 'Altavoces USB', false);
  const jblAddress = 'A1B2C3D4E501';
  const boseAddress = 'A1B2C3D4E502';
  const jbl = device('render-jbl', 'JBL Flip', true, jblAddress);
  const bose = device('render-bose', 'Bose QC', true, boseAddress);
  const devicesByAddress = new Map([[jblAddress, jbl], [boseAddress, bose]]);
  const monitor = new BluetoothAudioMonitor({ platform: 'win32', configFile, connectRetryMs: 500, connectTimeoutMs: 1000 });
  const internals = monitor as any;
  const commands: Array<{ cmd: string; deviceId?: string; address?: string; requestId?: string }> = [];
  const connectCommands: Array<{ address: string; requestId: string }> = [];
  const connectOutcomes = new Map<string, number>([[jblAddress, 1168], [boseAddress, 1168]]);
  let simulatedDevices: BluetoothAudioDevice[] = [wired];
  let simulatedDefault = wired.id;
  let sentSwitches = 0;
  const simulatedPaired: BluetoothPairedDevice[] = [pairedDevice(jblAddress, jbl.name), pairedDevice(boseAddress, bose.name)];

  const applyState = () => {
    monitor.applyDeviceState({
      audioDevices: simulatedDevices,
      pairedDevices: simulatedPaired.map(paired => ({
        ...paired,
        connected: simulatedDevices.some(item => item.address === paired.address)
      })),
      defaultDeviceId: simulatedDefault,
      updatedAt: Date.now()
    });
  };

  const fakeProc = {
    killed: false,
    stdin: {
      end() {},
      write(line: string, callback?: (error?: Error | null) => void) {
        const command = JSON.parse(line);
        commands.push(command);
        queueMicrotask(() => {
          if (command.cmd === 'setDefault') {
            sentSwitches += 1;
            const target = simulatedDevices.find(item => item.id === command.deviceId);
            if (target) {
              simulatedDefault = target.id;
              internals.resolvePendingSet(String(command.requestId || ''), true, 0);
              applyState();
            } else {
              internals.resolvePendingSet(String(command.requestId || ''), false, -1);
            }
          } else if (command.cmd === 'connect') {
            connectCommands.push({ address: String(command.address), requestId: String(command.requestId) });
            const hr = connectOutcomes.get(String(command.address)) ?? 1168;
            if (hr === 0) {
              const activated = devicesByAddress.get(String(command.address));
              if (activated && !simulatedDevices.some(item => item.id === activated.id)) {
                simulatedDevices = [...simulatedDevices, activated];
                simulatedDefault = wired.id;
                applyState();
              }
            }
            internals.resolvePendingConnect(String(command.requestId), hr);
          }
          callback?.(null);
        });
        return true;
      }
    },
    kill() {
      this.killed = true;
    }
  };

  internals.started = true;
  internals.stopping = false;
  internals.configLoaded = true;
  internals.config = { enabled: true, priority: [] };
  internals.proc = fakeProc;

  try {
    monitor.updateConfig({
      enabled: true,
      priority: [
        { id: jbl.id, name: jbl.name, address: jbl.address },
        { id: bose.id, name: bose.name, address: bose.address }
      ]
    });
    applyState();

    // Sin ninguna salida Bluetooth activa, intenta conectar el #1 y luego el #2 si el #1 esta apagado.
    await delay(760);
    assert.ok(connectCommands.some(command => command.address === jblAddress), 'Debe intentar conectar el favorito #1');
    assert.ok(connectCommands.some(command => command.address === boseAddress), 'Debe probar el favorito #2 si el #1 no responde');
    assert.equal(simulatedDefault, wired.id, 'Un intento fallido no debe cambiar la salida');
    console.log('OK  intenta conectar automaticamente el #1 y rota al #2');

    // La bocina #2 esta encendida: Windows logra conectar A2DP y el audio debe pasar a ella.
    connectOutcomes.set(boseAddress, 0);
    for (let attempt = 0; attempt < 35 && simulatedDefault !== bose.id; attempt++) await delay(100);
    assert.equal(simulatedDefault, bose.id);
    assert.equal(monitor.getSnapshot().matchedPriorityId, bose.id);
    assert.equal(monitor.getSnapshot().lastConnect?.ok, true);
    assert.equal(monitor.getSnapshot().lastSwitch?.automatic, true);
    assert.equal(sentSwitches, 1);
    console.log('OK  conexion A2DP automatica y transferencia de audio al favorito disponible');

    // Al encenderse/conectarse el favorito #1, toma el control.
    simulatedDevices = [wired, bose, jbl];
    simulatedDefault = bose.id;
    applyState();
    await delay(140);
    assert.equal(simulatedDefault, jbl.id);
    assert.equal(sentSwitches, 2);
    assert.equal(monitor.getSnapshot().matchedPriorityId, jbl.id);
    console.log('OK  al conectar el favorito #1, se transfiere el audio');

    // Una eleccion manual se respeta mientras no cambie la conexion.
    const manual = await monitor.setDefaultNow(bose.id);
    assert.equal(manual.ok, true);
    assert.equal(simulatedDefault, bose.id);
    await delay(80);
    applyState();
    await delay(100);
    assert.equal(simulatedDefault, bose.id, 'No debe pelear con una eleccion manual');
    assert.equal(monitor.getSnapshot().lastSwitch?.automatic, false);

    // Al apagarse/desconectarse el favorito #1, pasa el siguiente conectado de la lista.
    simulatedDevices = [wired, bose];
    simulatedDefault = wired.id;
    applyState();
    await delay(120);
    assert.equal(simulatedDefault, bose.id);
    console.log('OK  eleccion manual y relevo al apagarse el favorito');

    // Un equipo con cable nunca se considera favorito Bluetooth.
    simulatedDevices = [wired, bose];
    simulatedDefault = wired.id;
    applyState();
    monitor.updateConfig({
      priority: [
        { id: wired.id, name: wired.name },
        { id: bose.id, name: bose.name, address: bose.address }
      ]
    });
    await delay(120);
    assert.equal(simulatedDefault, bose.id);

    // El estado desactivado guarda la lista, pero no conecta ni cambia el audio.
    simulatedDefault = wired.id;
    applyState();
    monitor.updateConfig({ enabled: false });
    const connectCountWhenDisabled = connectCommands.length;
    await delay(700);
    assert.equal(simulatedDefault, wired.id);
    assert.equal(connectCommands.length, connectCountWhenDisabled, 'Desactivado no debe seguir intentando conexiones');
    assert.equal(monitor.getSnapshot().enabled, false);
    assert.equal(monitor.getConfig().priority.length, 2);

    // Validacion de entradas y persistencia atomica.
    assert.throws(() => monitor.updateConfig({ enabled: 'si' as any }), TypeError);
    assert.throws(() => monitor.updateConfig({ priority: 'mala' as any }), TypeError);
    const reloaded = new BluetoothAudioMonitor({ platform: 'win32', configFile }).getConfig();
    assert.equal(reloaded.enabled, false);
    assert.deepEqual(reloaded.priority, monitor.getConfig().priority);
    console.log('OK  desactivado, validacion y persistencia');
  } finally {
    monitor.stop();
    fs.rmSync(configFile, { force: true });
  }

  console.log('Pruebas Bluetooth completadas.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
