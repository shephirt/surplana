"use client";

import { useRef, useState } from "react";
import { Database, Download, FileJson, TriangleAlert, Trash2, Upload } from "lucide-react";

export default function DataPage({ onImported, onError, onNotice }: { onImported: () => Promise<void>; onError: (message: string) => void; onNotice: (message: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const [confirmText, setConfirmText] = useState("");
  const reset = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/backup", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: confirmText }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setConfirmText("");
      await onImported();
      onNotice("Alle Daten wurden zurückgesetzt.");
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : "Zurücksetzen fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file: File) => {
    if (!window.confirm(`Alle bestehenden Daten werden durch „${file.name}“ ersetzt. Fortfahren?\n\nTipp: Erstelle vorher eine Sicherung.`)) return;
    setBusy(true);
    try {
      let json: unknown;
      try { json = JSON.parse(await file.text()); } catch { throw new Error("Die Datei ist kein gültiges JSON."); }
      const response = await fetch("/api/backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(json) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      await onImported();
      onNotice("Sicherung wurde importiert.");
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : "Import fehlgeschlagen.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return <div className="columns">
    <section className="panel form-panel"><div className="panel-heading"><div><h2>Sicherung exportieren</h2><p>Alle Konten, Kategorien, Positionen und Umbuchungen als JSON</p></div><FileJson size={20} /></div>
      <div className="panel-body">
        <a className="primary-button link-button" href="/api/backup"><Download size={14} /> JSON-Sicherung herunterladen</a>
        <a className="small-button link-button" href="/api/export"><Download size={12} /> CSV für Tabellenkalkulation</a>
      </div>
    </section>
    <section className="panel form-panel"><div className="panel-heading"><div><h2>Sicherung importieren</h2><p>Ersetzt alle vorhandenen Daten vollständig</p></div><Upload size={20} /></div>
      <div className="panel-body">
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file); }} />
        <button className="primary-button" disabled={busy} onClick={() => input.current?.click()}><Upload size={14} /> JSON-Datei auswählen</button>
        <small className="hint">Der Import läuft in einer Transaktion. Bei einem Fehler bleiben die bestehenden Daten unverändert.</small>
      </div>
    </section>
    <section className="panel form-panel"><div className="panel-heading"><div><h2>Automatische Datenbank-Backups</h2><p>Täglicher <code>pg_dump</code> durch den Compose-Dienst <code>backup</code></p></div><Database size={20} /></div>
      <div className="panel-body"><small className="hint">Die Dumps liegen im Volume <code>financeview_backups</code> (Standard: 14 Tage Aufbewahrung, einstellbar über <code>BACKUP_KEEP_DAYS</code>). Wiederherstellung siehe README.</small></div>
    </section>
    <section className="panel form-panel danger-panel"><div className="panel-heading"><div><h2>Alles löschen und zurücksetzen</h2><p>Entfernt alle Konten, Kategorien, Positionen, Umbuchungen und Einstellungen</p></div><TriangleAlert size={20} /></div>
      <div className="panel-body">
        <small className="hint">Danach ist die App wieder im Ausgangszustand (zwei Personen, Standardkategorien). Das lässt sich nicht rückgängig machen. Lade vorher eine JSON-Sicherung herunter.</small>
        <label className="confirm-label"><span>Zur Bestätigung <code>ZURÜCKSETZEN</code> eingeben</span><input value={confirmText} onChange={(event) => setConfirmText(event.target.value)} placeholder="ZURÜCKSETZEN" autoComplete="off" /></label>
        <button className="danger-button" disabled={busy || confirmText !== "ZURÜCKSETZEN"} onClick={() => void reset()}><Trash2 size={14} /> Alles löschen und zurücksetzen</button>
      </div>
    </section>
  </div>;
}
