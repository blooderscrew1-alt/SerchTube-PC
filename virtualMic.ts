/**
 * Micrófono virtual para los satélites Android (modo "Micrófono directo").
 *
 * El teléfono captura PCM 16 kHz mono 16-bit y lo envía por WebSocket en
 * tramas binarias cuando detecta la palabra clave. Este módulo alimenta ese
 * audio a un pequeño puente de Windows (scripts/virtual-mic-bridge.ps1) que
 * lo reproduce en "CABLE Input" (VB-Cable). Windows expone entonces
 * "CABLE Output" como un micrófono más para cualquier aplicación del PC.
 *
 * Solo hay un emisor activo a la vez (el último que pidió el micrófono);
 * así varios teléfonos pueden convivir en la casa sin mezclar audio.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { WebSocket } from "ws";

export const DIRECT_MIC_SAMPLE_RATE = 16000;
const HELPER_START_TIMEOUT_MS = 12000;
const HELPER_IDLE_SHUTDOWN_MS = 12000;
const MAX_STDIN_BACKLOG_BYTES = 16000; // ~0.5 s de audio: si se acumula, descartamos

export interface DirectMicStatus {
  active: boolean;
  ready: boolean;
  device: string;
  nodeId: string;
  nodeName: string;
  senders: number;
  error: string;
  sampleRate: number;
  updatedAt: number;
}

interface ActiveSender {
  ws: WebSocket;
  room: string;
  nodeId: string;
  nodeName: string;
  startedAt: number;
  lastAudioAt: number;
  frames: number;
}

export interface MicPolicy {
  /** 'pc_first': el micrófono de la PC manda; 'satellite_first': mandan los satélites. */
  priority: "pc_first" | "satellite_first";
  /** true si el micrófono local de la PC está en uso en este momento. */
  pcMicActive: boolean;
}

interface VirtualMicOptions {
  sendTo?: (ws: WebSocket, payload: Record<string, unknown>) => void;
  onStatusChange?: (status: DirectMicStatus) => void;
  /** Jerarquía PC / satélites configurable desde los ajustes del PC. */
  getMicPolicy?: () => MicPolicy;
}

function findBridgeScript(): string | null {
  const candidates: string[] = [];
  try {
    candidates.push(path.join(process.cwd(), "scripts", "virtual-mic-bridge.ps1"));
  } catch {}
  try {
    const entry = process.argv[1] ? path.dirname(process.argv[1]) : "";
    if (entry) {
      candidates.push(path.join(entry, "scripts", "virtual-mic-bridge.ps1"));
      candidates.push(path.join(entry, "..", "scripts", "virtual-mic-bridge.ps1"));
    }
  } catch {}
  try {
    const execDir = path.dirname(process.execPath);
    candidates.push(path.join(execDir, "scripts", "virtual-mic-bridge.ps1"));
    candidates.push(path.join(execDir, "..", "scripts", "virtual-mic-bridge.ps1"));
  } catch {}
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return c;
    } catch {}
  }
  return null;
}

export class VirtualMicBridge {
  private helper: ChildProcessWithoutNullStreams | null = null;
  private helperReady = false;
  private helperStarting: Promise<{ ok: boolean; error?: string; message?: string; device?: string }> | null = null;
  private active: ActiveSender | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private stdoutBuffer = "";
  private device = "";
  private lastError = "";
  private updatedAt = Date.now();
  private readonly sendTo: (ws: WebSocket, payload: Record<string, unknown>) => void;
  private readonly onStatusChange?: (status: DirectMicStatus) => void;
  private readonly getMicPolicy?: () => MicPolicy;

  constructor(options: VirtualMicOptions = {}) {
    this.sendTo = options.sendTo || ((ws, payload) => {
      try {
        if (ws.readyState === 1) ws.send(JSON.stringify(payload));
      } catch {}
    });
    this.onStatusChange = options.onStatusChange;
    this.getMicPolicy = options.getMicPolicy;
  }

  public getStatus(): DirectMicStatus {
    return {
      active: !!this.active,
      ready: this.helperReady,
      device: this.device,
      nodeId: this.active?.nodeId || "",
      nodeName: this.active?.nodeName || "",
      senders: this.active ? 1 : 0,
      error: this.lastError,
      sampleRate: DIRECT_MIC_SAMPLE_RATE,
      updatedAt: this.updatedAt,
    };
  }

  private touch() {
    this.updatedAt = Date.now();
    try {
      this.onStatusChange?.(this.getStatus());
    } catch {}
  }

  /**
   * Procesa mensajes de control (texto JSON) relacionados con el micrófono
   * directo. Devuelve true si el mensaje ya fue consumido.
   */
  public async handleControl(
    payload: any,
    ws: WebSocket,
    client?: { nodeId?: string; nodeName?: string }
  ): Promise<boolean> {
    if (!payload || typeof payload !== "object") return false;
    const type = String(payload.type || "");

    if (type === "direct_mic_start") {
      const nodeId = String(payload.nodeId || client?.nodeId || "android-satellite");
      const nodeName = String(payload.nodeName || client?.nodeName || "Satélite Android");
      const room = String(payload.room || (client as any)?.room || "serchtube-master");
      const result = await this.startSender(ws, nodeId, nodeName, room);
      this.sendTo(ws, {
        type: "direct_mic_state",
        ok: result.ok,
        active: result.ok,
        ready: result.ok,
        device: this.device,
        error: result.error || "",
        message: result.message || (result.ok
          ? `Micrófono directo activo: PC escucha en "${this.device}"`
          : "No se pudo activar el micrófono virtual en el PC"),
        sampleRate: DIRECT_MIC_SAMPLE_RATE,
      });
      this.touch();
      return true;
    }

    if (type === "direct_mic_stop") {
      if (this.active && this.active.ws === ws) {
        this.sendTo(ws, {
          type: "direct_mic_state",
          ok: true,
          active: false,
          ready: this.helperReady,
          device: this.device,
          message: "Micrófono directo detenido",
          sampleRate: DIRECT_MIC_SAMPLE_RATE,
        });
        this.stopSender(ws, "client_stop");
      }
      return true;
    }

    if (type === "direct_mic_ping") {
      this.sendTo(ws, {
        type: "direct_mic_state",
        ok: true,
        active: !!(this.active && this.active.ws === ws),
        ready: this.helperReady,
        device: this.device,
        message: this.helperReady ? "Micrófono virtual listo" : (this.lastError || "Micrófono virtual inactivo"),
        sampleRate: DIRECT_MIC_SAMPLE_RATE,
      });
      return true;
    }

    return false;
  }

  public async startSender(ws: WebSocket, nodeId: string, nodeName: string, room: string = "serchtube-master") {
    this.clearIdleTimer();

    // Jerarquía de micrófonos: con "PC primero" y el micrófono local de la PC en
    // uso, el satélite debe esperar (el PC es quien atiende al usuario).
    const policy = this.getMicPolicy?.();
    if (policy && policy.priority === "pc_first" && policy.pcMicActive) {
      const message = "El micrófono del PC tiene prioridad en este momento";
      this.lastError = "PC_MIC_PRIORITY";
      this.touch();
      return { ok: false, error: "PC_MIC_PRIORITY", message };
    }

    // Si ya transmitía otro teléfono, se le avisa y se libera el dispositivo.
    if (this.active && this.active.ws !== ws) {
      const previous = this.active;
      this.sendTo(previous.ws, {
        type: "direct_mic_state",
        ok: false,
        active: false,
        ready: this.helperReady,
        device: this.device,
        error: "REPLACED",
        message: "Otro satélite tomó el micrófono directo",
        sampleRate: DIRECT_MIC_SAMPLE_RATE,
      });
    }

    this.active = {
      ws,
      room,
      nodeId,
      nodeName,
      startedAt: Date.now(),
      lastAudioAt: Date.now(),
      frames: 0,
    };

    const helper = await this.ensureHelper();
    if (!helper.ok) {
      if (this.active?.ws === ws) this.active = null;
      this.touch();
      return helper;
    }

    this.lastError = "";
    this.touch();
    return helper;
  }

  /** Recibe una trama binaria PCM del satélite. */
  public pushAudio(ws: WebSocket, chunk: Buffer | ArrayBuffer | Buffer[]) {
    const active = this.active;
    if (!active || active.ws !== ws) return;
    const buf = Buffer.isBuffer(chunk)
      ? chunk
      : Array.isArray(chunk)
        ? Buffer.concat(chunk)
        : Buffer.from(chunk);
    if (buf.length === 0) return;

    active.lastAudioAt = Date.now();
    active.frames++;

    const helper = this.helper;
    if (!this.helperReady || !helper || !helper.stdin || helper.stdin.destroyed || !helper.stdin.writable) {
      return;
    }
    // Si el puente va atrasado (red lenta / dispositivo bloqueado) descartamos
    // audio viejo en vez de acumular latencia.
    if (helper.stdin.writableLength > MAX_STDIN_BACKLOG_BYTES) return;
    try {
      helper.stdin.write(buf);
    } catch {}
  }

  /** Detiene la transmisión si el WebSocket del emisor se cierra. */
  public removeSender(ws: WebSocket) {
    if (this.active && this.active.ws === ws) {
      this.stopSender(ws, "disconnected");
    }
  }

  private stopSender(ws: WebSocket, reason: string) {
    if (!this.active || this.active.ws !== ws) return;
    const prev = this.active;
    this.active = null;
    this.scheduleIdleShutdown();
    this.touch();
    console.log(`[VirtualMic] Emisor detenido (${reason}): ${prev.nodeName} (${prev.nodeId}) tras ${prev.frames} tramas`);
  }

  private clearIdleTimer() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }

  private scheduleIdleShutdown() {
    this.clearIdleTimer();
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (!this.active) this.shutdownHelper();
    }, HELPER_IDLE_SHUTDOWN_MS);
    try {
      this.idleTimer.unref?.();
    } catch {}
  }

  private async ensureHelper(): Promise<{ ok: boolean; error?: string; message?: string; device?: string }> {
    if (this.helperReady && this.helper) {
      return { ok: true, device: this.device };
    }
    if (this.helperStarting) return this.helperStarting;
    this.helperStarting = this.spawnHelper().finally(() => {
      this.helperStarting = null;
    });
    return this.helperStarting;
  }

  private spawnHelper(): Promise<{ ok: boolean; error?: string; message?: string; device?: string }> {
    return new Promise((resolve) => {
      const script = findBridgeScript();
      if (!script) {
        const message = "No se encontró scripts/virtual-mic-bridge.ps1 junto al servidor.";
        this.lastError = "BRIDGE_SCRIPT_MISSING";
        resolve({ ok: false, error: "BRIDGE_SCRIPT_MISSING", message });
        return;
      }
      if (process.platform !== "win32") {
        this.lastError = "UNSUPPORTED_PLATFORM";
        resolve({ ok: false, error: "UNSUPPORTED_PLATFORM", message: "El micrófono virtual solo está disponible en Windows." });
        return;
      }

      let settled = false;
      const finish = (result: { ok: boolean; error?: string; message?: string; device?: string }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        resolve(result);
      };

      let child: ChildProcessWithoutNullStreams;
      try {
        child = spawn(
          "powershell.exe",
          ["-NoProfile", "-NoLogo", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script, "-SampleRate", String(DIRECT_MIC_SAMPLE_RATE)],
          { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] }
        );
      } catch (err: any) {
        this.lastError = "POWERSHELL_SPAWN_FAILED";
        finish({ ok: false, error: this.lastError, message: err?.message || String(err) });
        return;
      }

      this.helper = child;
      this.helperReady = false;
      this.stdoutBuffer = "";
      let stderrTail = "";

      const timeout = setTimeout(() => {
        this.lastError = "HELPER_TIMEOUT";
        finish({ ok: false, error: this.lastError, message: "El puente de audio de Windows no respondió a tiempo." });
        try { child.kill(); } catch {}
      }, HELPER_START_TIMEOUT_MS);
      try { (timeout as any).unref?.(); } catch {}

      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (text: string) => {
        this.stdoutBuffer += text;
        let idx: number;
        while ((idx = this.stdoutBuffer.indexOf("\n")) >= 0) {
          const line = this.stdoutBuffer.slice(0, idx).trim();
          this.stdoutBuffer = this.stdoutBuffer.slice(idx + 1);
          if (!line) continue;
          if (line.startsWith("READY|")) {
            this.device = line.slice("READY|".length).trim();
            this.helperReady = true;
            this.lastError = "";
            console.log(`[VirtualMic] Puente listo. Micrófono virtual disponible en: ${this.device}`);
            finish({ ok: true, device: this.device });
          } else if (line.startsWith("ERROR|")) {
            const parts = line.split("|");
            const code = parts[1] || "HELPER_ERROR";
            const detail = parts.slice(2).join("|") || "Error del puente de audio";
            this.lastError = code;
            console.warn(`[VirtualMic] ${code}: ${detail}`);
            finish({ ok: false, error: code, message: detail });
          }
        }
      });

      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (text: string) => {
        stderrTail = (stderrTail + text).slice(-2000);
      });

      child.on("error", (err) => {
        this.helperReady = false;
        this.lastError = "HELPER_ERROR";
        finish({ ok: false, error: "HELPER_ERROR", message: err.message });
      });

      child.on("exit", (code) => {
        if (this.helper === child) {
          this.helper = null;
          this.helperReady = false;
        }
        if (!settled) {
          const detail = stderrTail.trim() || `El puente de audio terminó con código ${code}.`;
          this.lastError = "HELPER_EXIT";
          finish({ ok: false, error: "HELPER_EXIT", message: detail });
        }
        // Si el puente muere mientras había un emisor activo, se le avisa.
        if (this.active) {
          const active = this.active;
          this.active = null;
          this.sendTo(active.ws, {
            type: "direct_mic_state",
            ok: false,
            active: false,
            ready: false,
            device: this.device,
            error: this.lastError || "HELPER_EXIT",
            message: "El micrófono virtual del PC se detuvo inesperadamente",
            sampleRate: DIRECT_MIC_SAMPLE_RATE,
          });
          this.touch();
        }
      });
    });
  }

  private shutdownHelper() {
    const child = this.helper;
    this.helper = null;
    this.helperReady = false;
    if (!child) return;
    try {
      child.stdin.end();
    } catch {}
    const killTimer = setTimeout(() => {
      try { child.kill(); } catch {}
    }, 1500);
    try { (killTimer as any).unref?.(); } catch {}
  }

  /** Cierre limpio al apagar el servidor. */
  public dispose() {
    this.clearIdleTimer();
    this.active = null;
    if (this.helper) {
      try { this.helper.stdin.end(); } catch {}
      try { this.helper.kill(); } catch {}
    }
    this.helper = null;
    this.helperReady = false;
  }
}
