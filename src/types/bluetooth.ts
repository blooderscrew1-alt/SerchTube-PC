export interface BluetoothPriorityEntry {
  id: string;
  name: string;
  address?: string;
}

export interface BluetoothMonitorConfig {
  enabled: boolean;
  priority: BluetoothPriorityEntry[];
}

export interface BluetoothAudioDevice {
  id: string;
  name: string;
  deviceDesc: string;
  enumerator: string;
  isBluetooth: boolean;
  address?: string;
  isDefault: boolean;
}

export interface BluetoothPairedDevice {
  name: string;
  address: string;
  connected: boolean;
  authenticated: boolean;
  remembered: boolean;
  isAudio: boolean;
}

export interface BluetoothPriorityStatus extends BluetoothPriorityEntry {
  connected: boolean;
  isDefault: boolean;
}

export interface BluetoothLastSwitch {
  at: number;
  ok: boolean;
  name: string;
  automatic: boolean;
  message?: string;
}

export interface BluetoothLastConnect {
  at: number;
  ok: boolean;
  name: string;
  message?: string;
}

export interface BluetoothSnapshot {
  supported: boolean;
  active: boolean;
  platform: string;
  enabled: boolean;
  priority: BluetoothPriorityStatus[];
  audioDevices: BluetoothAudioDevice[];
  pairedDevices: BluetoothPairedDevice[];
  defaultDeviceId: string;
  matchedPriorityId: string | null;
  lastSwitch: BluetoothLastSwitch | null;
  lastConnect: BluetoothLastConnect | null;
  error: string | null;
  updatedAt: number;
}

export interface BluetoothSetDefaultResult {
  ok: boolean;
  message?: string;
  snapshot: BluetoothSnapshot;
}
