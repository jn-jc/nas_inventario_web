import { useEffect, useState } from "react";
import { Camera, Focus, Minus, Plus, X } from "lucide-react";

type Lens = { deviceId: string; label: string; shortLabel: string };
type CameraControls = { track: MediaStreamTrack; minZoom: number; maxZoom: number; step: number; zoom: number; hasFocusControl: boolean };

function isRearCamera(device: MediaDeviceInfo) {
  return !/front|user|facetime|selfie|frontal/i.test(device.label);
}

function lensName(device: MediaDeviceInfo, index: number) {
  const label = device.label || `Cámara trasera ${index + 1}`;
  if (/ultra.?wide|wide.?angle|0[.,]?5x|0[.,]?6x|gran angular/i.test(label)) return "0.5x";
  if (/telephoto|telefoto|periscope|3x|5x|zoom/i.test(label)) return "3x";
  if (/main|principal|wide|back|rear|environment|trasera/i.test(label)) return "1x";
  return `Trasera ${index + 1}`;
}

export function BarcodeScannerModal({ close, onDetected }: { close: () => void; onDetected: (value: string) => void }) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState("starting");
  const [error, setError] = useState("");
  const [camera, setCamera] = useState<CameraControls | null>(null);
  const [lenses, setLenses] = useState<Lens[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");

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
        const rearDevices = devices.filter(isRearCamera);
        const selected = rearDevices.find((device) => device.deviceId === selectedDeviceId) || rearDevices[0] || devices[0];
        if (!selected) throw new Error("No camera available");
        const nextLenses = rearDevices.map((device, index) => ({ deviceId: device.deviceId, label: device.label || `Cámara trasera ${index + 1}`, shortLabel: lensName(device, index) }));
        if (!cancelled) {
          setLenses(nextLenses);
          if (!selectedDeviceId) setSelectedDeviceId(selected.deviceId);
        }
        controls = await reader.decodeFromVideoDevice(selected.deviceId, videoElement, (result: any) => {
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
    return () => { cancelled = true; controls?.stop(); setCamera(null); };
  }, [video, selectedDeviceId, onDetected]);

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

  return <div className="scanner-backdrop" onMouseDown={(event) => event.currentTarget === event.target && close()}><section className="scanner-modal" aria-label="Lector de código de barras"><div className="scanner-head"><div><p className="eyebrow">LECTURA ÓPTICA</p><h2>Enfoca el código</h2></div><button className="icon-button" onClick={close} aria-label="Cerrar lector"><X size={19} /></button></div><div className="scanner-viewport"><video ref={setVideo} autoPlay muted playsInline /><div className="scanner-frame"><i /><i /><i /><i /></div>{status === "starting" && <span className="scanner-status">Activando cámara...</span>}</div>{lenses.length > 1 && <div className="lens-picker" aria-label="Seleccionar lente"><span className="lens-picker-label"><Camera size={14} /> Lente</span><div className="lens-options">{lenses.map((lens) => <button key={lens.deviceId} type="button" className={lens.deviceId === selectedDeviceId ? "lens-option active" : "lens-option"} onClick={() => { if (lens.deviceId !== selectedDeviceId) { setStatus("starting"); setSelectedDeviceId(lens.deviceId); } }} title={lens.label}>{lens.shortLabel}</button>)}</div></div>}{camera && (camera.maxZoom > camera.minZoom || camera.hasFocusControl) && <div className="camera-controls">{camera.maxZoom > camera.minZoom && <div className="zoom-control"><button type="button" className="camera-control-button" onClick={() => setZoom(camera.zoom - camera.step)} aria-label="Alejar"><Minus size={16} /></button><label><span>Zoom {camera.zoom.toFixed(1)}x</span><input type="range" min={camera.minZoom} max={camera.maxZoom} step={camera.step} value={camera.zoom} onChange={(event) => setZoom(Number(event.target.value))} aria-label="Nivel de zoom" /></label><button type="button" className="camera-control-button" onClick={() => setZoom(camera.zoom + camera.step)} aria-label="Acercar"><Plus size={16} /></button></div>}{camera.hasFocusControl && <button type="button" className="focus-button" onClick={refocus}><Focus size={15} /> Enfocar</button>}</div>}{error ? <div className="form-error">{error}</div> : <p className="scanner-hint">Centra las barras dentro del marco. La lectura se detiene al detectar un código.</p>}<div className="scanner-actions"><button type="button" className="button" onClick={close}>Cancelar</button></div></section></div>;
}
