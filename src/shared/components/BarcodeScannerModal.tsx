import { useEffect, useState } from "react";
import { X } from "lucide-react";

export function BarcodeScannerModal({ close, onDetected }: { close: () => void; onDetected: (value: string) => void }) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState("starting");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!video) return;
    const videoElement = video;
    let controls: { stop: () => void } | undefined;
    let cancelled = false;
    async function start() {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        const rear = devices.find((device) => /back|rear|environment|trasera/i.test(device.label));
        controls = await reader.decodeFromVideoDevice(rear?.deviceId, videoElement, (result: any) => {
          if (cancelled || !result) return;
          cancelled = true; controls?.stop(); onDetected(result.getText());
        });
        if (!cancelled) setStatus("ready");
      } catch { if (!cancelled) { setStatus("error"); setError("No se pudo acceder a la cámara. Revisa los permisos del navegador o escribe el código manualmente."); } }
    }
    start();
    return () => { cancelled = true; controls?.stop(); };
  }, [video, onDetected]);
  return <div className="scanner-backdrop" onMouseDown={(event) => event.currentTarget === event.target && close()}><section className="scanner-modal" aria-label="Lector de código de barras"><div className="scanner-head"><div><p className="eyebrow">LECTURA ÓPTICA</p><h2>Enfoca el código</h2></div><button className="icon-button" onClick={close} aria-label="Cerrar lector"><X size={19} /></button></div><div className="scanner-viewport"><video ref={setVideo} autoPlay muted playsInline /><div className="scanner-frame"><i /><i /><i /><i /></div>{status === "starting" && <span className="scanner-status">Activando cámara...</span>}</div>{error ? <div className="form-error">{error}</div> : <p className="scanner-hint">Centra las barras dentro del marco. La lectura se detiene al detectar un código.</p>}<div className="scanner-actions"><button type="button" className="button" onClick={close}>Cancelar</button></div></section></div>;
}
