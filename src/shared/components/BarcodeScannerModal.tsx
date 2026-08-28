import { useEffect, useState } from "react";
import { Focus, Minus, Plus, X } from "lucide-react";

type CameraControls = { track: MediaStreamTrack; minZoom: number; maxZoom: number; step: number; zoom: number; hasFocusControl: boolean };

export function BarcodeScannerModal({ close, onDetected }: { close: () => void; onDetected: (value: string) => void }) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState("starting");
  const [error, setError] = useState("");
  const [camera, setCamera] = useState<CameraControls | null>(null);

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
          cancelled = true;
          controls?.stop();
          onDetected(result.getText());
        });
        if (cancelled) return;
        const track = (videoElement.srcObject as MediaStream | null)?.getVideoTracks()[0];
        const capabilities = (track?.getCapabilities?.() || {}) as MediaTrackCapabilities & { zoom?: { min: number; max: number; step?: number }; focusMode?: string[] };
        if (track && capabilities.zoom) {
          const minZoom = capabilities.zoom.min;
          const maxZoom = capabilities.zoom.max;
          const step = capabilities.zoom.step || 0.1;
          setCamera({ track, minZoom, maxZoom, step, zoom: minZoom, hasFocusControl: capabilities.focusMode?.includes("continuous") || capabilities.focusMode?.includes("single-shot") || false });
          await track.applyConstraints({ advanced: [{ zoom: minZoom }] } as unknown as MediaTrackConstraints).catch(() => undefined);
        } else if (track && capabilities.focusMode?.includes("continuous")) {
          setCamera({ track, minZoom: 1, maxZoom: 1, step: 0.1, zoom: 1, hasFocusControl: true });
        }
        if (track && capabilities.focusMode?.includes("continuous")) await track.applyConstraints({ advanced: [{ focusMode: "continuous" }] } as unknown as MediaTrackConstraints).catch(() => undefined);
        setStatus("ready");
      } catch {
        if (!cancelled) { setStatus("error"); setError("No se pudo acceder a la cámara. Revisa los permisos del navegador o escribe el código manualmente."); }
      }
    }
    start();
    return () => { cancelled = true; controls?.stop(); };
  }, [video, onDetected]);

  async function setZoom(zoom: number) {
    if (!camera || camera.maxZoom <= camera.minZoom) return;
    const nextZoom = Math.min(camera.maxZoom, Math.max(camera.minZoom, zoom));
    await camera.track.applyConstraints({ advanced: [{ zoom: nextZoom }] } as unknown as MediaTrackConstraints).catch(() => undefined);
    setCamera({ ...camera, zoom: nextZoom });
  }

  async function refocus() {
    if (!camera?.hasFocusControl) return;
    await camera.track.applyConstraints({ advanced: [{ focusMode: "single-shot" }] } as unknown as MediaTrackConstraints).catch(() => undefined);
    await camera.track.applyConstraints({ advanced: [{ focusMode: "continuous" }] } as unknown as MediaTrackConstraints).catch(() => undefined);
  }

  return <div className="scanner-backdrop" onMouseDown={(event) => event.currentTarget === event.target && close()}><section className="scanner-modal" aria-label="Lector de código de barras"><div className="scanner-head"><div><p className="eyebrow">LECTURA ÓPTICA</p><h2>Enfoca el código</h2></div><button className="icon-button" onClick={close} aria-label="Cerrar lector"><X size={19} /></button></div><div className="scanner-viewport"><video ref={setVideo} autoPlay muted playsInline /><div className="scanner-frame"><i /><i /><i /><i /></div>{status === "starting" && <span className="scanner-status">Activando cámara...</span>}</div>{camera && (camera.maxZoom > camera.minZoom || camera.hasFocusControl) && <div className="camera-controls">{camera.maxZoom > camera.minZoom && <div className="zoom-control"><button type="button" className="camera-control-button" onClick={() => setZoom(camera.zoom - camera.step)} aria-label="Alejar"><Minus size={16} /></button><label><span>Zoom {camera.zoom.toFixed(1)}x</span><input type="range" min={camera.minZoom} max={camera.maxZoom} step={camera.step} value={camera.zoom} onChange={(event) => setZoom(Number(event.target.value))} aria-label="Nivel de zoom" /></label><button type="button" className="camera-control-button" onClick={() => setZoom(camera.zoom + camera.step)} aria-label="Acercar"><Plus size={16} /></button></div>}{camera.hasFocusControl && <button type="button" className="focus-button" onClick={refocus}><Focus size={15} /> Enfocar</button>}</div>}{error ? <div className="form-error">{error}</div> : <p className="scanner-hint">Centra las barras dentro del marco. La lectura se detiene al detectar un código.</p>}<div className="scanner-actions"><button type="button" className="button" onClick={close}>Cancelar</button></div></section></div>;
}
