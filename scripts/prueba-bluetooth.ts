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

      snapshot = monitor.getSnapshot();
      console.log(JSON.stringify({
        supported: snapshot.supported,
        active: snapshot.active,
        error: snapshot.error,
        defaultDeviceId: snapshot.defaultDeviceId,
        sameEndpointSwitchOk,
        pairedDevices: snapshot.pairedDevices,
        audioDevices: snapshot.audioDevices.map(item => ({ name: item.name, enumerator: item.enumerator, isBluetooth: item.isBluetooth, isDefault: item.isDefault }))
      }, null, 2));
      if (!snapshot.supported || !snapshot.active || snapshot.error || snapshot.audioDevices.length === 0) {
        throw new Error('El ayudante de audio de Windows no respondio con dispositivos activos.');
      }
      if (sameEndpointSwitchOk === false) {
        throw new Error('Windows rechazo el cambio de salida de audio.');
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
  const monitor = new BluetoothAudioMonitor({ platform: 'win32', configFile });
  const internals = monitor as any;
  const commands: Array<{ cmd: string; deviceId?: string; address?: string; requestId?: string }> = [];
  let simulateReject = false;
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
            if (simulateReject) {
              internals.resolvePendingSet(String(command.requestId || ''), false, -1);
            } else {
              const target = simulatedDevices.find(item => item.id === command.deviceId);
              if (target) {
                simulatedDefault = target.id;
                internals.resolvePendingSet(String(command.requestId || ''), true, 0);
                applyState();
              } else {
                internals.resolvePendingSet(String(command.requestId || ''), false, -1);
              }
            }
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

    // Sin salidas Bluetooth activas no se fuerza ninguna conexion ni se toca el audio.
    await delay(450);
    assert.equal(commands.length, 0, 'No debe enviar ordenes de conexion ni cambios sin un favorito conectado');
    assert.equal(simulatedDefault, wired.id, 'La salida activa no debe cambiar');
    console.log('OK  no intenta conectar ni interrumpe el audio si no hay favorito conectado');

    // La bocina #2 se conecta por su cuenta: el audio pasa a ella una sola vez.
    simulatedDevices = [wired, bose];
    simulatedDefault = wired.id;
    applyState();
    await delay(160);
    assert.equal(simulatedDefault, bose.id);
    assert.equal(monitor.getSnapshot().matchedPriorityId, bose.id);
    assert.equal(monitor.getSnapshot().lastSwitch?.automatic, true);
    assert.equal(sentSwitches, 1);
    console.log('OK  al conectarse un favorito, el audio se transfiere una vez');

    // Si Windows revierte la salida sin que cambie la conexion, no se pelea en bucle.
    simulateReject = true;
    simulatedDefault = wired.id;
    for (let i = 0; i < 4; i++) {
      applyState();
      await delay(80);
    }
    assert.equal(sentSwitches, 1, 'No debe repetir el cambio de salida sobre el mismo estado de conexion');
    assert.equal(simulatedDefault, wired.id);
    simulateReject = false;
    simulatedDefault = bose.id;
    applyState();
    await delay(80);
    console.log('OK  no repite cambios de salida ni corta el audio en bucle');

    // Al conectarse el favorito #1, toma el control una vez.
    simulatedDevices = [wired, bose, jbl];
    simulatedDefault = bose.id;
    applyState();
    await delay(160);
    assert.equal(simulatedDefault, jbl.id);
    assert.equal(sentSwitches, 2);
    assert.equal(monitor.getSnapshot().matchedPriorityId, jbl.id);
    console.log('OK  al conectar el favorito #1, se transfiere el audio');

    // Un cambio automatico rechazado no se reintenta en bucle.
    simulatedDevices = [wired, bose];
    simulatedDefault = wired.id;
    simulateReject = true;
    applyState();
    await delay(400);
    assert.equal(sentSwitches, 3, 'Solo un intento automatico por cambio de conexion');
    assert.equal(simulatedDefault, wired.id);
    assert.equal(monitor.getSnapshot().lastSwitch?.ok, false);
    simulateReject = false;
    for (let i = 0; i < 3; i++) {
      applyState();
      await delay(80);
    }
    assert.equal(sentSwitches, 3, 'Un fallo automatico no debe generar reintentos infinitos');
    simulatedDevices = [wired, bose, jbl];
    simulatedDefault = bose.id;
    applyState();
    await delay(160);
    assert.equal(simulatedDefault, jbl.id);
    console.log('OK  un cambio automatico fallido no genera reintentos en bucle');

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
    await delay(160);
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
    await delay(160);
    assert.equal(simulatedDefault, bose.id);

    // El estado desactivado guarda la lista, pero no cambia el audio.
    simulatedDefault = wired.id;
    applyState();
    monitor.updateConfig({ enabled: false });
    const switchesWhenDisabled = sentSwitches;
    await delay(500);
    assert.equal(simulatedDefault, wired.id);
    assert.equal(sentSwitches, switchesWhenDisabled, 'Desactivado no debe cambiar la salida');
    assert.equal(monitor.getSnapshot().enabled, false);
    assert.equal(monitor.getConfig().priority.length, 2);
    assert.equal(commands.some(command => command.cmd === 'connect'), false, 'Nunca debe enviar ordenes de conexion Bluetooth');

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
