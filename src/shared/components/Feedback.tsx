import type { ReactNode } from "react";
export function Loading() { return <div className="loading">Cargando...</div>; }
export function Empty({ title, text }: { title: string; text: string }) { return <div className="empty"><b>{title}</b><span>{text}</span></div>; }
export function PageTitle({ title, eyebrow, action }: { title: string; eyebrow: string; action: ReactNode }) { return <div className="page-head"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>{action}</div>; }
