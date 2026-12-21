export interface BluetoothPriorityEntry {
  id: string;
  name: string;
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
  isDefault: boolean;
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

export interface BluetoothSnapshot {
  supported: boolean;
  active: boolean;
  platform: string;
  enabled: boolean;
  priority: BluetoothPriorityStatus[];
  audioDevices: BluetoothAudioDevice[];
  defaultDeviceId: string;
  matchedPriorityId: string | null;
  lastSwitch: BluetoothLastSwitch | null;
  error: string | null;
  updatedAt: number;
}

export interface BluetoothSetDefaultResult {
  ok: boolean;
  message?: string;
  snapshot: BluetoothSnapshot;
}
