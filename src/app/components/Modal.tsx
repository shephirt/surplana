"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

/** Shared dialog: closes on Escape, backdrop click and the close button. */
export default function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <div className="dialog-backdrop" onClick={onClose}><div className="dialog form-panel" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
    <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" aria-label="Schließen" onClick={onClose}><X size={15} /></button></div>
    {children}
  </div></div>;
}
