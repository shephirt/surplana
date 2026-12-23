"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";

type Ratio = { person1: number; person2: number; person1Percent: number | null };

export default function SplitSettings({ current, ratio, p1Name, p2Name, monthTitle, busy, onSave, onApply, embedded = false }: { embedded?: boolean; current: number; ratio: Ratio; p1Name: string; p2Name: string; monthTitle: string; busy: boolean; onSave: (share: number) => void; onApply: () => void }) {
  const [value, setValue] = useState(String(current));
  const share = Number(value);
  const valid = value !== "" && Number.isInteger(share) && share >= 0 && share <= 100;
  const recommended = ratio.person1Percent;
  const wrap = (children: React.ReactNode) => embedded ? <>{children}</> : <section className="panel form-panel"><div className="panel-heading"><div><h2>Standard-Kostenaufteilung</h2><p>Vorbelegung für neue gemeinschaftliche Ausgaben</p></div></div>{children}</section>;
  return wrap(
    <form onSubmit={(event) => { event.preventDefault(); if (valid) onSave(share); }}>
      <div className="form-two"><label>Anteil {p1Name} (%)<input type="number" min="0" max="100" step="1" value={value} onChange={(event) => setValue(event.target.value)} required /></label><label>Anteil {p2Name} (%)<input value={valid ? 100 - share : ""} readOnly tabIndex={-1} /></label></div>
      {recommended !== null ? <div className="recommendation"><Lightbulb size={14} /><div><strong>Empfehlung nach Einkommen: {recommended}:{100 - recommended}</strong><small>{p1Name} {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(ratio.person1 / 100)} · {p2Name} {new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(ratio.person2 / 100)} · {monthTitle}</small></div>{recommended !== share && <button type="button" className="small-button" onClick={() => setValue(String(recommended))}>Übernehmen</button>}</div> : <small className="hint">Sobald für beide Personen Einnahmen geplant sind, erscheint hier eine Empfehlung nach Einkommensverhältnis.</small>}
      <button className="primary-button" disabled={busy || !valid || share === current}>Standard speichern</button>
      <button type="button" className="small-button" disabled={busy || share !== current} title={share !== current ? "Standard zuerst speichern" : undefined} onClick={() => { if (window.confirm(`Den Standard ${current}:${100 - current} auf alle gemeinschaftlichen Ausgaben anwenden? Individuelle Anteile werden überschrieben.`)) onApply(); }}>Auf alle bestehenden Positionen anwenden</button>
    </form>);
}
