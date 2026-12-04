# FinanceView

Self-hosted Finanzplanung für zwei persönliche Budgets und beliebig viele Gemeinschaftskonten. Die App hat bewusst keine Benutzerverwaltung oder Anmeldung.

## Lokal starten

Voraussetzungen: Node.js 26 LTS und PostgreSQL 18.

```bash
npm install
cp .env.example .env
```

Danach `npm run dev` aufrufen und `http://localhost:3000` öffnen. Beim App-Start wird das Datenbankschema idempotent aktualisiert; fehlende Startkategorien und Budgets werden angelegt.

## Mit Docker Compose

Die Standard-Konfiguration ist für Produktion und lädt `ghcr.io/shephirt/financeview:latest` aus GitHub Container Registry:

```bash
cp .env.example .env
```

Vor dem Start `POSTGRES_PASSWORD` in `.env` durch ein eigenes Kennwort ersetzen, dann ausführen:

```bash
docker compose up -d
```

Das Passwort wird als separates PostgreSQL-Umgebungsfeld übergeben, nicht in eine Verbindungs-URL eingesetzt. Wenn es `$` enthält, den Wert in `.env` in einfache Anführungszeichen setzen, z. B. `POSTGRES_PASSWORD='abc$def'`, damit Compose ihn nicht als Variablenersetzung behandelt.

Für lokale Änderungen die Dev-Variante als Compose-Overlay verwenden. Sie baut das App-Image lokal:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Die App ist unter Port 3000 erreichbar. Das Datenbankschema wird beim App-Start aktualisiert. Für Backups kann das persistente PostgreSQL-Volume mit `pg_dump` gesichert werden.

**Upgrade bestehender Installationen:** PostgreSQL 18 ist ein Major-Upgrade zu PostgreSQL 17. Die Daten werden nicht automatisch migriert. Vor dem Aktualisieren der Container ein Backup der alten Datenbank erstellen und nach dem Start von PostgreSQL 18 wiederherstellen. PostgreSQL 18 verwendet ein separates Volume (`financeview_data_v18`); das bisherige Volume bleibt als Rückfallkopie erhalten. Das Backup kann so erstellt werden, solange die alte Installation noch läuft:

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > financeview.dump
docker compose stop app db
```

Nach dem Aktualisieren der Dateien PostgreSQL 18 starten und das Backup wiederherstellen:

```bash
docker compose up -d db
docker compose exec -T db sh -c 'pg_restore --exit-on-error --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < financeview.dump
docker compose up -d app
```

`financeview.dump` erst löschen, nachdem die Daten in der Anwendung geprüft wurden. `docker compose down -v` entfernt das persistente Volume und sollte für dieses Upgrade nicht verwendet werden.

## GitHub und Container-Image

Der Workflow unter `.github/workflows/build-image.yml` baut das Image bei Pull Requests zur Prüfung, veröffentlicht es aber erst bei Pushes auf `main`/`master` und bei Versions-Tags (`v*`). Veröffentlichte Images liegen unter:

```text
ghcr.io/shephirt/financeview
```

Auf dem Standard-Branch erhält das Image den Tag `latest`; Branches, Versions-Tags und Commit-SHAs bekommen eigene Tags. Das Image wird für `linux/amd64` und `linux/arm64` gebaut.

Das Produktions-Compose zieht das veröffentlichte Image bei jedem Start. Bei einem privaten GHCR-Paket muss der Host vorher angemeldet sein:

```bash
docker login ghcr.io
docker compose up -d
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
