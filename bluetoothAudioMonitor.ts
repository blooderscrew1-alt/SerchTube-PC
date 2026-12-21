import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BluetoothAudioDevice,
  BluetoothLastSwitch,
  BluetoothMonitorConfig,
  BluetoothPriorityEntry,
  BluetoothSnapshot
} from './src/types/bluetooth.ts';

export type { BluetoothAudioDevice, BluetoothLastSwitch, BluetoothMonitorConfig, BluetoothPriorityEntry, BluetoothSnapshot };

const CONFIG_FILE = 'serchtube-bluetooth.json';
const RUNTIME_DIR = '.serchtube-runtime';
const MAX_PRIORITY_ENTRIES = 32;
const RECONCILE_DEBOUNCE_MS = 200;
const POLL_INTERVAL_MS = 1000;
const RETRY_COOLDOWN_MS = 12000;
const SET_DEFAULT_TIMEOUT_MS = 4500;
const MAX_STDOUT_BUFFER = 1024 * 1024;

export function normalizeBluetoothKey(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanText(value: unknown, maxLength: number): string {
  return String(value ?? '').replace(/\0/g, '').trim().slice(0, maxLength);
}

export function sanitizePriority(raw: unknown): BluetoothPriorityEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: BluetoothPriorityEntry[] = [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();

  for (const item of raw) {
    if (result.length >= MAX_PRIORITY_ENTRIES) break;
    let id = '';
    let name = '';
    if (typeof item === 'string') {
      name = cleanText(item, 240);
    } else if (item && typeof item === 'object') {
      const candidate = item as { id?: unknown; name?: unknown };
      id = cleanText(candidate.id, 512);
      name = cleanText(candidate.name, 240);
    }
    if (!id && !name) continue;

    const nameKey = normalizeBluetoothKey(name);
    if (id && seenIds.has(id)) continue;
    if (nameKey && seenNames.has(nameKey)) continue;

    if (id) seenIds.add(id);
    if (nameKey) seenNames.add(nameKey);
    result.push({ id, name: name || id });
  }
  return result;
}

/**
 * Ayudante persistente de Windows. Enumera las salidas de audio activas mediante
 * Core Audio (sólo unas pocas llamadas COM por segundo) y acepta órdenes por stdin.
 * Se mantiene como un único proceso para no arrancar PowerShell en cada consulta.
 */
const POWERSHELL_HELPER = String.raw`
$ErrorActionPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch {}

$code = @"
using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Threading.Tasks;

public class SerchTubeAudioApi {
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject { }
    [ComImport, Guid("870af99c-171d-4f9e-af0d-e63df40c2bc9")] class PolicyConfigClient { }

    // La lectura de stdin ocurre en un hilo del pool administrado. Console.In.ReadLineAsync
    // de Windows PowerShell puede quedar sincronico con tuberias y bloquear el sondeo.
    public static Task<string> ReadCommandLine() {
        return Task.Run((Func<string>)(() => Console.In.ReadLine()));
    }

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator {
        int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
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
    [StructLayout(LayoutKind.Sequential)] public struct PROPVARIANT { public short vt; public short r1; public short r2; public short r3; public IntPtr ptr; public IntPtr p2; }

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
            string value = "";
            if (v.vt == 31 && v.ptr != IntPtr.Zero) {
                value = Marshal.PtrToStringUni(v.ptr) ?? "";
                Marshal.FreeCoTaskMem(v.ptr);
            } else if (v.vt == 8 && v.ptr != IntPtr.Zero) {
                value = Marshal.PtrToStringBSTR(v.ptr) ?? "";
                Marshal.FreeBSTR(v.ptr);
            }
            return value;
        } catch { return ""; }
    }

    static string Clean(string value) {
        return (value ?? "").Replace("|", "/").Replace("\r", " ").Replace("\n", " ");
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
                IPropertyStore store = null;
                dev.OpenPropertyStore(0, out store);
                string fn = store != null ? ReadString(store, PKEY_Device_FriendlyName) : "";
                string dd = store != null ? ReadString(store, PKEY_Device_DeviceDesc) : "";
                string en = store != null ? ReadString(store, PKEY_Device_EnumeratorName) : "";
                list.Add(Clean(id ?? "") + "|" + Clean(fn) + "|" + Clean(dd) + "|" + Clean(en));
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

$script:lastSignature = ''
$script:lastBtScan = -1000000
$script:btPnpNames = @()

function Get-ConnectedBluetoothNames {
    $names = New-Object System.Collections.ArrayList
    foreach ($class in @('MEDIA', 'AudioEndpoint')) {
        $devices = @(Get-PnpDevice -Class $class -Status OK -ErrorAction SilentlyContinue)
        foreach ($d in $devices) {
            $inst = [string]$d.InstanceId
            if ($inst -like 'BTH*' -or $inst -like '*BTHENUM*') {
                $fn = ([string]$d.FriendlyName).Trim()
                if ($fn.Length -gt 0 -and -not $names.Contains($fn)) { [void]$names.Add($fn) }
            }
        }
    }
    return ,$names.ToArray()
}

$readTask = $null
$nextPoll = 0
try { $readTask = [SerchTubeAudioApi]::ReadCommandLine() } catch { $readTask = $null }

while ($true) {
    if ($null -ne $readTask -and $readTask.IsCompleted) {
        $line = $null
        try { $line = $readTask.Result } catch { $line = $null }
        $readTask = $null
        if ($null -eq $line) { break }
        try { $readTask = [SerchTubeAudioApi]::ReadCommandLine() } catch { $readTask = $null }
        if ($line.Trim().Length -gt 0) {
            try {
                $cmd = $line | ConvertFrom-Json
                if ($cmd.cmd -eq 'setDefault') {
                    $targetId = [string]$cmd.deviceId
                    $hr = [SerchTubeAudioApi]::SetDefault($targetId)
                    $response = @{
                        requestId = [string]$cmd.requestId
                        ok = ($hr -eq 0)
                        hr = $hr
                    } | ConvertTo-Json -Compress
                    Write-Line '##RES##' $response
                    $nextPoll = 0
                } elseif ($cmd.cmd -eq 'refresh') {
                    $nextPoll = 0
                    $script:lastBtScan = -1000000
                    $script:lastSignature = ''
                }
            } catch {}
        }
    }

    $now = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    if ($now -ge $nextPoll) {
        $nextPoll = $now + 1000
        try {
            if (($now - $script:lastBtScan) -ge 10000) {
                $script:lastBtScan = $now
                $script:btPnpNames = @(Get-ConnectedBluetoothNames)
            }
            $rawDevices = [SerchTubeAudioApi]::ListRender()
            $defaultId = [string][SerchTubeAudioApi]::GetDefaultId()
            $audio = @()
            $btDevices = @()
            foreach ($raw in $rawDevices) {
                $parts = @([string]$raw -split '\|', 4)
                if ($parts.Count -lt 4) { continue }
                $devId = $parts[0]
                $friendly = $parts[1]
                $desc = $parts[2]
                $enum = $parts[3]
                $isBt = ($enum -match '^BTH' -or $enum -match 'BLUETOOTH' -or $enum -match 'BTHENUM')
                $haystack = ($friendly + ' ' + $desc).ToLowerInvariant()
                if (-not $isBt) {
                    foreach ($bn in $script:btPnpNames) {
                        $lb = ([string]$bn).ToLowerInvariant().Trim()
                        if ($lb.Length -ge 3 -and ($haystack.Contains($lb) -or $lb.Contains($desc.ToLowerInvariant()))) {
                            $isBt = $true
                            break
                        }
                    }
                }
                $audio += @{
                    id = $devId
                    name = $friendly
                    deviceDesc = $desc
                    enumerator = $enum
                    isBluetooth = [bool]$isBt
                }
                if ($isBt) {
                    $already = $false
                    foreach ($b in $btDevices) {
                        if ($b.endpointId -eq $devId -or $b.name -eq $friendly) { $already = $true; break }
                    }
                    if (-not $already) {
                        $btDevices += @{ name = $friendly; endpointId = $devId; hasAudioEndpoint = $true }
                    }
                }
            }
            $deviceKey = (($audio | ForEach-Object { $_.id + '=' + $_.isBluetooth }) -join ';')
            $signature = $defaultId + '||' + $deviceKey + '||' + (($script:btPnpNames) -join ';')
            if ($signature -ne $script:lastSignature) {
                $script:lastSignature = $signature
                $state = @{
                    type = 'state'
                    audioDevices = @($audio)
                    bluetoothDevices = @($btDevices)
                    bluetoothPnp = @($script:btPnpNames)
                    defaultDeviceId = $defaultId
                    updatedAt = $now
                }
                Write-Line '##BT##' ($state | ConvertTo-Json -Compress -Depth 6)
            }
        } catch {
            Write-Line '##ERR##' ([string]$_.Exception.Message)
        }
    }
    Start-Sleep -Milliseconds 80
}
`;

interface PendingSet {
  resolve: (value: { ok: boolean; hrCode: number }) => void;
  timer: NodeJS.Timeout;
}

export class BluetoothAudioMonitor {
  private readonly platform: NodeJS.Platform;
  private readonly configPath: string;

  private proc: ChildProcessWithoutNullStreams | null = null;
  private stdoutBuffer = '';
  private started = false;
  private stopping = true;
  private restartTimer: NodeJS.Timeout | null = null;
  private retryTimer: NodeJS.Timeout | null = null;
  private reconcileTimer: NodeJS.Timeout | null = null;
  private restartDelay = 1000;
  private requestSequence = 0;

  private config: BluetoothMonitorConfig = { enabled: true, priority: [] };
  private configLoaded = false;
  private audioDevices: BluetoothAudioDevice[] = [];
  private defaultDeviceId = '';
  private connectedSignature: string | null = null;
  private lastSwitch: BluetoothLastSwitch | null = null;
  private lastError: string | null = null;
  private updatedAt = 0;
  private lastAttemptAt = 0;
  private lastAttemptId = '';
  private lastAttemptOk = true;
  private pendingSet = new Map<string, PendingSet>();
  private setQueue: Promise<void> = Promise.resolve();
  private stateWaiters = new Set<(snapshot: BluetoothSnapshot) => void>();
  private helperFiles = new Set<string>();
  private exitHookAttached = false;

  constructor(options: { platform?: NodeJS.Platform; configFile?: string } = {}) {
    this.platform = options.platform ?? process.platform;
    this.configPath = path.resolve(options.configFile || path.join(process.cwd(), CONFIG_FILE));
  }

  private readonly onProcessExit = () => {
    this.stopping = true;
    this.killHelper();
  };

  public start() {
    if (this.started) return;
    this.started = true;
    this.stopping = false;
    this.ensureConfig();
    if (!this.exitHookAttached) {
      process.once('exit', this.onProcessExit);
      this.exitHookAttached = true;
    }
    if (this.platform !== 'win32') {
      this.lastError = 'El monitor Bluetooth solo esta disponible en Windows.';
      return;
    }
    this.cleanupOldHelperFiles();
    this.spawnHelper();
  }

  /** Inicia el ayudante solo cuando la funcion se usa o hay favoritos activos. */
  public ensureStarted() {
    if (!this.started) this.start();
  }

  public stop() {
    this.started = false;
    this.stopping = true;
    if (this.exitHookAttached) {
      process.removeListener('exit', this.onProcessExit);
      this.exitHookAttached = false;
    }
    this.clearTimers();
    this.failPendingSet();
    this.killHelper();
    for (const file of Array.from(this.helperFiles)) this.removeHelperFile(file);
    for (const waiter of Array.from(this.stateWaiters)) waiter(this.getSnapshot());
    this.stateWaiters.clear();
  }

  private clearTimers() {
    for (const timer of [this.restartTimer, this.retryTimer, this.reconcileTimer]) {
      if (timer) clearTimeout(timer);
    }
    this.restartTimer = null;
    this.retryTimer = null;
    this.reconcileTimer = null;
  }

  private killHelper() {
    const proc = this.proc;
    this.proc = null;
    if (!proc) return;
    try { proc.stdin?.end(); } catch {}
    try { proc.kill(); } catch {}
  }

  private helperDirectory(): string {
    return path.join(process.cwd(), RUNTIME_DIR);
  }

  private cleanupOldHelperFiles() {
    try {
      const dir = this.helperDirectory();
      if (!fs.existsSync(dir)) return;
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      for (const name of fs.readdirSync(dir)) {
        if (!/^bluetooth-audio-.*\.ps1$/.test(name)) continue;
        const file = path.join(dir, name);
        try {
          if (fs.statSync(file).mtimeMs < cutoff) fs.unlinkSync(file);
        } catch {}
      }
    } catch {}
  }

  private writeHelperScript(): string {
    const dir = this.helperDirectory();
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `bluetooth-audio-${process.pid}-${Date.now().toString(36)}.ps1`);
    fs.writeFileSync(file, '\uFEFF' + POWERSHELL_HELPER, 'utf8');
    this.helperFiles.add(file);
    return file;
  }

  private removeHelperFile(file: string) {
    try {
      if (process.env.SERCHTUBE_BLUETOOTH_DEBUG !== '1' && fs.existsSync(file)) fs.unlinkSync(file);
    } catch {}
    this.helperFiles.delete(file);
  }

  private spawnHelper() {
    if (this.stopping || this.platform !== 'win32') return;
    let scriptPath = '';
    try {
      scriptPath = this.writeHelperScript();
      const systemRoot = process.env.SystemRoot || process.env.WINDIR || 'C:\\Windows';
      const bundledPowerShell = path.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const executable = fs.existsSync(bundledPowerShell) ? bundledPowerShell : 'powershell.exe';
      const child = spawn(
        executable,
        ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
        { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
      ) as ChildProcessWithoutNullStreams;
      this.proc = child;
      this.stdoutBuffer = '';
      this.connectedSignature = null;

      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => this.handleStdout(chunk));
      child.stderr.setEncoding('utf8');
      let stderrTail = '';
      child.stderr.on('data', (chunk: string) => {
        const text = String(chunk || '');
        stderrTail = (stderrTail + text).slice(-600);
        if (process.env.SERCHTUBE_BLUETOOTH_DEBUG === '1' && text.trim()) {
          console.warn('[Bluetooth][stderr]', text.trim().slice(0, 1200));
        }
      });
      child.on('error', (err) => {
        if (this.proc !== child) return;
        this.lastError = 'No se pudo iniciar PowerShell: ' + (err?.message || String(err));
      });
      child.on('exit', (code) => {
        if (this.proc === child) {
          this.proc = null;
          this.failPendingSet();
        }
        this.removeHelperFile(scriptPath);
        if (this.stopping) return;
        if (stderrTail.trim()) console.warn('[Bluetooth] PowerShell:', stderrTail.trim().slice(0, 400));
        if (!this.lastError) {
          this.lastError = 'El monitor Bluetooth se detuvo (codigo ' + (code ?? '?') + '). Reintentando...';
        }
        this.restartDelay = Math.min(30000, Math.round(this.restartDelay * 1.5));
        if (this.restartTimer) clearTimeout(this.restartTimer);
        this.restartTimer = setTimeout(() => {
          this.restartTimer = null;
          this.spawnHelper();
        }, this.restartDelay);
        this.restartTimer.unref?.();
      });
      this.restartDelay = 1000;
    } catch (err: any) {
      if (scriptPath) this.removeHelperFile(scriptPath);
      this.lastError = 'No se pudo iniciar el monitor Bluetooth: ' + (err?.message || String(err));
      this.restartDelay = Math.min(30000, Math.round(this.restartDelay * 1.5));
      if (this.restartTimer) clearTimeout(this.restartTimer);
      this.restartTimer = setTimeout(() => {
        this.restartTimer = null;
        this.spawnHelper();
      }, this.restartDelay);
      this.restartTimer.unref?.();
    }
  }

  private handleStdout(chunk: string) {
    this.stdoutBuffer += chunk;
    if (this.stdoutBuffer.length > MAX_STDOUT_BUFFER) {
      this.stdoutBuffer = this.stdoutBuffer.slice(-Math.floor(MAX_STDOUT_BUFFER / 2));
    }
    let newline = this.stdoutBuffer.indexOf('\n');
    while (newline !== -1) {
      const line = this.stdoutBuffer.slice(0, newline).replace(/\r$/, '');
      this.stdoutBuffer = this.stdoutBuffer.slice(newline + 1);
      try {
        if (line.startsWith('##BT##')) {
          this.applyDeviceState(JSON.parse(line.slice(6)));
        } else if (line.startsWith('##RES##')) {
          const response = JSON.parse(line.slice(7));
          this.resolvePendingSet(String(response?.requestId || ''), Boolean(response?.ok), Number(response?.hr || 0));
        } else if (line.startsWith('##ERR##')) {
          this.lastError = line.slice(7).trim() || 'Error del monitor Bluetooth';
        }
      } catch (err) {
        console.warn('[Bluetooth] Respuesta invalida del ayudante:', err);
      }
      if (process.env.SERCHTUBE_BLUETOOTH_DEBUG === '1' && line && !line.startsWith('##')) {
        console.warn('[Bluetooth][stdout]', line.slice(0, 1200));
      }
      newline = this.stdoutBuffer.indexOf('\n');
    }
  }

  private normalizeDeviceState(payload: any): BluetoothAudioDevice[] {
    if (!Array.isArray(payload?.audioDevices)) return [];
    const seen = new Set<string>();
    const devices: BluetoothAudioDevice[] = [];
    for (const raw of payload.audioDevices) {
      const id = cleanText(raw?.id, 512);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      devices.push({
        id,
        name: cleanText(raw?.name, 240) || cleanText(raw?.deviceDesc, 240) || 'Dispositivo de audio',
        deviceDesc: cleanText(raw?.deviceDesc, 240),
        enumerator: cleanText(raw?.enumerator, 80),
        isBluetooth: Boolean(raw?.isBluetooth),
        isDefault: false
      });
    }
    return devices;
  }

  public applyDeviceState(payload: any) {
    this.audioDevices = this.normalizeDeviceState(payload);
    this.defaultDeviceId = cleanText(payload?.defaultDeviceId, 512);
    this.updatedAt = Number(payload?.updatedAt) || Date.now();
    if (this.proc) this.lastError = null;

    const signature = this.computeConnectedSignature();
    const connectionChanged = signature !== this.connectedSignature;
    this.connectedSignature = signature;

    if (connectionChanged) {
      this.scheduleReconcile(true);
    } else if (!this.lastAttemptOk && this.lastAttemptId && this.lastAttemptId !== this.defaultDeviceId) {
      this.scheduleRetry();
    }

    for (const waiter of Array.from(this.stateWaiters)) waiter(this.getSnapshot());
    this.stateWaiters.clear();
  }

  private scheduleReconcile(force: boolean) {
    if (this.reconcileTimer) clearTimeout(this.reconcileTimer);
    this.reconcileTimer = setTimeout(() => {
      this.reconcileTimer = null;
      this.reconcile(force);
    }, force ? 30 : RECONCILE_DEBOUNCE_MS);
    this.reconcileTimer.unref?.();
  }

  private scheduleRetry() {
    if (this.retryTimer || this.stopping || !this.config.enabled) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.reconcile(false);
    }, RETRY_COOLDOWN_MS + 250);
    this.retryTimer.unref?.();
  }

  private clearRetry() {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
  }

  private findDevice(entry: BluetoothPriorityEntry): BluetoothAudioDevice | null {
    // El monitor sólo controla salidas Bluetooth: nunca debe tomar un altavoz USB/HDMI.
    const bluetoothDevices = this.audioDevices.filter(device => device.isBluetooth);
    if (entry.id) {
      const byId = bluetoothDevices.find(device => device.id === entry.id);
      if (byId) return byId;
    }
    const key = normalizeBluetoothKey(entry.name);
    if (!key) return null;
    const exact = bluetoothDevices.find(device => normalizeBluetoothKey(device.name) === key);
    if (exact) return exact;
    return bluetoothDevices.find(device => {
      const deviceName = normalizeBluetoothKey(device.name);
      return deviceName.length > 3 && (deviceName.includes(key) || key.includes(deviceName));
    }) || null;
  }

  private computeMatchedTarget(): { entry: BluetoothPriorityEntry; device: BluetoothAudioDevice } | null {
    for (const entry of this.config.priority) {
      const device = this.findDevice(entry);
      if (device) return { entry, device };
    }
    return null;
  }

  private computeConnectedSignature(): string {
    return this.config.priority
      .map(entry => this.findDevice(entry)?.id || '')
      .filter(Boolean)
      .join('|');
  }

  private reconcile(force = false) {
    this.ensureConfig();
    if (!this.config.enabled || !this.proc || this.stopping) return;
    const match = this.computeMatchedTarget();
    if (!match) return;
    const { device } = match;
    if (this.defaultDeviceId === device.id) {
      this.clearRetry();
      return;
    }
    const now = Date.now();
    if (!force && this.lastAttemptId === device.id) {
      if (now - this.lastAttemptAt < 3000) return;
      if (!this.lastAttemptOk && now - this.lastAttemptAt < RETRY_COOLDOWN_MS) return;
    }
    this.lastAttemptId = device.id;
    this.lastAttemptAt = now;

    void this.switchDefault(device.id, device.name, true).then(res => {
      this.lastAttemptOk = res.ok;
      this.lastSwitch = {
        at: Date.now(),
        ok: res.ok,
        name: device.name,
        automatic: true,
        message: res.ok
          ? 'Dispositivo favorito conectado: salida cambiada automaticamente.'
          : 'Windows rechazo el cambio automatico de salida (codigo ' + res.hrCode + ').'
      };
      this.updatedAt = Date.now();
      if (res.ok) {
        this.defaultDeviceId = device.id;
        this.lastError = null;
        this.clearRetry();
      } else {
        this.lastError = this.lastSwitch.message || null;
        this.scheduleRetry();
      }
    }).catch(() => {
      this.lastAttemptOk = false;
      this.scheduleRetry();
    });
  }

  private enqueueSet<T>(task: () => Promise<T>): Promise<T> {
    const result = this.setQueue.then(task, task);
    this.setQueue = result.then(() => undefined, () => undefined);
    return result;
  }

  private switchDefault(deviceId: string, name: string, automatic: boolean): Promise<{ ok: boolean; hrCode: number }> {
    return this.enqueueSet(async () => {
      const res = await this.sendSetDefault(deviceId);
      if (!automatic) {
        this.lastSwitch = {
          at: Date.now(),
          ok: res.ok,
          name,
          automatic: false,
          message: res.ok
            ? 'Salida de audio cambiada manualmente.'
            : 'No se pudo cambiar la salida de audio (codigo ' + res.hrCode + ').'
        };
        this.updatedAt = Date.now();
        if (res.ok) {
          this.defaultDeviceId = deviceId;
          this.lastError = null;
        } else {
          this.lastError = this.lastSwitch.message || null;
        }
      }
      return res;
    });
  }

  private sendSetDefault(deviceId: string): Promise<{ ok: boolean; hrCode: number }> {
    return new Promise(resolve => {
      const proc = this.proc;
      if (!proc || !proc.stdin || proc.killed) {
        resolve({ ok: false, hrCode: -1 });
        return;
      }
      const requestId = `${Date.now().toString(36)}-${++this.requestSequence}`;
      const timer = setTimeout(() => {
        this.pendingSet.delete(requestId);
        resolve({ ok: false, hrCode: -2 });
      }, SET_DEFAULT_TIMEOUT_MS);
      this.pendingSet.set(requestId, { resolve, timer });
      const fail = (hrCode: number) => {
        const pending = this.pendingSet.get(requestId);
        if (!pending) return;
        clearTimeout(pending.timer);
        this.pendingSet.delete(requestId);
        pending.resolve({ ok: false, hrCode });
      };
      try {
        proc.stdin.write(JSON.stringify({ cmd: 'setDefault', requestId, deviceId }) + '\n', (err) => {
          if (err) fail(-1);
        });
      } catch {
        fail(-1);
      }
    });
  }

  private resolvePendingSet(requestId: string, ok: boolean, hrCode: number) {
    const pending = requestId
      ? this.pendingSet.get(requestId)
      : this.pendingSet.values().next().value as PendingSet | undefined;
    if (!pending) return;
    if (requestId) this.pendingSet.delete(requestId);
    else {
      for (const [key, value] of this.pendingSet) {
        if (value === pending) {
          this.pendingSet.delete(key);
          break;
        }
      }
    }
    clearTimeout(pending.timer);
    pending.resolve({ ok, hrCode });
  }

  private failPendingSet() {
    for (const pending of this.pendingSet.values()) {
      clearTimeout(pending.timer);
      pending.resolve({ ok: false, hrCode: -1 });
    }
    this.pendingSet.clear();
  }

  private ensureConfig() {
    if (this.configLoaded) return;
    this.configLoaded = true;
    try {
      if (!fs.existsSync(this.configPath)) {
        this.config = { enabled: true, priority: [] };
        return;
      }
      const parsed = JSON.parse(fs.readFileSync(this.configPath, 'utf8'));
      this.config = {
        enabled: parsed?.enabled !== false,
        priority: sanitizePriority(parsed?.priority)
      };
    } catch (err) {
      console.warn('[Bluetooth] No se pudo leer la configuracion; usando valores por defecto:', err);
      this.config = { enabled: true, priority: [] };
    }
  }

  private persistConfig() {
    const dir = path.dirname(this.configPath);
    fs.mkdirSync(dir, { recursive: true });
    const tempPath = `${this.configPath}.${process.pid}.tmp`;
    const serialized = JSON.stringify(this.config, null, 2);
    try {
      fs.writeFileSync(tempPath, serialized, 'utf8');
      fs.renameSync(tempPath, this.configPath);
    } catch (err) {
      try { if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath); } catch {}
      throw err;
    }
  }

  public getConfig(): BluetoothMonitorConfig {
    this.ensureConfig();
    return { enabled: this.config.enabled, priority: this.config.priority.map(entry => ({ ...entry })) };
  }

  public updateConfig(patch: { enabled?: unknown; priority?: unknown }): BluetoothSnapshot {
    this.ensureConfig();
    if (!patch || typeof patch !== 'object') throw new TypeError('Configuracion invalida.');
    let changed = false;
    if (patch.enabled !== undefined) {
      if (typeof patch.enabled !== 'boolean') throw new TypeError('El campo enabled debe ser booleano.');
      this.config.enabled = patch.enabled;
      changed = true;
    }
    if (patch.priority !== undefined) {
      if (!Array.isArray(patch.priority)) throw new TypeError('La prioridad debe ser una lista de dispositivos.');
      this.config.priority = sanitizePriority(patch.priority);
      changed = true;
    }
    if (!changed) return this.getSnapshot();

    this.persistConfig();
    this.clearRetry();
    this.lastAttemptId = '';
    this.lastAttemptOk = true;
    this.lastAttemptAt = 0;
    this.connectedSignature = this.computeConnectedSignature();
    this.updatedAt = Date.now();
    if (this.config.enabled && this.config.priority.length > 0) this.ensureStarted();
    if (this.config.enabled) this.reconcile(true);
    return this.getSnapshot();
  }

  public async refresh(timeoutMs = 2200): Promise<BluetoothSnapshot> {
    this.ensureConfig();
    this.lastAttemptId = '';
    this.lastAttemptOk = true;
    this.lastAttemptAt = 0;
    if (!this.proc) return this.getSnapshot();

    const stateArrived = new Promise<void>(resolve => {
      const waiter = (snapshot: BluetoothSnapshot) => {
        clearTimeout(timer);
        this.stateWaiters.delete(waiter);
        resolve();
      };
      const timer = setTimeout(() => {
        this.stateWaiters.delete(waiter);
        resolve();
      }, timeoutMs);
      timer.unref?.();
      this.stateWaiters.add(waiter);
    });
    try {
      this.proc.stdin.write(JSON.stringify({ cmd: 'refresh' }) + '\n');
    } catch {}
    await stateArrived;
    return this.getSnapshot();
  }

  public async setDefaultNow(deviceId: string): Promise<{ ok: boolean; message: string; snapshot: BluetoothSnapshot }> {
    this.ensureConfig();
    const cleanId = cleanText(deviceId, 512);
    const device = this.audioDevices.find(item => item.id === cleanId);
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
    const devices: BluetoothAudioDevice[] = this.audioDevices.map(device => ({
      ...device,
      isDefault: Boolean(this.defaultDeviceId) && device.id === this.defaultDeviceId
    }));
    const matched = this.computeMatchedTarget();
    return {
      supported: this.platform === 'win32',
      active: Boolean(this.proc),
      platform: this.platform,
      enabled: this.config.enabled,
      priority: this.config.priority.map(entry => {
        const device = this.findDevice(entry);
        return {
          ...entry,
          id: device?.id || entry.id,
          name: device?.name || entry.name || '',
          connected: Boolean(device),
          isDefault: Boolean(device) && Boolean(this.defaultDeviceId) && device!.id === this.defaultDeviceId
        };
      }),
      audioDevices: devices,
      defaultDeviceId: this.defaultDeviceId,
      matchedPriorityId: matched?.device?.id || null,
      lastSwitch: this.lastSwitch ? { ...this.lastSwitch } : null,
      error: this.lastError,
      updatedAt: this.updatedAt
    };
  }
}

export const bluetoothAudioMonitor = new BluetoothAudioMonitor();
