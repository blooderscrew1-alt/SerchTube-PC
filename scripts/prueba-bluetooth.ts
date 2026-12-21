import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BluetoothAudioMonitor, sanitizePriority } from '../bluetoothAudioMonitor.ts';
import type { BluetoothAudioDevice } from '../src/types/bluetooth.ts';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function device(id: string, name: string, isBluetooth = true): BluetoothAudioDevice {
  return {
    id,
    name,
    deviceDesc: name,
    enumerator: isBluetooth ? 'BTHENUM' : 'HDAUDIO',
    isBluetooth,
    isDefault: false
  };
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
      console.log(JSON.stringify({
        supported: snapshot.supported,
        active: snapshot.active,
        error: snapshot.error,
        defaultDeviceId: snapshot.defaultDeviceId,
        sameEndpointSwitchOk,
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
    console.log('OK  ayudante real de Windows');
    return;
  }

  // 1. Validacion y normalizacion de la lista.
  const sanitized = sanitizePriority([
    '  Audifonos  ',
    { id: 'a', name: 'Audífonos' },
    { id: 'a', name: 'Duplicado por id' },
    { id: '', name: 'Bocina' },
    { id: 'b', name: '  bocina ' },
    null,
    123,
    ...Array.from({ length: 40 }, (_, index) => ({ id: `extra-${index}`, name: `Extra ${index}` }))
  ]);
  assert.equal(sanitized[0].name, 'Audifonos');
  assert.equal(sanitized.filter(item => item.name.toLowerCase() === 'bocina').length, 1);
  assert.equal(sanitized.length, 32);
  assert.equal(new Set(sanitized.filter(item => item.id).map(item => item.id)).size, sanitized.filter(item => item.id).length);
  assert.deepEqual(sanitizePriority('no-es-lista'), []);
  console.log('OK  validacion de prioridad');

  // 2. Simulador del ayudante de Windows: misma interfaz stdin/stdout que el proceso real.
  const runtimeDir = path.join(process.cwd(), '.serchtube-runtime');
  fs.mkdirSync(runtimeDir, { recursive: true });
  const configFile = path.join(runtimeDir, `test-bluetooth-${process.pid}.json`);
  fs.rmSync(configFile, { force: true });

  const wired = device('render-wired', 'Altavoces USB', false);
  const bose = device('render-bose', 'Bose QC');
  const jbl = device('render-jbl', 'JBL Flip');
  const monitor = new BluetoothAudioMonitor({ platform: 'win32', configFile });
  const internals = monitor as any;
  const commands: Array<{ cmd: string; deviceId?: string }> = [];
  let simulatedDevices: BluetoothAudioDevice[] = [wired];
  let simulatedDefault = wired.id;
  let sentSwitches = 0;

  const applyState = () => {
    monitor.applyDeviceState({
      audioDevices: simulatedDevices,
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
        { id: jbl.id, name: jbl.name },
        { id: bose.id, name: bose.name }
      ]
    });
    applyState();
    await delay(100);
    assert.equal(simulatedDefault, wired.id, 'Sin Bluetooth conectado no debe cambiar la salida');
    assert.equal(sentSwitches, 0);

    // Al conectar el segundo favorito, se activa automaticamente.
    simulatedDevices = [wired, bose];
    applyState();
    await delay(100);
    assert.equal(simulatedDefault, bose.id);
    assert.equal(sentSwitches, 1);
    assert.equal(monitor.getSnapshot().lastSwitch?.automatic, true);

    // Al conectar el favorito #1, toma el control.
    simulatedDevices = [wired, bose, jbl];
    applyState();
    await delay(100);
    assert.equal(simulatedDefault, jbl.id);
    assert.equal(sentSwitches, 2);
    assert.equal(monitor.getSnapshot().matchedPriorityId, jbl.id);
    console.log('OK  conexion y jerarquia automatica');

    // Una eleccion manual se respeta mientras no cambie la conexion.
    const manual = await monitor.setDefaultNow(bose.id);
    assert.equal(manual.ok, true);
    assert.equal(simulatedDefault, bose.id);
    await delay(80);
    applyState();
    await delay(100);
    assert.equal(simulatedDefault, bose.id, 'No debe pelear con una eleccion manual');
    assert.equal(monitor.getSnapshot().lastSwitch?.automatic, false);

    // Al desconectarse el favorito #1, pasa el siguiente conectado de la lista.
    simulatedDevices = [wired, bose];
    simulatedDefault = wired.id;
    applyState();
    await delay(100);
    assert.equal(simulatedDefault, bose.id);
    console.log('OK  eleccion manual y relevo al desconectar');

    // Un equipo con cable nunca se considera favorito Bluetooth.
    simulatedDevices = [wired, bose];
    simulatedDefault = wired.id;
    applyState();
    monitor.updateConfig({
      priority: [
        { id: wired.id, name: wired.name },
        { id: bose.id, name: bose.name }
      ]
    });
    await delay(100);
    assert.equal(simulatedDefault, bose.id);

    // El estado desactivado guarda la lista, pero no cambia el audio.
    simulatedDefault = wired.id;
    applyState();
    monitor.updateConfig({ enabled: false });
    await delay(100);
    assert.equal(simulatedDefault, wired.id);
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
