# Puente de audio: recibe PCM 16 kHz mono 16-bit por stdin y lo reproduce en
# el extremo de reproduccion de un cable virtual (VB-Cable "CABLE Input").
# Windows expone ese extremo como un microfono ("CABLE Output") para cualquier
# aplicacion (Discord, juegos, navegador, SerchTube, etc.).
#
# Salida por stdout:
#   READY|<nombre del dispositivo>   listo para recibir audio
#   ERROR|<codigo>|<detalle>         no se pudo abrir el dispositivo
#
# Se lanza desde el servidor Node (virtualMic.ts). No abrir manualmente.
param([int]$SampleRate = 16000)

$ErrorActionPreference = 'Stop'

$source = @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

public static class SerchVirtualMic
{
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct WAVEOUTCAPS
    {
        public ushort wMid;
        public ushort wPid;
        public uint vDriverVersion;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)]
        public string szPname;
        public uint dwFormats;
        public ushort wChannels;
        public ushort wReserved1;
        public uint dwSupport;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct WAVEFORMATEX
    {
        public ushort wFormatTag;
        public ushort nChannels;
        public uint nSamplesPerSec;
        public uint nAvgBytesPerSec;
        public ushort nBlockAlign;
        public ushort wBitsPerSample;
        public ushort cbSize;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct WAVEHDR
    {
        public IntPtr lpData;
        public uint dwBufferLength;
        public uint dwBytesRecorded;
        public IntPtr dwUser;
        public uint dwFlags;
        public uint dwLoops;
        public IntPtr lpNext;
        public IntPtr reserved;
    }

    [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
    private static extern uint waveOutGetNumDevs();

    [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
    private static extern uint waveOutGetDevCaps(UIntPtr uDeviceID, out WAVEOUTCAPS pwoc, uint cbwoc);

    [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
    private static extern uint waveOutOpen(out IntPtr hwo, UIntPtr uDeviceID, ref WAVEFORMATEX pwfx, IntPtr dwCallback, IntPtr dwInstance, uint fdwOpen);

    [DllImport("winmm.dll")]
    private static extern uint waveOutPrepareHeader(IntPtr hwo, IntPtr pwh, uint cbwh);

    [DllImport("winmm.dll")]
    private static extern uint waveOutUnprepareHeader(IntPtr hwo, IntPtr pwh, uint cbwh);

    [DllImport("winmm.dll")]
    private static extern uint waveOutWrite(IntPtr hwo, IntPtr pwh, uint cbwh);

    [DllImport("winmm.dll")]
    private static extern uint waveOutReset(IntPtr hwo);

    [DllImport("winmm.dll")]
    private static extern uint waveOutClose(IntPtr hwo);

    private static bool LooksLikeVirtualCable(string name)
    {
        if (string.IsNullOrEmpty(name)) return false;
        string l = name.ToLowerInvariant();
        if (l.Contains("cable") && l.Contains("input")) return true;
        if (l.Contains("voicemeeter") && l.Contains("input")) return true;
        if (l.Contains("hifi cable") && l.Contains("input")) return true;
        return false;
    }

    public static int Run(int sampleRate)
    {
        int count = (int)waveOutGetNumDevs();
        int chosen = -1;
        string chosenName = "";
        for (int i = 0; i < count; i++)
        {
            WAVEOUTCAPS caps;
            uint capsResult = waveOutGetDevCaps(new UIntPtr((uint)i), out caps, (uint)Marshal.SizeOf(typeof(WAVEOUTCAPS)));
            if (capsResult != 0) continue;
            string name = caps.szPname ?? "";
            if (!LooksLikeVirtualCable(name)) continue;
            bool exact = name.IndexOf("CABLE Input", StringComparison.OrdinalIgnoreCase) >= 0;
            if (chosen < 0 || exact)
            {
                chosen = i;
                chosenName = name;
            }
            if (exact) break;
        }

        if (chosen < 0)
        {
            Console.WriteLine("ERROR|VB_CABLE_NOT_FOUND|No se encontro 'CABLE Input'. Instala VB-Cable (vb-audio.com/Cable) para que el PC reconozca el microfono satelite.");
            return 3;
        }

        WAVEFORMATEX fmt = new WAVEFORMATEX();
        fmt.wFormatTag = 1; // PCM
        fmt.nChannels = 1;
        fmt.nSamplesPerSec = (uint)sampleRate;
        fmt.wBitsPerSample = 16;
        fmt.nBlockAlign = 2;
        fmt.nAvgBytesPerSec = (uint)(sampleRate * 2);
        fmt.cbSize = 0;

        IntPtr hwo;
        uint openResult = waveOutOpen(out hwo, new UIntPtr((uint)chosen), ref fmt, IntPtr.Zero, IntPtr.Zero, 0);
        if (openResult != 0)
        {
            Console.WriteLine("ERROR|WAVEOUT_OPEN|waveOutOpen devolvio " + openResult + " para " + chosenName);
            return 4;
        }

        // 8 bloques de 40 ms = 320 ms de cola: suficiente para absorber jitter de red
        // sin acumular latencia (si se llena, se descarta el bloque nuevo).
        int bufferMs = 40;
        int frameBytes = (sampleRate * 2 * bufferMs) / 1000;
        int bufferCount = 8;
        int headerSize = Marshal.SizeOf(typeof(WAVEHDR));

        IntPtr[] dataPtrs = new IntPtr[bufferCount];
        IntPtr[] hdrPtrs = new IntPtr[bufferCount];
        bool[] inUse = new bool[bufferCount];
        for (int i = 0; i < bufferCount; i++)
        {
            dataPtrs[i] = Marshal.AllocHGlobal(frameBytes);
            hdrPtrs[i] = Marshal.AllocHGlobal(headerSize);
            WAVEHDR h = new WAVEHDR();
            h.lpData = dataPtrs[i];
            h.dwBufferLength = (uint)frameBytes;
            h.dwFlags = 0;
            Marshal.StructureToPtr(h, hdrPtrs[i], false);
            waveOutPrepareHeader(hwo, hdrPtrs[i], (uint)headerSize);
        }

        Console.WriteLine("READY|" + chosenName);
        Console.Out.Flush();

        byte[] pending = new byte[frameBytes];
        int filled = 0;
        int next = 0;
        Stream input = Console.OpenStandardInput();

        while (true)
        {
            int want = frameBytes - filled;
            int got;
            try { got = input.Read(pending, filled, want); }
            catch { break; }
            if (got <= 0) break;
            filled += got;
            if (filled < frameBytes) continue;
            filled = 0;

            int slot = -1;
            for (int attempt = 0; attempt < 10 && slot < 0; attempt++)
            {
                for (int i = 0; i < bufferCount; i++)
                {
                    int idx = (next + i) % bufferCount;
                    if (!inUse[idx]) { slot = idx; break; }
                }
                if (slot >= 0) break;
                for (int i = 0; i < bufferCount; i++)
                {
                    if (!inUse[i]) continue;
                    WAVEHDR probe = (WAVEHDR)Marshal.PtrToStructure(hdrPtrs[i], typeof(WAVEHDR));
                    if ((probe.dwFlags & 1) != 0) inUse[i] = false; // WHDR_DONE
                }
                if (slot < 0) Thread.Sleep(4);
            }
            if (slot < 0) continue; // dispositivo lento: descartar para mantener tiempo real

            Marshal.Copy(pending, 0, dataPtrs[slot], frameBytes);
            WAVEHDR hdr = (WAVEHDR)Marshal.PtrToStructure(hdrPtrs[slot], typeof(WAVEHDR));
            hdr.dwBufferLength = (uint)frameBytes;
            hdr.dwBytesRecorded = 0;
            hdr.dwFlags &= ~1u;
            Marshal.StructureToPtr(hdr, hdrPtrs[slot], false);
            inUse[slot] = true;
            next = (slot + 1) % bufferCount;
            uint writeResult = waveOutWrite(hwo, hdrPtrs[slot], (uint)headerSize);
            if (writeResult != 0) inUse[slot] = false;
        }

        Thread.Sleep(250);
        waveOutReset(hwo);
        for (int i = 0; i < bufferCount; i++)
        {
            waveOutUnprepareHeader(hwo, hdrPtrs[i], (uint)headerSize);
            Marshal.FreeHGlobal(dataPtrs[i]);
            Marshal.FreeHGlobal(hdrPtrs[i]);
        }
        waveOutClose(hwo);
        return 0;
    }
}
'@

try {
    Add-Type -TypeDefinition $source -Language CSharp
} catch {
    Write-Output ("ERROR|COMPILE|" + $_.Exception.Message)
    exit 2
}

try {
    $code = [SerchVirtualMic]::Run($SampleRate)
    exit $code
} catch {
    Write-Output ("ERROR|RUNTIME|" + $_.Exception.Message)
    exit 5
}
