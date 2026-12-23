# SurPlana – Projektregeln für KI-Agenten

Self-hosted Haushaltsplanung (Next.js, PostgreSQL). Sprache der Oberfläche und der Doku: Deutsch. Details: `README.md` (Anwender), `DEVELOPMENT.md` (Entwickler).

## Demodaten sind die Testumgebung (wichtig)

`fixtures/demo.template.json` ist die Quelle der Wahrheit für Test und Fehlersuche: zwei Personen (Anna, Ben), mehrere Gemeinschaftskonten, 37 Positionen, 6 Umbuchungen, viele Sonderfälle. Monate sind relativ (`"-14"`, `"0"`, `"+3"`), IDs fest (`demo-pos-01` …).

- **Vor dem Testen von UI oder Berechnungen** die Demodaten in eine Wegwerf-Datenbank laden, statt Testdaten von Hand anzulegen: `npm run demo:load` (mit `PG*`-Variablen auf die Test-DB; `-- --force` ersetzt vorhandene Daten). `npm run demo:build` erzeugt `fixtures/demo.json`.
- **Nie** gegen die echte Datenbank laden. Für Tests ein eigenes Postgres starten, z. B. `docker run -d --name fvpg -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=fv -p 127.0.0.1:55432:5432 postgres:18-alpine`, danach wieder entfernen.
- **Bei Änderungen am Datenmodell** (neue Felder, Importformat, Migrationen) die Vorlage mitpflegen, `npm run demo:build` ausführen und `fixtures/demo.json` committen. Neue Funktionen, die einen Sonderfall brauchen, bekommen einen passenden Eintrag in der Vorlage und im Test `src/tests/demo.test.ts`.
- Demo-Eigenheit: Annas automatische Umbuchung ist absichtlich falsch, „Anteil übernehmen“ zeigt dort „ändert sich“.

## Pflichtprüfungen vor jedem Commit

`npx tsc --noEmit`, `npm run lint`, `npm test`, bei größeren Änderungen `npm run build`. Oberfläche im Browser prüfen (Playwright gegen `next dev`, Demodaten geladen), auch mobil bei 390 px und tablet bei 1024–1280 px. Nach dem Push den CI-Lauf mit `gh run list` prüfen.

## Versionierung und Demodaten-Aktualität

- **Changelog:** Jede für Anwender sichtbare Änderung (neu, verbessert, behoben, Hinweise zum Update) bekommt in demselben Commit einen deutschen Eintrag unter `## [Unveröffentlicht]` in `CHANGELOG.md`, in Anwendersprache statt Commit-Jargon. `npm version` verschiebt ihn unter die neue Version, der Workflow übernimmt ihn als Release-Text. Rein interne Änderungen (Tests, CI, Refactoring) gehören nicht hinein.

- Version steht in `package.json` (SemVer), Release per `npm version <patch|minor|major>` und `git push --follow-tags`. Nicht selbst Tags setzen oder Releases erstellen, ohne dass der Nutzer es verlangt.
- `fixtures/demo.json` muss aktuell sein: Nach jeder Änderung an Vorlage, Migrationen, `backup.ts` oder Datenmodell `npm run demo:build` ausführen und committen. Vor jedem Commit prüfen, ob `baseMonth` dem aktuellen Monat entspricht; wenn nicht, neu bauen. Der Workflow `demo-refresh.yml` zieht die Datei zusätzlich monatlich nach, der Test in `demo.test.ts` schlägt bei Abweichung fehl.

## Datenbank und Daten

- Migrationen nur am Ende von `src/lib/migrations.ts` anhängen, nie ändern oder umsortieren; sie müssen idempotent sein.
- Eine neue Spalte bedeutet immer auch: `src/lib/data.ts` (Abfrage), `src/lib/backup.ts` (Validierung und Import, alte Sicherungen weiter lesbar), `src/lib/finance.ts` (Typen) und die Demodaten.
- Datenbankbenutzer, -name und Volumes heißen weiter `financeview` (Altlast der Umbenennung). Nicht umbenennen, sonst verlieren bestehende Installationen ihre Daten.

## Konventionen

- Geldbeträge in Cent als Ganzzahl (`amountCents`), Monate als `YYYY-MM`, Zeitzone Europe/Berlin.
- Berechnungen gehören nach `src/lib/finance.ts` und bekommen Unit-Tests in `src/tests/`.
- Konfiguration nur über die eine `.env` (`env_file` für alle Compose-Dienste). `.env` nie committen.
- Backlog und Anforderungen kommen aus `backlog.md` und aus den GitHub-Issues (`gh issue list`). Erledigtes dort abhaken bzw. per `Fixes #n` im Commit schließen.
- Bei Unklarheit, welcher Punkt gemeint ist, nachfragen statt raten.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
