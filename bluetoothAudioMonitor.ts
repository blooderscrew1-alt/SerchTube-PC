import { spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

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

export interface BluetoothDeviceInfo {
  name: string;
  endpointId?: string;
  hasAudioEndpoint: boolean;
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
  priority: Array<BluetoothPriorityEntry & { connected: boolean; isDefault: boolean }>;
  audioDevices: BluetoothAudioDevice[];
  bluetoothDevices: BluetoothDeviceInfo[];
  defaultDeviceId: string;
  matchedPriorityId: string | null;
  lastSwitch: BluetoothLastSwitch | null;
  error: string | null;
  updatedAt: number;
}

const CONFIG_FILE = 'serchtube-bluetooth.json';
const MAX_PRIORITY_ENTRIES = 24;
const RECONCILE_DEBOUNCE_MS = 250;
const SET_DEFAULT_TIMEOUT_MS = 4500;
const RETRY_COOLDOWN_MS = 12000;

function normalizeKey(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizePriority(raw: any): BluetoothPriorityEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: BluetoothPriorityEntry[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (out.length >= MAX_PRIORITY_ENTRIES) break;
    let id = '';
    let name = '';
    if (typeof item === 'string') {
      name = item;
    } else if (item && typeof item === 'object') {
      id = typeof item.id === 'string' ? item.id : '';
      name = typeof item.name === 'string' ? item.name : '';
    }
    id = id.trim().slice(0, 400);
    name = name.trim().slice(0, 240);
    if (!id && !name) continue;
    const key = id ? 'id:' + id : 'name:' + normalizeKey(name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id, name: name || id });
  }
  return out;
}

/**
 * Script de PowerShell (Windows) que mantiene un unico proceso vivo:
 * - Enumera los dispositivos de salida de audio activos via Core Audio (rapido, ~2 ms).
 * - Detecta los que son Bluetooth (Enumerador BTH* o nombre coincidente con PnP Bluetooth).
 * - Informa el dispositivo de salida predeterminado del sistema.
 * - Acepta por stdin ordenes JSON: {"cmd":"setDefault","deviceId":"..."} y {"cmd":"refresh"}.
 * Se escribe en temporales al arrancar para que el ejecutable portable siga siendo un solo archivo.
 */
const POWERSHELL_HELPER = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

$code = @"
using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;

public class SerchTubeAudioApi {
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject { }
    [ComImport, Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9")] class PolicyConfigClient { }

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator {
        int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
        int GetDevice([MarshalAs(UnmanagedType.LPWStr)] string id, out IMMDevice device);
        int RegisterEndpointNotificationCallback(IntPtr client);
        int UnregisterEndpointNotificationCallback(IntPtr client);
    }
    [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceCollection {
        int GetCount(out int count);
        int Item(int index, out IMMDevice device);
    }
    [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDevice {
        int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
        int OpenPropertyStore(int access, out IPropertyStore props);
        int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
        int GetState(out int state);
    }
    [Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPropertyStore {
        int GetCount(out int count);
        int GetAt(int index, out PROPERTYKEY key);
        int GetValue(ref PROPERTYKEY key, out PROPVARIANT value);
        int SetValue(ref PROPERTYKEY key, ref PROPVARIANT value);
        int Commit();
    }
    [StructLayout(LayoutKind.Sequential)] public struct PROPERTYKEY { public Guid fmtid; public int pid; }
    [StructLayout(LayoutKind.Sequential)] public struct PROPVARIANT { public short vt; short r1, r2, r3; public IntPtr ptr; int p1; int p2; }

    [Guid("f8679f50-850a-41cf-9c72-430f290290c8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPolicyConfig {
        int GetMixFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr ppFormat);
        int GetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, bool bDefault, IntPtr ppFormat);
        int ResetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName);
        int SetDeviceFormat([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr pEndpointFormat, IntPtr mixFormat);
        int GetProcessingPeriod([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, bool bDefault, IntPtr pmftDefaultPeriod, IntPtr pmftMinimumPeriod);
        int SetProcessingPeriod([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr pmftPeriod);
        int GetShareMode([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr pMode);
        int SetShareMode([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, IntPtr mode);
        int GetPropertyValue([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, bool bFxStore, IntPtr key, IntPtr pv);
        int SetPropertyValue([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, bool bFxStore, IntPtr key, IntPtr pv);
        int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, int role);
        int SetEndpointVisibility([MarshalAs(UnmanagedType.LPWStr)] string pszDeviceName, bool bVisible);
    }

    static PROPERTYKEY PKEY_Device_FriendlyName = new PROPERTYKEY { fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), pid = 14 };
    static PROPERTYKEY PKEY_Device_DeviceDesc = new PROPERTYKEY { fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), pid = 2 };
    static PROPERTYKEY PKEY_Device_EnumeratorName = new PROPERTYKEY { fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), pid = 24 };

    static string ReadString(IPropertyStore store, PROPERTYKEY key) {
        try {
            PROPVARIANT v;
            int hr = store.GetValue(ref key, out v);
            if (hr != 0) return "";
            if (v.vt == 31 && v.ptr != IntPtr.Zero) return Marshal.PtrToStringUni(v.ptr) ?? "";
            return "";
        } catch { return ""; }
    }

    public static string GetDefaultId() {
        try {
            var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
            IMMDevice dev;
            int hr = enumerator.GetDefaultAudioEndpoint(0, 1, out dev);
            if (hr != 0 || dev == null) return "";
            string id; dev.GetId(out id);
            return id ?? "";
        } catch { return ""; }
    }

    public static string[] ListRender() {
        var list = new List<string>();
        try {
            var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
            IMMDeviceCollection col;
            int hr = enumerator.EnumAudioEndpoints(0, 1, out col);
            if (hr != 0 || col == null) return list.ToArray();
            int count = 0;
            col.GetCount(out count);
            for (int i = 0; i < count; i++) {
                IMMDevice dev;
                if (col.Item(i, out dev) != 0 || dev == null) continue;
                string id; dev.GetId(out id);
                IPropertyStore store;
                dev.OpenPropertyStore(0, out store);
                string fn = store != null ? ReadString(store, PKEY_Device_FriendlyName) : "";
                string dd = store != null ? ReadString(store, PKEY_Device_DeviceDesc) : "";
                string en = store != null ? ReadString(store, PKEY_Device_EnumeratorName) : "";
                list.Add((id ?? "") + "|" + fn + "|" + dd + "|" + en);
            }
        } catch { }
        return list.ToArray();
    }

    public static int SetDefault(string id) {
        try {
            var policy = (IPolicyConfig)new PolicyConfigClient();
            int hr = policy.SetDefaultEndpoint(id, 0);
            if (hr != 0) return hr;
            hr = policy.SetDefaultEndpoint(id, 1);
            if (hr != 0) return hr;
            hr = policy.SetDefaultEndpoint(id, 2);
            return hr;
        } catch (Exception ex) {
            return Marshal.GetHRForException(ex);
        }
    }
}
"@

try { Add-Type -TypeDefinition $code -ErrorAction Stop } catch {
    [Console]::Out.WriteLine("##ERR##" + $_.Exception.Message)
    [Console]::Out.Flush()
    exit 1
}

function Write-Line([string]$prefix, [string]$text) {
    [Console]::Out.WriteLine($prefix + $text)
    [Console]::Out.Flush()
}

$script:lastJson = ""
$script:lastBtScan = 0
$script:btPnpNames = @()

function Get-ConnectedBluetoothNames {
    $names = New-Object System.Collections.ArrayList
    try {
        $media = Get-PnpDevice -Class MEDIA -Status OK -ErrorAction SilentlyContinue
        if ($media) {
            foreach ($d in $media) {
                $inst = [string]$d.InstanceId
                if ($inst -like 'BTH*' -or $inst -like '*BTHENUM*') {
                    $fn = [string]$d.FriendlyName
                    if ($fn -and $fn.Trim().Length -gt 0 -and -not $names.Contains($fn)) { [void]$names.Add($fn) }
                }
            }
        }
    } catch {}
    return ,$names.ToArray()
}

$stdin = [Console]::In
$readTask = $null
$nextPoll = 0
$started = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()

while ($true) {
    if ($null -eq $readTask) {
        try { $readTask = $stdin.ReadLineAsync() } catch { $readTask = $null }
    }
    if ($null -ne $readTask -and $readTask.IsCompleted) {
        $line = $null
        try { $line = $readTask.Result } catch { $line = $null }
        $readTask = $null
        if ($null -eq $line) { break }
        if ($line.Trim().Length -gt 0) {
            try {
                $cmd = $line | ConvertFrom-Json
                if ($cmd.cmd -eq 'setDefault') {
                    $targetId = [string]$cmd.deviceId
                    $hr = [SerchTubeAudioApi]::SetDefault($targetId)
                    Write-Line "##RES##" ((@{ id = $targetId; ok = ($hr -eq 0); hr = $hr }) | ConvertTo-Json -Compress)
                    $nextPoll = 0
                    $script:lastJson = ""
                } elseif ($cmd.cmd -eq 'refresh') {
                    $nextPoll = 0
                    $script:lastJson = ""
                    $script:lastBtScan = 0
                }
            } catch {}
        }
    }

    $now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    if ($now -ge $nextPoll) {
        $nextPoll = $now + 1100
        try {
            if (($now - $script:lastBtScan) -ge 7000) {
                $script:lastBtScan = $now
                $script:btPnpNames = @(Get-ConnectedBluetoothNames)
            }
            $rawDevices = [SerchTubeAudioApi]::ListRender()
            $defaultId = [string][SerchTubeAudioApi]::GetDefaultId()
            $audio = @()
            $btDevices = @()
            foreach ($raw in $rawDevices) {
                $parts = ([string]$raw).Split('|')
                if ($parts.Length -lt 4) { continue }
                $devId = $parts[0]
                $friendly = $parts[1]
                $desc = $parts[2]
                $enum = $parts[3]
                $isBt = ($enum -match '^BTH' -or $enum -match 'BLUETOOTH' -or $enum -match 'BTHENUM')
                $haystack = ($friendly + " " + $desc).ToLowerInvariant()
                if (-not $isBt) {
                    foreach ($bn in $script:btPnpNames) {
                        $lb = ([string]$bn).ToLowerInvariant().Trim()
                        if ($lb.Length -ge 3 -and ($haystack.Contains($lb) -or $lb.Contains($desc.ToLowerInvariant()))) {
                            $isBt = $true
                            break
                        }
                    }
                }
                $item = @{
                    id = $devId
                    name = $friendly
                    deviceDesc = $desc
                    enumerator = $enum
                    isBluetooth = [bool]$isBt
                }
                $audio += $item
                if ($isBt) {
                    $btName = $friendly
                    $m = [regex]::Match($friendly, '^(.*?)\s*\((.*)\)\s*$')
                    if ($m.Success -and $m.Groups[2].Value.Trim().Length -gt 0) { $btName = $m.Groups[2].Value.Trim() }
                    $already = $false
                    foreach ($b in $btDevices) {
                        if ($b.endpointId -eq $devId) { $already = $true; break }
                        if ($b.name -eq $friendly) { $already = $true; break }
                    }
                    if (-not $already) {
                        $btDevices += @{ name = $friendly; endpointId = $devId; hasAudioEndpoint = $true }
                    }
                }
            }
            $state = @{
                type = 'state'
                audioDevices = @($audio)
                bluetoothDevices = @($btDevices)
                bluetoothPnp = @($script:btPnpNames)
                defaultDeviceId = $defaultId
                updatedAt = $now
            }
            $json = $state | ConvertTo-Json -Compress -Depth 6
            if ($json -ne $script:lastJson) {
                $script:lastJson = $json
                Write-Line "##BT##" $json
            }
        } catch {
            Write-Line "##ERR##" ([string]$_.Exception.Message)
        }
    }
    Start-Sleep -Milliseconds 90
}
`;

function readConfigFile(): BluetoothMonitorConfig {
  try {
    const fullPath = path.join(process.cwd(), CONFIG_FILE);
    if (!fs.existsSync(fullPath)) return { enabled: true, priority: [] };
    const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    return {
      enabled: parsed?.enabled !== false,
      priority: sanitizePriority(parsed?.priority)
    };
  } catch {
    return { enabled: true, priority: [] };
  }
}

function writeConfigFile(config: BluetoothMonitorConfig) {
  try {
    const fullPath = path.join(process.cwd(), CONFIG_FILE);
    fs.writeFileSync(fullPath, JSON.stringify(config, null, 2), 'utf8');
  } catch (err) {
    console.warn('[Bluetooth] No se pudo guardar la configuracion:', err);
  }
}

class BluetoothAudioMonitor {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private scriptPath = '';
  private stdoutBuffer = '';
  private started = false;
  private stopping = false;
  private restartTimer: NodeJS.Timeout | null = null;
  private reconcileTimer: NodeJS.Timeout | null = null;
  private restartDelay = 1500;
  private config: BluetoothMonitorConfig = { enabled: true, priority: [] };
  private configLoaded = false;
  private audioDevices: Array<Omit<BluetoothAudioDevice, 'isDefault'>> = [];
  private bluetoothDevices: BluetoothDeviceInfo[] = [];
  private bluetoothPnpNames: string[] = [];
  private defaultDeviceId = '';
  private lastSwitch: BluetoothLastSwitch | null = null;
  private lastError: string | null = null;
  private updatedAt = 0;
  private lastAttemptAt = 0;
  private lastAttemptId = '';
  private lastAttemptOk = true;
  private pendingSet: Array<{ resolve: (value: { ok: boolean; hrCode: number }) => void; timer: NodeJS.Timeout }> = [];
  private setQueue: Promise<any> = Promise.resolve();

  public start() {
    if (this.started) return;
    this.started = true;
    this.stopping = false;
    this.ensureConfig();
    if (process.platform !== 'win32') {
      this.lastError = 'El monitor Bluetooth solo esta disponible en Windows.';
      return;
    }
    this.spawnHelper();
  }

  public stop() {
    this.stopping = true;
    this.started = false;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.reconcileTimer) {
      clearTimeout(this.reconcileTimer);
      this.reconcileTimer = null;
    }
    this.failPendingSet(0);
    if (this.proc) {
      try { this.proc.kill(); } catch {}
      this.proc = null;
    }
    try {
      if (this.scriptPath && fs.existsSync(this.scriptPath)) fs.unlinkSync(this.scriptPath);
    } catch {}
  }

  private ensureConfig() {
    if (this.configLoaded) return;
    this.config = readConfigFile();
    this.configLoaded = true;
  }

  private spawnHelper() {
    if (this.stopping) return;
    try {
      this.scriptPath = path.join(os.tmpdir(), 'serchtube-bluetooth-audio.ps1');
      fs.writeFileSync(this.scriptPath, POWERSHELL_HELPER, 'utf8');
      const child = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', this.scriptPath],
        { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
      ) as ChildProcessWithoutNullStreams;
      this.proc = child;
      this.stdoutBuffer = '';

      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => this.handleStdout(chunk));
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', (chunk: string) => {
        const text = String(chunk || '').trim();
        if (text) console.warn('[Bluetooth] PS:', text.slice(0, 400));
      });
      child.on('error', (err) => {
        this.lastError = 'No se pudo iniciar PowerShell: ' + (err?.message || err);
        console.warn('[Bluetooth]', this.lastError);
      });
      child.on('exit', (code) => {
        if (this.proc === child) this.proc = null;
        this.failPendingSet(0);
        if (this.stopping) return;
        this.lastError = this.lastError || ('Monitor Bluetooth finalizo (codigo ' + code + '). Reintentando...');
        this.restartDelay = Math.min(15000, Math.round(this.restartDelay * 1.5));
        if (this.restartTimer) clearTimeout(this.restartTimer);
        this.restartTimer = setTimeout(() => {
          this.restartTimer = null;
          this.spawnHelper();
        }, this.restartDelay);
      });
      this.restartDelay = 1500;
      this.lastError = null;
    } catch (err: any) {
      this.lastError = 'No se pudo iniciar el monitor Bluetooth: ' + (err?.message || err);
    }
  }

  private handleStdout(chunk: string) {
    this.stdoutBuffer += chunk;
    let idx = this.stdoutBuffer.indexOf('\n');
    while (idx !== -1) {
      const line = this.stdoutBuffer.slice(0, idx).replace(/\r$/, '');
      this.stdoutBuffer = this.stdoutBuffer.slice(idx + 1);
      if (line.startsWith('##BT##')) {
        try {
          const payload = JSON.parse(line.slice(6));
          this.applyDeviceState(payload);
        } catch (err) {
          console.warn('[Bluetooth] Estado invalido:', err);
        }
      } else if (line.startsWith('##RES##')) {
        try {
          const res = JSON.parse(line.slice(7));
          this.resolvePendingSet(!!res?.ok, Number(res?.hr || 0));
        } catch {}
      } else if (line.startsWith('##ERR##')) {
        this.lastError = line.slice(7).trim() || 'Error del monitor Bluetooth';
      }
      idx = this.stdoutBuffer.indexOf('\n');
    }
  }

  private applyDeviceState(payload: any) {
    const prevDefault = this.defaultDeviceId;
    const prevDevicesKey = this.audioDevices.map(d => d.id).join(',');
    this.audioDevices = Array.isArray(payload?.audioDevices)
      ? payload.audioDevices
          .filter((d: any) => d && d.id)
          .map((d: any) => ({
            id: String(d.id),
            name: String(d.name || d.deviceDesc || 'Dispositivo de audio'),
            deviceDesc: String(d.deviceDesc || ''),
            enumerator: String(d.enumerator || ''),
            isBluetooth: Boolean(d.isBluetooth)
          }))
      : [];
    this.defaultDeviceId = String(payload?.defaultDeviceId || '');
    const btFromEndpoints: BluetoothDeviceInfo[] = this.audioDevices
      .filter(d => d.isBluetooth)
      .map(d => ({ name: d.name, endpointId: d.id, hasAudioEndpoint: true }));
    const pnpNames: string[] = Array.isArray(payload?.bluetoothPnp)
      ? payload.bluetoothPnp.map((n: any) => String(n || '').trim()).filter(Boolean)
      : [];
    this.bluetoothPnpNames = pnpNames;
    const merged: BluetoothDeviceInfo[] = [];
    const seen = new Set<string>();
    const add = (info: BluetoothDeviceInfo) => {
      const key = normalizeKey(info.name) + '|' + (info.endpointId || '');
      const keyName = normalizeKey(info.name);
      if (!info.name || seen.has(key) || seen.has('name:' + keyName)) return;
      seen.add(key);
      seen.add('name:' + keyName);
      merged.push(info);
    };
    btFromEndpoints.forEach(add);
    pnpNames.forEach(name => add({ name, hasAudioEndpoint: false }));
    // Si un dispositivo PnP coincide por nombre con un endpoint BT, ya quedo cubierto arriba.
    this.bluetoothDevices = merged;
    this.updatedAt = Date.now();
    if (this.lastError && this.proc) this.lastError = null;
    const devicesChanged = prevDevicesKey !== this.audioDevices.map(d => d.id).join(',');
    const shouldReconcile = devicesChanged || prevDefault !== this.defaultDeviceId || !!this.pendingSet.length;
    if (shouldReconcile) this.scheduleReconcile(false);
  }

  private scheduleReconcile(force: boolean) {
    if (this.reconcileTimer) clearTimeout(this.reconcileTimer);
    this.reconcileTimer = setTimeout(() => {
      this.reconcileTimer = null;
      this.reconcile(force);
    }, force ? 30 : RECONCILE_DEBOUNCE_MS);
  }

  private findDevice(entry: BluetoothPriorityEntry): Omit<BluetoothAudioDevice, 'isDefault'> | null {
    if (entry.id) {
      const byId = this.audioDevices.find(d => d.id === entry.id);
      if (byId) return byId;
    }
    const key = normalizeKey(entry.name);
    if (!key) return null;
    const byName = this.audioDevices.find(d => normalizeKey(d.name) === key);
    if (byName) return byName;
    return this.audioDevices.find(d => {
      const dn = normalizeKey(d.name);
      return dn.length > 3 && (dn.includes(key) || key.includes(dn));
    }) || null;
  }

  private computeMatchedTarget(): { entry: BluetoothPriorityEntry; device: Omit<BluetoothAudioDevice, 'isDefault'> } | null {
    for (const entry of this.config.priority) {
      const device = this.findDevice(entry);
      if (device) return { entry, device };
    }
    return null;
  }

  private reconcile(force = false) {
    this.ensureConfig();
    if (!this.config.enabled) return;
    const match = this.computeMatchedTarget();
    if (!match) return;
    const { device } = match;
    if (!device || !device.id) return;
    if (!this.proc || this.defaultDeviceId === device.id) return;
    const now = Date.now();
    if (!force) {
      if (this.lastAttemptId === device.id && now - this.lastAttemptAt < 3500) return;
      if (this.lastAttemptId === device.id && !this.lastAttemptOk && now - this.lastAttemptAt < RETRY_COOLDOWN_MS) return;
    }
    this.lastAttemptId = device.id;
    this.lastAttemptAt = now;
    this.switchDefault(device.id, device.name, true)
      .then((res) => {
        this.lastAttemptOk = res.ok;
        this.lastSwitch = {
          at: Date.now(),
          ok: res.ok,
          name: device.name,
          automatic: true,
          message: res.ok ? 'Dispositivo favorito conectado: salida cambiada automaticamente.' : 'Windows rechazo el cambio automatico de salida (codigo ' + res.hrCode + ').'
        };
        if (res.ok) {
          this.defaultDeviceId = device.id;
          this.updatedAt = Date.now();
        } else {
          this.lastError = this.lastSwitch.message || null;
        }
      })
      .catch(() => {});
  }

  private switchDefault(deviceId: string, name: string, automatic: boolean): Promise<{ ok: boolean; hrCode: number }> {
    return new Promise((resolve) => {
      const run = () => this.sendSetDefault(deviceId).then((res) => {
        if (!automatic) {
          this.lastSwitch = {
            at: Date.now(),
            ok: res.ok,
            name,
            automatic: false,
            message: res.ok ? 'Salida de audio cambiada manualmente.' : 'No se pudo cambiar la salida de audio (codigo ' + res.hrCode + ').'
          };
          if (res.ok) {
            this.defaultDeviceId = deviceId;
            this.updatedAt = Date.now();
          } else {
            this.lastError = this.lastSwitch.message || null;
          }
        }
        return res;
      });
      this.setQueue = this.setQueue.then(run, run).then(resolve);
    });
  }

  private sendSetDefault(deviceId: string): Promise<{ ok: boolean; hrCode: number }> {
    return new Promise((resolve) => {
      const proc = this.proc;
      if (!proc || !proc.stdin || proc.killed) {
        resolve({ ok: false, hrCode: -1 });
        return;
      }
      const timer = setTimeout(() => {
        const index = this.pendingSet.indexOf(entry);
        if (index >= 0) this.pendingSet.splice(index, 1);
        resolve({ ok: false, hrCode: -2 });
      }, SET_DEFAULT_TIMEOUT_MS);
      const entry = { resolve, timer };
      this.pendingSet.push(entry);
      try {
        proc.stdin.write(JSON.stringify({ cmd: 'setDefault', deviceId }) + '\n');
      } catch {
        clearTimeout(timer);
        const index = this.pendingSet.indexOf(entry);
        if (index >= 0) this.pendingSet.splice(index, 1);
        resolve({ ok: false, hrCode: -1 });
      }
    }).then((res: any) => ({ ok: !!res.ok, hrCode: Number(res.hrCode || 0) }));
  }

  private resolvePendingSet(ok: boolean, hrCode: number) {
    const entry = this.pendingSet.shift();
    if (!entry) return;
    clearTimeout(entry.timer);
    entry.resolve({ ok, hrCode });
  }

  private failPendingSet(_code: number) {
    while (this.pendingSet.length > 0) {
      const entry = this.pendingSet.shift()!;
      clearTimeout(entry.timer);
      entry.resolve({ ok: false, hrCode: -1 });
    }
  }

  public getConfig(): BluetoothMonitorConfig {
    this.ensureConfig();
    return { enabled: this.config.enabled, priority: this.config.priority.map(p => ({ ...p })) };
  }

  public updateConfig(patch: { enabled?: boolean; priority?: any }): BluetoothSnapshot {
    this.ensureConfig();
    if (typeof patch?.enabled === 'boolean') {
      this.config.enabled = patch.enabled;
    }
    if (patch && patch.priority !== undefined) {
      this.config.priority = sanitizePriority(patch.priority);
    }
    writeConfigFile(this.config);
    if (this.reconcileTimer) {
      clearTimeout(this.reconcileTimer);
      this.reconcileTimer = null;
    }
    this.lastAttemptId = '';
    this.lastAttemptOk = true;
    this.lastAttemptAt = 0;
    this.reconcile(true);
    return this.getSnapshot();
  }

  public refresh() {
    this.ensureConfig();
    this.lastAttemptId = '';
    try {
      this.proc?.stdin?.write(JSON.stringify({ cmd: 'refresh' }) + '\n');
    } catch {}
    this.reconcile(true);
    return this.getSnapshot();
  }

  public async setDefaultNow(deviceId: string): Promise<{ ok: boolean; message: string; snapshot: BluetoothSnapshot }> {
    this.ensureConfig();
    const cleanId = String(deviceId || '').trim();
    const device = this.audioDevices.find(d => d.id === cleanId);
    if (!device) {
      return { ok: false, message: 'El dispositivo de audio ya no esta conectado.', snapshot: this.getSnapshot() };
    }
    if (!this.proc) {
      return { ok: false, message: 'El monitor Bluetooth no esta activo.', snapshot: this.getSnapshot() };
    }
    const res = await this.switchDefault(device.id, device.name, false);
    return {
      ok: res.ok,
      message: res.ok ? 'Salida de audio cambiada.' : 'Windows rechazo el cambio de salida (codigo ' + res.hrCode + ').',
      snapshot: this.getSnapshot()
    };
  }

  public getSnapshot(): BluetoothSnapshot {
    this.ensureConfig();
    const devices: BluetoothAudioDevice[] = this.audioDevices.map(d => ({
      ...d,
      isDefault: !!this.defaultDeviceId && d.id === this.defaultDeviceId
    }));
    const matched = this.computeMatchedTarget();
    return {
      supported: process.platform === 'win32',
      active: !!this.proc,
      platform: process.platform,
      enabled: this.config.enabled,
      priority: this.config.priority.map(entry => {
        const dev = this.findDevice(entry);
        return {
          ...entry,
          id: dev?.id || entry.id,
          name: entry.name || dev?.name || '',
          connected: !!dev,
          isDefault: !!dev && !!this.defaultDeviceId && dev.id === this.defaultDeviceId
        };
      }),
      audioDevices: devices,
      bluetoothDevices: this.bluetoothDevices,
      defaultDeviceId: this.defaultDeviceId,
      matchedPriorityId: matched?.device?.id || null,
      lastSwitch: this.lastSwitch ? { ...this.lastSwitch } : null,
      error: this.lastError,
      updatedAt: this.updatedAt
    };
  }

  public getPnpNames(): string[] {
    return this.bluetoothPnpNames;
  }
}

export const bluetoothAudioMonitor = new BluetoothAudioMonitor();
