# SurPlana

Self-hosted Finanzplanung für zwei persönliche Budgets und beliebig viele Gemeinschaftskonten. Die App hat bewusst keine Benutzerverwaltung oder Anmeldung.

## Lokal starten

Voraussetzungen: Node.js 26 LTS und PostgreSQL 18.

```bash
npm install
cp .env.example .env   # Datenbank-Zugang für die lokale Entwicklung
```

Danach `npm run dev` aufrufen und `http://localhost:3000` öffnen. Beim App-Start wird das Datenbankschema idempotent aktualisiert; fehlende Startkategorien und Budgets werden angelegt.

## Mit Docker Compose

Die Standard-Konfiguration ist für Produktion und lädt `ghcr.io/shephirt/surplana:latest` aus GitHub Container Registry:

```bash
./scripts/init-env.sh
docker compose up -d
```

Das Skript erzeugt `.env` aus `.env.example` mit einem zufälligen, alphanumerischen Datenbankpasswort (keine Sonderzeichen, kein Quoting nötig). Eine vorhandene `.env` wird nicht überschrieben (`--force` erzwingt es; das Passwort in einem bestehenden Datenbank-Volume ändert sich dadurch nicht).

Alle drei Dienste (`app`, `db`, `backup`) lesen dieselbe `.env` per `env_file`. Benutzer, Passwort und Datenbankname werden also nur an einer Stelle gepflegt; nur `PGHOST=db` ist in der Compose-Datei fest verdrahtet. Fehlt das Passwort, bricht Compose mit einer Fehlermeldung ab. Wer eine eigene Compose-Datei nutzt (z. B. mit Reverse-Proxy-Netzwerk), übernimmt `env_file: .env` für alle Dienste und lässt keine einzelnen Variablen abweichen.

**Bestehende Installationen:** Falls deine `.env` nur `POSTGRES_PASSWORD` enthält, ergänze `POSTGRES_USER=financeview` und `POSTGRES_DB=financeview`. Diese Werte standen bisher als Standardwerte in der Compose-Datei und stecken weiterhin in deiner Datenbank. Das Passwort in der `.env` muss zum Passwort in der Datenbank passen; zum Ändern: `docker compose exec -T db psql -U "$POSTGRES_USER" -c "ALTER USER ..."`.

Für lokale Änderungen die Dev-Variante als Compose-Overlay verwenden. Sie baut das App-Image lokal:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Die App ist unter Port 3000 erreichbar. Das Datenbankschema wird beim App-Start aktualisiert. Für Backups kann das persistente PostgreSQL-Volume mit `pg_dump` gesichert werden.

## Backups und Wiederherstellung

- **Automatisch:** Der Compose-Dienst `backup` erstellt täglich einen `pg_dump` im Volume `financeview_backups`. Aufbewahrung in Tagen über `BACKUP_KEEP_DAYS` in `.env` (Standard 14).
- **Manuell (JSON):** Im Tab „Daten“ lässt sich eine JSON-Sicherung herunterladen und wieder importieren. Der Import ersetzt alle Daten in einer Transaktion; bei einem Fehler bleibt der Bestand unverändert.
- **Dump wiederherstellen:**

```bash
docker compose cp backup:/backups/surplana-<zeitstempel>.dump ./restore.dump
docker compose exec -T db sh -c 'pg_restore --clean --if-exists --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < restore.dump
```

Wenn die Installation eine eigene Compose-Datei verwendet (z. B. mit zusätzlichem Reverse-Proxy-Netzwerk), muss der Dienst `backup` dort ebenfalls ergänzt werden.

## Datenbank-Migrationen und Health-Check

Schemaänderungen liegen versioniert in `src/lib/migrations.ts` und werden beim Start einmalig angewendet (Tabelle `schema_migrations`, abgesichert durch ein Advisory-Lock). Neue Migrationen werden nur am Ende der Liste ergänzt. Bestehende Datenbanken werden mit der Baseline-Migration übernommen.

`GET /api/health` prüft die Datenbankverbindung (200 oder 503). Das Image enthält einen Docker-`HEALTHCHECK`, sodass `docker ps` den Zustand `healthy`/`unhealthy` anzeigt.

## Entwicklung

```bash
npm test      # Unit-Tests (Node-Testrunner)
npx tsc --noEmit && npm run lint
```

Die GitHub-Action führt Typprüfung, Lint und Tests aus, bevor das Image gebaut und veröffentlicht wird. Dependabot hält npm, Docker und Actions aktuell.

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
ghcr.io/shephirt/surplana
```

Auf dem Standard-Branch erhält das Image den Tag `latest`; Branches, Versions-Tags und Commit-SHAs bekommen eigene Tags. Das Image wird für `linux/amd64` gebaut.

Hinweis zur Umbenennung: Das Image heißt jetzt `ghcr.io/shephirt/surplana`. Volumes (`financeview_data_v18`, `financeview_backups`) und die Datenbank-Standardwerte behalten bewusst ihre alten Namen, damit bestehende Daten erhalten bleiben. Bei bestehenden Installationen nur den `image:`-Eintrag in der Compose-Datei anpassen.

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
- Positionen, Umbuchungen und Kategorien nachträglich bearbeiten
- Jahresansicht mit Zahlungszeitpunkt oder Monatsdurchschnitt, kumuliertem Verlauf und Fälligkeiten
- Berichte: Verlauf, Ausgaben/Einnahmen nach Kategorie, Aufteilung der Gemeinschaftskosten
- CSV-Export, JSON-Sicherung/-Import und automatische Datenbank-Backups

Monatliche Abweichungen einzelner Planpositionen sind noch nicht umgesetzt.
