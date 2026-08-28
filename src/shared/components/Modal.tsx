import type { ReactNode } from "react";
import { X } from "lucide-react";
export function Modal({ title, close, children, className = "" }: { title: string; close: () => void; children: ReactNode; className?: string }) { return <div className="modal-backdrop" onMouseDown={(event) => event.currentTarget === event.target && close()}><section className={`modal ${className}`.trim()}><div className="modal-head"><h2>{title}</h2><button className="icon-button" onClick={close}><X size={19} /></button></div>{children}</section></div>; }
export function ModalActions({ close }: { close: () => void }) { return <div className="modal-actions"><button type="button" className="button" onClick={close}>Cancelar</button><button className="button primary" type="submit">Guardar</button></div>; }
