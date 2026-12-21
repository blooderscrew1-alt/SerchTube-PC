import type {
  BluetoothMonitorConfig,
  BluetoothPriorityEntry,
  BluetoothSetDefaultResult,
  BluetoothSnapshot
} from '../types/bluetooth';

export interface BluetoothConfigApiResult {
  ok: boolean;
  snapshot: BluetoothSnapshot;
  error?: string;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {})
    }
  });
  let payload: any = null;
  try {
    payload = await response.json();
  } catch {}
  if (!response.ok) {
    throw new Error(payload?.error || payload?.message || `Error del servidor (${response.status})`);
  }
  return payload as T;
}

export function fetchBluetoothSnapshot(): Promise<BluetoothSnapshot> {
  return requestJson<BluetoothSnapshot>('/api/bluetooth/status');
}

export function saveBluetoothConfig(
  patch: Partial<Pick<BluetoothMonitorConfig, 'enabled'>> & { priority?: BluetoothPriorityEntry[] }
): Promise<BluetoothConfigApiResult> {
  return requestJson<BluetoothConfigApiResult>('/api/bluetooth/config', {
    method: 'POST',
    body: JSON.stringify(patch)
  });
}

export function refreshBluetoothSnapshot(): Promise<{ ok: boolean; snapshot: BluetoothSnapshot }> {
  return requestJson<{ ok: boolean; snapshot: BluetoothSnapshot }>('/api/bluetooth/refresh', {
    method: 'POST',
    body: '{}'
  });
}

export function setBluetoothDefault(deviceId: string): Promise<BluetoothSetDefaultResult> {
  return requestJson<BluetoothSetDefaultResult>('/api/bluetooth/set-default', {
    method: 'POST',
    body: JSON.stringify({ deviceId })
  });
}
