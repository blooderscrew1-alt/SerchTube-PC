import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Smartphone, Download, Copy, Check, ExternalLink, Cable, Wifi } from 'lucide-react';

/**
 * URL pública del APK de Serch Mic Client (app satélite Android).
 * El APK se publica en GitHub junto al código fuente del PC; el QR apunta
 * directamente a esa URL para que el teléfono lo descargue con la cámara.
 */
export const DEFAULT_MIC_CLIENT_APK_URL =
  'https://raw.githubusercontent.com/blooderscrew1-alt/SerchTube-PC/main/public/SerchMicClient-1.3.apk';
export const DEFAULT_MIC_CLIENT_VERSION = '1.3';
const MIC_CLIENT_VERSION_ENDPOINT = '/mic-client-version.json';
const VB_CABLE_URL = 'https://vb-audio.com/Cable/';
const MIC_CLIENT_SOURCE_URL = 'https://github.com/blooderscrew1-alt/SerchTube-PC/tree/main/mic-client';

interface MicClientVersionInfo {
  apkUrl?: string;
  versionName?: string;
  versionCode?: number;
  notes?: string;
}

/**
 * Tarjeta para Ajustes: muestra un QR que descarga el APK de Serch Mic Client
 * directamente desde GitHub en el teléfono, con los pasos de instalación y el
 * enlace de VB-Cable necesario para que el PC lo reconozca como micrófono.
 */
export const MicClientDownloadCard: React.FC = () => {
  const [apkUrl, setApkUrl] = useState<string>(DEFAULT_MIC_CLIENT_APK_URL);
  const [version, setVersion] = useState<string>(DEFAULT_MIC_CLIENT_VERSION);
  const [notes, setNotes] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(MIC_CLIENT_VERSION_ENDPOINT, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((info: MicClientVersionInfo | null) => {
        if (!alive || !info) return;
        if (typeof info.apkUrl === 'string' && /^https?:\/\//i.test(info.apkUrl)) {
          setApkUrl(info.apkUrl);
        }
        if (typeof info.versionName === 'string' && info.versionName) {
          setVersion(info.versionName);
        }
        if (typeof info.notes === 'string') {
          setNotes(info.notes);
        }
      })
      .catch(() => {
        /* Sin endpoint (versión antigua): se usa la URL por defecto de GitHub. */
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(apkUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* portapapeles no disponible */
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 items-center md:items-start">
        {/* QR de descarga directa desde GitHub */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <div className="rounded-2xl bg-white p-3 shadow-lg" data-testid="mic-client-apk-qr">
            <QRCodeSVG
              value={apkUrl}
              size={164}
              level="M"
              marginSize={1}
              bgColor="#ffffff"
              fgColor="#09090b"
              title="Descargar Serch Mic Client APK"
            />
          </div>
          <span className="text-[10px] font-mono text-gray-400">
            Escanea con la cámara del teléfono
          </span>
        </div>

        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-sm font-bold text-white">Serch Mic Client (Android)</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                v{version}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {notes ||
                'App satélite que convierte el teléfono en control por voz y en un micrófono inalámbrico más para el PC.'}
            </p>
          </div>

          <ol className="text-xs text-gray-300 space-y-1.5 list-decimal list-inside">
            <li>
              <span className="text-white font-semibold">Escanea el QR</span> con el teléfono: el APK se
              descarga directamente desde GitHub.
            </li>
            <li>
              Abre el archivo e instálalo (si Android lo pide, permite{' '}
              <span className="text-gray-400">instalar apps desconocidas</span>). Si tenías la versión
              anterior de AI Studio, desinstálala primero: la firma cambió.
            </li>
            <li>
              En el PC instala{' '}
              <a
                href={VB_CABLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-400 hover:text-red-300 underline underline-offset-2 inline-flex items-center gap-0.5"
              >
                VB-Cable <ExternalLink size={11} />
              </a>{' '}
              (una sola vez): Windows mostrará el micrófono virtual <span className="text-white">“CABLE Output”</span>.
            </li>
            <li>
              Conecta la app al PC (Wi-Fi o QR de emparejamiento). La app ya es solo micrófono directo:
              no tiene ajustes de idioma ni de reconocimiento de voz.
            </li>
            <li>
              Elige <span className="text-white">“CABLE Output”</span> como micrófono en SerchTube o en
              cualquier otra app del PC. Al decir la palabra clave, el teléfono enviará su audio al PC.
            </li>
            <li>
              Si varios teléfonos están cerca, la <span className="text-white">Sintonía Mesh</span> deja
              hablar solo a uno. En los Ajustes del PC elige la jerarquía{' '}
              <span className="text-white">“PC primero”</span> o <span className="text-white">“Satélites primero”</span>.
            </li>
          </ol>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors"
            >
              <Download size={14} />
              Descargar APK
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-gray-200 text-xs font-semibold border border-white/10 transition-colors cursor-pointer"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              {copied ? 'Enlace copiado' : 'Copiar enlace'}
            </button>
            <a
              href={MIC_CLIENT_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-gray-200 text-xs font-semibold border border-white/10 transition-colors"
            >
              <ExternalLink size={13} />
              Código fuente
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
        <div className="flex items-start gap-2 rounded-xl bg-white/[0.03] border border-white/10 p-2.5">
          <Smartphone size={15} className="text-red-400 shrink-0 mt-0.5" />
          <span className="text-gray-400">
            El QR apunta a GitHub, así que funciona aunque el PC esté apagado o el teléfono use datos móviles.
          </span>
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-white/[0.03] border border-white/10 p-2.5">
          <Wifi size={15} className="text-sky-400 shrink-0 mt-0.5" />
          <span className="text-gray-400">
            Para controlar la música y hablarle al PC, el teléfono y el PC deben estar en la misma red Wi-Fi.
          </span>
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-white/[0.03] border border-white/10 p-2.5">
          <Cable size={15} className="text-emerald-400 shrink-0 mt-0.5" />
          <span className="text-gray-400">
            Sin VB-Cable el PC no tendrá el micrófono virtual; el estado se ve en <span className="font-mono">/api/virtual-mic/status</span>.
          </span>
        </div>
      </div>
    </div>
  );
};

export default MicClientDownloadCard;
