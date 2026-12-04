# FinanceView

Self-hosted Finanzplanung für zwei persönliche Budgets und beliebig viele Gemeinschaftskonten. Die App hat bewusst keine Benutzerverwaltung oder Anmeldung.

## Lokal starten

Voraussetzungen: Node.js 22+ und PostgreSQL.

```bash
npm install
cp .env.example .env
```

Danach `npm run dev` aufrufen und `http://localhost:3000` öffnen. Tabellen und Startkategorien werden beim ersten Aufruf automatisch angelegt.

## Mit Docker Compose

```bash
cp .env.example .env
```

Vor dem Start `POSTGRES_PASSWORD` in `.env` durch ein eigenes Kennwort ersetzen, dann `docker compose up -d --build` ausführen. Die App ist unter Port 3000 erreichbar. Für Backups kann das persistente Volume `financeview_data` mit `pg_dump` gesichert werden.

## GitHub und Container-Image

Der Workflow unter `.github/workflows/build-image.yml` baut das Image bei Pull Requests zur Prüfung, veröffentlicht es aber erst bei Pushes auf `main`/`master` und bei Versions-Tags (`v*`). Veröffentlichte Images liegen unter:

```text
ghcr.io/shephirt/financeview
```

Auf dem Standard-Branch erhält das Image den Tag `latest`; Branches, Versions-Tags und Commit-SHAs bekommen eigene Tags. Das Image wird für `linux/amd64` und `linux/arm64` gebaut.

Zum Verwenden des veröffentlichten Images statt eines lokalen Builds:

```bash
docker compose pull app
docker compose up -d --no-build
```

Falls das GHCR-Paket privat ist, muss der Host vorher bei `ghcr.io` angemeldet sein. Für öffentlichen Pull-Zugriff kann die Paket-Sichtbarkeit in den GitHub-Package-Einstellungen auf „public“ gesetzt werden.

Der Workflow nutzt `GITHUB_TOKEN`; zusätzliche Repository-Secrets sind für das Veröffentlichen in GHCR nicht erforderlich. Er benötigt die Paketberechtigung `packages: write`.

Da es keine Anmeldung gibt, sollte die Instanz nur im privaten Netz oder hinter einer Zugriffsbeschränkung des Reverse-Proxys erreichbar sein. Finanzdaten werden nicht an externe Dienste übertragen; die Oberfläche verwendet Systemschriften.

## Aktueller Funktionsumfang

- Gemeinschaftskonten anlegen, umbenennen und archivieren
- Planpositionen für Einnahmen und Ausgaben erfassen
- Monats-, Quartals-, Halbjahres-, Jahres- und Einmalbeträge
- Monatsübersicht für beide Personen und jedes Gemeinschaftskonto
- Umbuchungspläne zwischen Budgets sowie manuelle Ist-Beträge
- Zentrale Kategorien mit optionaler Unterkategorie
- Haushaltsübersicht konsolidiert interne Umbuchungen
- CSV-Export der Planpositionen und Umbuchungen

Monatliche Abweichungen einzelner Planpositionen und die Jahresansicht sind noch nicht umgesetzt.
