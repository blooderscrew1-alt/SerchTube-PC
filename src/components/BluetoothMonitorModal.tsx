import React, { useState, useEffect, useRef } from 'react';
import { bluetoothAudioMonitor } from '../../../bluetoothAudioMonitor.ts';

export interface BluetoothPriorityEntry {
  id: string;
  name: string;
  connected?: boolean;
  isDefault?: boolean;
}

export interface BluetoothMonitorConfig {
  enabled: boolean;
  priority: BluetoothPriorityEntry[];
}

export interface BluetoothDeviceInfo {
  name: string;
  endpointId?: string;
  hasAudioEndpoint: boolean;
  connected?: boolean;
}

export interface BluetoothSnapshot {
  supported: boolean;
  active: boolean;
  platform: string;
  enabled: boolean;
  priority: Array<BluetoothPriorityEntry & { connected: boolean; isDefault: boolean }>;
  audioDevices: BluetoothAudioDevice[];
  bluetoothDevices: BluetoothDeviceInfo[];
  defaultDeviceId: string;
  matchedPriorityId: string | null;
  lastSwitch: BluetoothLastSwitch | null;
  error: string | null;
  updatedAt: number;
}

export interface BluetoothLastSwitch {
  at: number;
  ok: boolean;
  name: string;
  automatic: boolean;
  message?: string;
}

export interface BluetoothAudioDevice {
  id: string;
  name: string;
  deviceDesc: string;
  enumerator: string;
  isBluetooth: boolean;
  isDefault: boolean;
}

export const useBluetoothMonitor = () => {
  const [snapshot, setSnapshot] = useState<BluetoothSnapshot>(bluetoothAudioMonitor.getSnapshot());
  const [config, setConfig] = useState<BluetoothMonitorConfig>(bluetoothAudioMonitor.getConfig());

  // Sync config changes back to monitor whenever config changes
  useEffect(() => {
    bluetoothAudioMonitor.updateConfig(config);
    setSnapshot(bluetoothAudioMonitor.getSnapshot());
  }, [config]);

  const refresh = () => {
    setSnapshot(bluetoothAudioMonitor.refresh());
  };

  const setDefaultNow = async (deviceId: string) => {
    setSnapshot(bluetoothAudioMonitor.setDefaultNow(deviceId));
  };

  const toggleEnabled = (enabled: boolean) => {
    bluetoothAudioMonitor.updateConfig({ enabled });
    setConfig({ enabled, priority: config.priority });
    setSnapshot(bluetoothAudioMonitor.getSnapshot());
  };

  const reorderPriority = (newPriority: BluetoothPriorityEntry[]) => {
    setConfig({ enabled: config.enabled, priority: newPriority });
    setSnapshot(bluetoothAudioMonitor.getSnapshot());
  };

  return {
    snapshot,
    config,
    refresh,
    setDefaultNow,
    toggleEnabled,
    reorderPriority,
  };
};

const BluetoothMonitorModal: React.FC = () => {
  const {
    snapshot,
    config,
    refresh,
    setDefaultNow,
    toggleEnabled,
    reorderPriority,
  } = useBluetoothMonitor();

  // If not supported (not Windows), show message
  if (!snapshot.supported) {
    return (
      <div className="p-6 text-center text-gray-400">
        <h3 className="mb-2">Monitor Bluetooth</h3>
        <p className="mb-4">No disponible en esta plataforma</p>
        <p className="text-sm">El monitor de dispositivos Bluetooth solo está disponible en Windows.</p>
      </div>
    );
  }

  const devices = snapshot.audioDevices;
  const bluetoothDevices = snapshot.bluetoothDevices;
  const priority = snapshot.priority;
  const defaultDeviceId = snapshot.defaultDeviceId;
  const lastSwitch = snapshot.lastSwitch;
  const error = snapshot.error;

  // Get PnP names for detection
  const pnpNames = snapshot.bluetoothPnpNames || [];

  // Format a device for the priority list
  const formatPriorityDevice = (entry: BluetoothPriorityEntry): { id: string; name: string; device: BluetoothAudioDevice | null } => {
    const device = devices.find(d => d.id === entry.id || d.name === entry.name);
    return { id: entry.id, name: entry.name, device };
  };

  // Ref inputs for adding new device
  const deviceNameRef = useRef<HTMLInputElement>(null);
  const deviceIdRef = useRef<HTMLInputElement>(null);

  return (
    <div className="fixed inset-0 z-50 backdrop-blur-sm bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-gray-900 rounded-xl border border-gray-700 max-h-screen overflow-y-auto">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">Monitor de Dispositivos Bluetooth</h2>
          <p className="text-sm text-gray-400">Cambio automático al dispositivo de audio favorito conectado</p>
        </div>

        {/* Status Bar */}
        <div className="p-4 bg-gray-800 rounded-t-xl mb-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-300">Estado</span>
            <span className={`text-sm font-medium ${snapshot.active ? 'text-green-400' : 'text-red-500'}`}>
              {snapshot.active ? 'Activo' : 'Inactivo'}
            </span>
          </div>
          <div className="mt-2 text-xs text-gray-400">
            <span>Plataforma:</span> {snapshot.platform}
            <br />
            <span>Dispositivo predeterminado:</span> {snapshot.defaultDeviceId ? 'Configurado' : 'Ninguno'}
          </div>
        </div>

        {/* Enabled Toggle */}
        <div className="p-4 bg-gray-800 rounded-b border-t border-gray-700 mb-4">
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => toggleEnabled(e.target.checked)}
              className="w-4 h-4 rounded bg-blue-600 border-gray-600 cursor-pointer"
            />
            <span className="ml-3 text-white">Habilitar monitor Bluetooth</span>
          </label>
          <p className="mt-1 text-xs text-gray-400">El monitor cambiara automáticamente la salida de audio al dispositivo de mayor prioridad conectado.</p>
        </div>

        {/* Priority List */}
        <div className="p-4 h-64 overflow-y-auto space-y-2">
          {priority.length === 0 ? (
            <p className="text-sm text-gray-500">No hay dispositivos en la prioridad. Agrega dispositivos abajo.</p>
          ) : (
            <div className="space-y-1">
              {priority.map((entry, index) => {
                const { id, name } = formatPriorityDevice(entry);
                const device = devices.find(d => d.id === id || d.name === name);
                const isConnected = device?.isBluetooth && device.id === defaultDeviceId;
                const isDefault = device?.isDefault;

                return (
                  <div
                    key={index}
                    className={`flex items-center px-3 py-2 rounded-lg ${
                      isConnected ? 'bg-blue-500/20' : 'bg-gray-800'
                    } ${isDefault ? 'border-green-500/30' : ''}`}
                  >
                    <span className={`w-8 text-center text-xs font-medium ${
                      isConnected ? 'text-green-400' : 'text-gray-300'
                    }`}>{index + 1}</span>
                    <span className="flex-1 ml-2 text-white truncate">{name || id || 'Dispositivo'}</span>
                    <button
                      onClick={() => reorderPriority(
                        priority.map((e, i) => i === index ? { ...e, moveUp: true } : e)
                      )}
                      className="text-blue-400 text-xs hover:underline"
                      title="Mover arriba"
                      disabled={index === 0}
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => reorderPriority(
                        priority.map((e, i) => i === index ? { ...e, moveDown: true } : e)
                      )}
                      className="text-blue-400 text-xs hover:underline"
                      title="Mover abajo"
                      disabled={index >= priority.length - 1}
                    >
                      ↓
                    </button>
                    <button
                      onClick={() => setDefaultNow(id || name || '')}
                      className="text-red-400 text-xs hover:underline ml-2"
                      title="Definir como salida predeterminada"
                    >
                      Definir
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Add New Device Section */}
        <div className="p-4 bg-gray-800 rounded-b border-t border-gray-700 mb-4">
          <h3 className="text-sm font-medium text-white mb-2">Añadir dispositivo a prioridad</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-300">Nombre</label>
              <input
                type="text"
                ref={deviceNameRef}
                className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-small"
                placeholder="Nombre del dispositivo"
              />
            </div>
            <div>
              <label className="text-xs text-gray-300">ID (opcional)</label>
              <input
                type="text"
                ref={deviceIdRef}
                className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-small"
                placeholder="ID del dispositivo"
              />
            </div>
          </div>
          <button
            onClick={() => {
              const name = (deviceNameRef.current as HTMLInputElement).value.trim();
              if (!name) return;
              reorderPriority([
                ...priority,
                { id: '', name, connected: false, isDefault: false }
              ]);
              (deviceNameRef.current as HTMLInputElement).value = '';
            }}
            className="mt-2 w-full py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-500"
          >
            Añadir a prioridad
          </button>
        </div>

        {/* Connected Devices List */}
        {bluetoothDevices.length > 0 && (
          <div className="p-4 bg-gray-800 rounded-b mb-4">
            <h3 className="text-sm font-medium text-white mb-2">Dispositivos Bluetooth conectados</h3>
            <div className="space-y-1 text-xs text-gray-300">
              {bluetoothDevices.map((dev, i) => (
                <div key={i} className="px-2 py-1 rounded">
                  <span className="font-medium">{dev.name}</span>
                  {dev.endpointId && ` (ID: ${dev.endpointId})`}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Last Switch Info */}
        {lastSwitch && (
          <div className="p-4 bg-gray-800 rounded-b mb-4">
            <h3 className="text-sm font-medium text-white mb-2">Último cambio automático</h3>
            <div className="text-xs text-gray-300">
              <p>Dispositivo: {lastSwitch.name}</p>
              <p>Éxito: {lastSwitch.ok ? 'Sí' : 'No'}</p>
              <p>Automático: {lastSwitch.automatic ? 'Sí' : 'No'}</p>
              <p>Hace: {lastSwitch.at ? new Date(lastSwitch.at).toLocaleTimeString() : 'N/A'}</p>
              {lastSwitch.message && <p className="mt-1 text-red-400 text-xs">{lastSwitch.message}</p>}
            </div>
          </div>
        )}

        {/* Errors */}
        {error && (
          <div className="p-4 bg-gray-800 rounded-b mb-4">
            <h3 className="text-sm font-medium text-white mb-2">Error</h3>
            <p className="text-red-400 text-xs">{error}</p>
          </div>
        )}

        {/* Refresh Button */}
        <div className="p-4 bg-gray-800 pt-4">
          <button
            onClick={refresh}
            className="w-full py-2 bg-gray-700 text-white rounded text-sm hover:bg-gray-600"
          >
            Actualizar lista
          </button>
        </div>
      </div>
    </div>
  );
};

export default BluetoothMonitorModal;