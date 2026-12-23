# SurPlana – Entwickler- und Betriebsdokumentation

Diese Datei richtet sich an Entwickler und Administratoren. Die Anleitung für Anwender steht in der [README](README.md).

## Technik im Überblick

- Next.js (App Router, `output: "standalone"`), React, TypeScript
- PostgreSQL 18, Zugriff über `pg`
- Quellcode in `src/` (`app/` Oberfläche und API, `lib/` Logik, `tests/` Unit-Tests), Demodaten in `fixtures/`, Hilfsskripte in `scripts/`, Planungsdokumente in `docs/`
- Container-Image: `ghcr.io/shephirt/surplana`, gebaut für `linux/amd64`

## Lokale Entwicklung

Voraussetzungen: Node.js 26 LTS und eine PostgreSQL-18-Datenbank.

```bash
npm install
cp .env.example .env   # Zugangsdaten der lokalen Datenbank eintragen (PGHOST/PGPORT bei Bedarf)
npm run dev
```

Die App läuft dann unter `http://localhost:3000`. Beim Start werden die Datenbankmigrationen angewendet und fehlende Standarddaten angelegt.

Alternativ lässt sich der komplette Stack mit lokal gebautem Image starten:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

### Demodaten zum Testen und Debuggen

Für Fehlersuche gibt es eine fertige Testumgebung: zwei Personen (Anna und Ben), mehrere Gemeinschaftskonten, 37 Positionen und 6 Umbuchungen. Sie deckt bewusst Sonderfälle ab: alle Intervalle, fix, variabel und ohne Kostenart, Positionen ohne Kategorie, mit Enddatum, inaktive und bereits beendete Positionen, abweichende Kostenanteile, Cent-Rundung, einen sehr langen Namen, Unterkategorien, den Haus-Tracker (Kauf und Renovierung), automatische und manuelle Umbuchungen und ein archiviertes Konto. Im Beispiel ändert „Anteil übernehmen“ bei Anna die automatische Umbuchung, weil ihr Betrag absichtlich nicht passt.

| Datei / Befehl | Zweck |
|---|---|
| `fixtures/demo.template.json` | Vorlage mit festen IDs (`demo-pos-01` …). Monate sind relativ zum aktuellen Monat: `"-14"` = vor 14 Monaten, `"0"` = jetzt, `"+3"` = in 3 Monaten. Das ist die Quelle der Wahrheit. |
| `fixtures/demo.json` | Daraus erzeugte, importierbare JSON-Sicherung mit echten Monaten. |
| `npm run demo:build` | Erzeugt `fixtures/demo.json` neu, mit dem aktuellen Monat als Basis. |
| `npm run demo:load` | Baut die Demodaten und lädt sie in die Datenbank aus `.env` bzw. `PG*`-Variablen. Gehört der Datenbank eigene Daten, bricht der Befehl ab; mit `npm run demo:load -- --force` werden sie ersetzt. |

Alternativ `fixtures/demo.json` im Tab „Daten“ importieren, das funktioniert auch auf einer laufenden Instanz. Die Feste-IDs-Konvention erlaubt reproduzierbare Fehlerberichte („Position `demo-pos-07`“).

Da `fixtures/demo.json` das Datum der letzten Erzeugung enthält, wird es mit der Zeit „älter“. Die Vorlage nach größeren Änderungen am Datenmodell anpassen und `npm run demo:build` ausführen. Ein Test stellt sicher, dass Vorlage und erzeugte Datei durch die Import-Validierung kommen; die CI lädt die Demodaten zusätzlich in eine frische Datenbank.

### Prüfungen

```bash
npm test                 # Unit-Tests (Node-Testrunner)
npx tsc --noEmit         # Typprüfung
npm run lint             # ESLint
npm run build            # Produktions-Build
```

## Konfiguration

Alle drei Compose-Dienste (`app`, `db`, `backup`) lesen dieselbe `.env` per `env_file`. Benutzer, Passwort und Datenbankname werden nur dort gepflegt. In der Compose-Datei ist ausschließlich `PGHOST=db` fest eingetragen, und der `db`-Dienst prüft, dass `POSTGRES_PASSWORD` gesetzt ist. Der Healthcheck nutzt `$POSTGRES_USER` und `$POSTGRES_DB` aus der Umgebung des Containers.

Wer eine eigene Compose-Datei betreibt (z. B. mit Reverse-Proxy-Netzwerk), übernimmt `env_file: .env` für alle Dienste und lässt keine einzelnen Variablen abweichen.

| Variable | Bedeutung |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Zugang zur Datenbank (für alle Dienste) |
| `BACKUP_KEEP_DAYS` | Aufbewahrung der täglichen Dumps in Tagen (Standard 14) |
| `UPDATE_CHECK` | `false` schaltet die Prüfung auf neue Versionen ab |
| `PGHOST`, `PGPORT` | nur für die lokale Entwicklung relevant |

Das Passwort wird von PostgreSQL nur beim ersten Anlegen des Volumes gesetzt. Eine spätere Änderung der `.env` genügt nicht, sie muss in der Datenbank nachgezogen werden:

```bash
docker compose exec -T db psql -U "$POSTGRES_USER" -c "ALTER USER financeview PASSWORD 'neues-passwort'"
```

### Namen aus der Zeit vor der Umbenennung

Die App hieß früher FinanceView. Datenbankbenutzer und -name (`financeview`) sowie die Volumes `financeview_data_v18` und `financeview_backups` wurden bewusst beibehalten, damit bestehende Installationen ihre Daten behalten. Nur das Image heißt jetzt `ghcr.io/shephirt/surplana`. Alte JSON-Sicherungen im Format `financeview-backup` lassen sich weiter importieren.

## Datenbank und Migrationen

Schemaänderungen stehen versioniert in `src/lib/migrations.ts` und werden beim Start einmalig angewendet (Tabelle `schema_migrations`, abgesichert durch ein Advisory-Lock).

- Neue Migrationen nur **am Ende** der Liste anhängen, nie bestehende ändern oder umsortieren.
- Migrationen laufen in einer Transaktion und müssen idempotent sein (`IF NOT EXISTS`).
- Bestehende Datenbanken ohne `schema_migrations` werden durch die Baseline-Migration übernommen.

`GET /api/health` prüft die Datenbankverbindung (200 oder 503). Das Image hat einen Docker-`HEALTHCHECK`, sodass `docker ps` den Zustand `healthy`/`unhealthy` anzeigt. Schlägt die Datenbankinitialisierung beim Start fehl, bleibt die App erreichbar und versucht es beim nächsten Aufruf erneut.

## Backups und Wiederherstellung

- **Automatisch:** Der Dienst `backup` schreibt täglich einen `pg_dump` (`surplana-<zeitstempel>.dump`) in das Volume `financeview_backups`. Ältere Dumps werden nach `BACKUP_KEEP_DAYS` Tagen gelöscht, auch solche mit dem früheren Präfix `financeview-`.
- **JSON-Sicherung:** Im Tab „Daten“ der App. Der Import ersetzt alle Daten in einer Transaktion und validiert die Datei vorher. Alte Sicherungen mit der Markierung an Kategorie statt Position werden beim Import umgerechnet.
- **Dump wiederherstellen:**

```bash
docker compose cp backup:/backups/surplana-<zeitstempel>.dump ./restore.dump
docker compose exec -T db sh -c 'pg_restore --clean --if-exists --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < restore.dump
```

Eigene Compose-Dateien müssen den Dienst `backup` und das Volume `financeview_backups` ebenfalls enthalten.

### Upgrade von PostgreSQL 17 auf 18

Das ist ein Major-Upgrade, die Daten werden nicht automatisch migriert. PostgreSQL 18 nutzt ein eigenes Volume (`financeview_data_v18`), das alte bleibt als Rückfallkopie. Mit laufender alter Installation sichern:

```bash
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > financeview.dump
docker compose stop app db
```

Nach dem Aktualisieren der Dateien PostgreSQL 18 starten und einspielen:

```bash
docker compose up -d db
docker compose exec -T db sh -c 'pg_restore --exit-on-error --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < financeview.dump
docker compose up -d app
```

`financeview.dump` erst löschen, wenn die Daten geprüft sind. `docker compose down -v` entfernt das Volume und darf dafür nicht verwendet werden.

## Build und Veröffentlichung

Der Workflow `.github/workflows/build-image.yml`:

- läuft bei Push und Pull Request nur, wenn relevante Dateien betroffen sind (`src/`, `fixtures/`, `scripts/`, `public/`, `package*.json`, Konfigurationsdateien, `Dockerfile`, der Workflow selbst); reine Dokumentationsänderungen lösen nichts aus,
- führt zuerst Typprüfung, Lint, Tests und den Demodaten-Import in eine frische Postgres-Datenbank aus (`check`), erst danach den Image-Build (`build`),
- baut bei Pull Requests ohne zu veröffentlichen und veröffentlicht bei Pushes auf `main`/`master` und bei Tags `v*`,
- vergibt `latest` nur bei Release-Tags `vX.Y.Z` (nicht bei Vorabversionen wie `v1.0.0-rc1`); Pushes auf `main` erhalten die Tags `main` und `sha-…` (Entwicklungsstand), Releases zusätzlich `X.Y.Z`, `X.Y` und `vX.Y.Z`. `latest` und die Versions-Tags eines Releases stammen aus demselben Build und haben denselben Digest,
- nutzt `GITHUB_TOKEN` mit der Berechtigung `packages: write`; weitere Secrets sind nicht nötig.

Dependabot (`.github/dependabot.yml`) prüft monatlich npm, Docker und GitHub Actions. Größere TypeScript-Sprünge sind ausgeschlossen, solange `typescript-eslint` sie nicht unterstützt.

Ist das GHCR-Paket privat, muss sich der Host vor dem Pull anmelden (`docker login ghcr.io`). Für öffentlichen Zugriff die Paket-Sichtbarkeit in den GitHub-Einstellungen auf „public“ stellen.

## Aufräumen (Workflow `cleanup.yml`)

- **Branches:** GitHub löscht gemergte PR-Branches automatisch (Repository-Einstellung).
- **Build-Cache:** Der Image-Build nutzt `mode=min`; beim Schließen eines Pull Requests werden dessen Caches gelöscht.
- **Container-Images:** Wöchentlich werden Entwicklungs-Images (`sha-…`, `main`, ohne Tag) gelöscht, die älter als 30 Tage sind und nicht zu den neuesten 10 gehören. Release-Tags (`X.Y.Z`, `X.Y`, `vX.Y.Z`, `latest`) bleiben immer erhalten.
- **Workflow-Läufe:** Läufe älter als 30 Tage werden gelöscht, die neuesten 10 bleiben.
- **Testlauf:** Zeitgesteuert wird nur aufgelistet. Zum echten Löschen die Repository-Variable `CLEANUP_DELETE=true` setzen (`gh variable set CLEANUP_DELETE --body true`) oder den Workflow manuell mit `delete=true` starten.

## Versionierung und Releases

Die Version steht in `package.json` ([Semantic Versioning](https://semver.org/lang/de/)) und wird beim Build in die App eingebettet. Sie erscheint in der Seitenleiste und im Seitenfuß, zusammen mit einem Link zum Repository.

**Changelog:** Änderungen werden fortlaufend in `CHANGELOG.md` unter `## [Unveröffentlicht]` gesammelt (Neu, Verbessert, Behoben, Hinweise zum Update). `npm version` benennt den Abschnitt automatisch in die neue Version mit Datum um und legt einen neuen leeren an; ist der Abschnitt leer, bricht es ab.

**Release erstellen**

```bash
npm version minor        # oder patch / major: erhöht package.json, committet und setzt den Tag vX.Y.Z
git push --follow-tags
```

Der Tag-Push startet den Workflow: Er prüft, dass der Tag zur Version in `package.json` passt, führt alle Prüfungen aus, veröffentlicht das Image (Tags `latest`, `X.Y.Z`, `X.Y` und `vX.Y.Z`) und legt ein GitHub-Release an. Der Text stammt aus `CHANGELOG.md`; fehlt der Eintrag der Version, schlägt der Lauf früh fehl.

**Update-Prüfung:** Der Server fragt höchstens alle 6 Stunden die GitHub-API nach dem neuesten Release (`/api/version`). Ist es neuer als die laufende Version, zeigt die App einen Hinweis mit Link zu den Release Notes. Der Browser kontaktiert GitHub dabei nie. Mit `UPDATE_CHECK=false` in der `.env` ist die Prüfung abgeschaltet. Gibt es noch kein Release oder ist GitHub nicht erreichbar, bleibt der Hinweis einfach aus.

## Sicherheit und Datenschutz

Die App hat bewusst keine Benutzerverwaltung. Sie darf nur im privaten Netz oder hinter einem Reverse-Proxy mit Zugriffsschutz laufen; der Port ist in der Compose-Datei an `127.0.0.1` gebunden. Finanzdaten werden nicht an externe Dienste übertragen, die Oberfläche verwendet Systemschriften. Einzige externe Anfrage ist die optionale Update-Prüfung (siehe oben), die keine Nutzerdaten enthält.

## Noch nicht umgesetzt

Monatliche Abweichungen einzelner Planpositionen.

## Demodaten automatisch aktuell halten

`fixtures/demo.json` enthält ihren Basismonat (`baseMonth`). Der Workflow `demo-refresh.yml` erzeugt sie am Monatsersten neu und committet sie bei Änderungen. Ein Test schlägt fehl, wenn die Datei nicht zur Vorlage passt; dann `npm run demo:build` ausführen.
