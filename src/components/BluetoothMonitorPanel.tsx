import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Headphones,
  Plus,
  RefreshCw,
  Trash2
} from 'lucide-react';
import type {
  BluetoothAudioDevice,
  BluetoothPriorityEntry,
  BluetoothSnapshot
} from '../types/bluetooth';
import {
  fetchBluetoothSnapshot,
  refreshBluetoothSnapshot,
  saveBluetoothConfig,
  setBluetoothDefault
} from '../services/bluetoothMonitorClient';

type PanelMessage = { tone: 'ok' | 'error' | 'info'; text: string } | null;

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : 'No se pudo completar la accion.';
}

const BluetoothMonitorPanel: React.FC = () => {
  const [snapshot, setSnapshot] = useState<BluetoothSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<PanelMessage>(null);
  const busyRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let inFlight = false;

    const load = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const next = await fetchBluetoothSnapshot();
        // No dejar que una encuesta iniciada antes de guardar pise la respuesta nueva.
        if (!cancelled && !busyRef.current) {
          setSnapshot(next);
          setLoadError(null);
        }
      } catch (error) {
        if (!cancelled) setLoadError(errorMessage(error));
      } finally {
        inFlight = false;
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const runAction = useCallback(async (
    key: string,
    action: () => Promise<BluetoothSnapshot>,
    successMessage?: string
  ) => {
    if (busyRef.current) return;
    busyRef.current = key;
    setBusy(key);
    setMessage(null);
    try {
      const next = await action();
      setSnapshot(next);
      setLoadError(null);
      if (successMessage) setMessage({ tone: 'ok', text: successMessage });
    } catch (error) {
      setMessage({ tone: 'error', text: errorMessage(error) });
    } finally {
      busyRef.current = null;
      setBusy(null);
    }
  }, []);

  const savedPriority = useMemo<BluetoothPriorityEntry[]>(
    () => (snapshot?.priority || []).map(({ id, name, address }) => ({ id, name, ...(address ? { address } : {}) })),
    [snapshot?.priority]
  );

  const savePriority = useCallback((next: BluetoothPriorityEntry[], successMessage?: string) => {
    return runAction(
      'priority',
      async () => {
        const result = await saveBluetoothConfig({ priority: next });
        if (!result.ok) throw new Error(result.error || 'No se pudo guardar la prioridad.');
        return result.snapshot;
      },
      successMessage
    );
  }, [runAction]);

  const connectedBluetoothDevices = useMemo(() => {
    return (snapshot?.audioDevices || [])
      .filter(device => device.isBluetooth)
      .sort((a, b) => {
        if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      });
  }, [snapshot?.audioDevices]);

  const priorityIndexFor = useCallback((device: BluetoothAudioDevice) => {
    return savedPriority.findIndex(entry => (
      (entry.id && entry.id === device.id) ||
      (entry.name && entry.name.trim().toLowerCase() === device.name.trim().toLowerCase())
    ));
  }, [savedPriority]);

  const currentOutputName = useMemo(() => {
    if (!snapshot?.defaultDeviceId) return 'Sin salida predeterminada';
    return snapshot.audioDevices.find(device => device.id === snapshot.defaultDeviceId)?.name
      || 'Salida de audio del sistema';
  }, [snapshot?.audioDevices, snapshot?.defaultDeviceId]);

  if (loading && !snapshot) {
    return (
      <div className="flex items-center gap-2 py-5 text-sm text-gray-400" role="status">
        <RefreshCw size={15} className="animate-spin" />
        Detectando dispositivos de audio Bluetooth...
      </div>
    );
  }

  const error = loadError || snapshot?.error;
  if (snapshot && !snapshot.supported) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-gray-300">
        <div className="flex items-center gap-2 font-medium text-white">
          <Headphones size={16} />
          Monitor Bluetooth
        </div>
        <p className="mt-2 text-xs leading-relaxed text-gray-400">
          Este monitor solo esta disponible en Windows, donde puede leer y cambiar la salida de audio del sistema.
        </p>
        {error && <p className="mt-2 text-xs text-amber-300">{error}</p>}
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
        {loadError || 'No se pudo consultar el monitor Bluetooth.'}
      </div>
    );
  }

  const controlsLocked = busy !== null;
  const noDevices = connectedBluetoothDevices.length === 0;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Headphones size={16} className="text-sky-400" />
              <span className="text-sm font-semibold text-white">Monitor de audio Bluetooth</span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold ${
                snapshot.active
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/15 text-amber-300'
              }`}>
                {snapshot.active ? 'ACTIVO' : 'INICIANDO'}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-400">
              Salida actual: <span className="text-gray-200">{currentOutputName}</span>
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={snapshot.enabled}
            aria-label="Conexion y cambio automatico Bluetooth"
            disabled={controlsLocked}
            onClick={() => {
              const nextEnabled = !snapshot.enabled;
              void runAction(
                'toggle',
                async () => {
                  const result = await saveBluetoothConfig({ enabled: nextEnabled });
                  if (!result.ok) throw new Error(result.error || 'No se pudo guardar la configuracion.');
                  return result.snapshot;
                },
                nextEnabled ? 'Cambio automatico activado.' : 'Cambio automatico desactivado.'
              );
            }}
            className={`relative h-6 w-12 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
              snapshot.enabled ? 'bg-emerald-600' : 'bg-white/10'
            }`}
          >
            <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
              snapshot.enabled ? 'right-1' : 'left-1'
            }`} />
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-gray-400">
          {snapshot.enabled
            ? 'Cuando un dispositivo de la lista se conecta o cambia la conexion, el audio pasa automaticamente al primero disponible. SerchTube no fuerza conexiones ni reintenta con dispositivos apagados, para no interrumpir el audio.'
            : 'El monitor solo muestra los dispositivos; no conecta ni cambia la salida de audio.'}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200" role="status">
          {error}
        </div>
      )}
      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            message.tone === 'error'
              ? 'border-red-500/25 bg-red-500/5 text-red-300'
              : message.tone === 'ok'
                ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-300'
                : 'border-sky-500/25 bg-sky-500/5 text-sky-200'
          }`}
          role="status"
        >
          {message.text}
        </div>
      )}

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-white">Salidas Bluetooth conectadas</h4>
            <p className="mt-0.5 text-[11px] text-gray-500">Agrega un dispositivo para incluirlo en la jerarquia.</p>
          </div>
          <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-mono text-gray-400">
            {connectedBluetoothDevices.length} detectado{connectedBluetoothDevices.length === 1 ? '' : 's'}
          </span>
        </div>

        {noDevices ? (
          <div className="rounded-lg border border-dashed border-white/10 px-3 py-5 text-center text-xs text-gray-500">
            No hay salidas de audio Bluetooth conectadas en este momento.
          </div>
        ) : (
          <div className="space-y-2">
            {connectedBluetoothDevices.map(device => {
              const inListIndex = priorityIndexFor(device);
              const inList = inListIndex >= 0;
              return (
                <div
                  key={device.id}
                  className="flex items-center gap-3 rounded-lg border border-white/5 bg-black/20 px-3 py-2.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
                    <Headphones size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-white" title={device.name}>{device.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-gray-400">
                      {device.isDefault && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-emerald-300">EN USO</span>
                      )}
                      {inList && (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-sky-300">
                          EN LISTA · #{inListIndex + 1}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={controlsLocked || inList}
                    onClick={() => {
                      const next = [...savedPriority, { id: device.id, name: device.name, ...(device.address ? { address: device.address } : {}) }];
                      void savePriority(next, `"${device.name}" agregado a la prioridad.`);
                    }}
                    className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
                      inList
                        ? 'bg-white/5 text-gray-500'
                        : 'bg-sky-600/80 text-white hover:bg-sky-500 disabled:opacity-50'
                    }`}
                  >
                    {inList ? <Check size={13} /> : <Plus size={13} />}
                    {inList ? 'Agregado' : 'Agregar'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-white">Jerarquia de dispositivos favoritos</h4>
            <p className="mt-0.5 text-[11px] text-gray-500">El numero 1 tiene la mayor prioridad.</p>
          </div>
          {snapshot.matchedPriorityId && (
            <span className="hidden rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono text-emerald-300 sm:inline">
              FAVORITO DISPONIBLE
            </span>
          )}
        </div>

        {savedPriority.length === 0 ? (
          <div className="rounded-lg border border-dashed border-white/10 px-3 py-5 text-center text-xs text-gray-500">
            La lista esta vacia. Agrega una salida Bluetooth conectada para comenzar.
          </div>
        ) : (
          <ol className="space-y-2">
            {snapshot.priority.map((entry, index) => {
              const key = entry.id || entry.name || String(index);
              return (
                <li
                  key={`${key}-${index}`}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 ${
                    entry.isDefault
                      ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
                      : entry.connected
                        ? 'border-sky-500/20 bg-sky-500/[0.04]'
                        : 'border-white/5 bg-black/20'
                  }`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-mono font-bold ${
                    index === 0 ? 'bg-sky-500/20 text-sky-300' : 'bg-white/5 text-gray-400'
                  }`}>
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-white" title={entry.name}>{entry.name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-gray-400">
                      <span className={entry.connected ? 'text-emerald-300' : 'text-gray-500'}>
                        {entry.connected ? 'Conectado' : 'No conectado'}
                      </span>
                      {entry.isDefault && <span className="font-mono text-emerald-300">· EN USO</span>}
                      {snapshot.enabled && !entry.connected && !entry.address && (
                        <span className="text-amber-300">· Sin direccion Bluetooth para reconectar</span>
                      )}
                    </div>
                  </div>

                  {entry.connected && !entry.isDefault && (
                    <button
                      type="button"
                      disabled={controlsLocked || !snapshot.active}
                      onClick={() => {
                        void runAction(
                          `use-${key}`,
                          async () => {
                            const result = await setBluetoothDefault(entry.id);
                            if (!result.ok) throw new Error(result.message || 'No se pudo cambiar la salida de audio.');
                            return result.snapshot;
                          },
                          `Salida cambiada a "${entry.name}".`
                        );
                      }}
                      className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer disabled:opacity-50"
                      title={`Usar ${entry.name}`}
                    >
                      Usar
                    </button>
                  )}
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`Subir ${entry.name}`}
                      title="Subir prioridad"
                      disabled={controlsLocked || index === 0}
                      onClick={() => {
                        const next = [...savedPriority];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        void savePriority(next);
                      }}
                      className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer disabled:cursor-default disabled:opacity-20"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Bajar ${entry.name}`}
                      title="Bajar prioridad"
                      disabled={controlsLocked || index === savedPriority.length - 1}
                      onClick={() => {
                        const next = [...savedPriority];
                        [next[index], next[index + 1]] = [next[index + 1], next[index]];
                        void savePriority(next);
                      }}
                      className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer disabled:cursor-default disabled:opacity-20"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Quitar ${entry.name} de la prioridad`}
                      title="Quitar de la lista"
                      disabled={controlsLocked}
                      onClick={() => {
                        const next = savedPriority.filter((_, itemIndex) => itemIndex !== index);
                        void savePriority(next, `"${entry.name}" quitado de la prioridad.`);
                      }}
                      className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-red-500/10 hover:text-red-400 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {snapshot.lastSwitch && (
        <div className={`rounded-xl border px-4 py-3 text-xs ${
          snapshot.lastSwitch.ok
            ? 'border-emerald-500/20 bg-emerald-500/[0.03] text-gray-300'
            : 'border-red-500/20 bg-red-500/[0.03] text-red-300'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-white">Ultimo cambio {snapshot.lastSwitch.automatic ? 'automatico' : 'manual'}</span>
            <span className="font-mono text-[10px] text-gray-500">
              {snapshot.lastSwitch.at ? new Date(snapshot.lastSwitch.at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
            </span>
          </div>
          <p className="mt-1 text-gray-300">{snapshot.lastSwitch.name}: {snapshot.lastSwitch.message || (snapshot.lastSwitch.ok ? 'Salida cambiada.' : 'Error.')}</p>
        </div>
      )}

      {snapshot.lastConnect && (
        <div className={`rounded-xl border px-4 py-3 text-xs ${
          snapshot.lastConnect.ok
            ? 'border-sky-500/20 bg-sky-500/[0.03] text-gray-300'
            : 'border-amber-500/20 bg-amber-500/[0.03] text-amber-200'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-white">Ultimo intento de conexion automatica</span>
            <span className="font-mono text-[10px] text-gray-500">
              {snapshot.lastConnect.at ? new Date(snapshot.lastConnect.at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
            </span>
          </div>
          <p className="mt-1 text-gray-300">{snapshot.lastConnect.name}: {snapshot.lastConnect.message || (snapshot.lastConnect.ok ? 'Conexion iniciada.' : 'No se pudo conectar.')}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
        <span className="text-[10px] text-gray-500">
          Actualizado: {snapshot.updatedAt ? new Date(snapshot.updatedAt).toLocaleTimeString('es-MX') : '--:--:--'}
          {' '}· {snapshot.platform === 'win32' ? 'Windows' : snapshot.platform}
        </span>
        <button
          type="button"
          disabled={controlsLocked}
          onClick={() => {
            void runAction(
              'refresh',
              async () => {
                const result = await refreshBluetoothSnapshot();
                return result.snapshot;
              },
              'Lista actualizada.'
            );
          }}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-200 transition-colors hover:bg-white/10 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={busy === 'refresh' ? 'animate-spin' : ''} />
          {busy === 'refresh' ? 'Actualizando...' : 'Actualizar lista'}
        </button>
      </div>
    </div>
  );
};

export default BluetoothMonitorPanel;
