# SurPlana auf dem Mac installieren

Mit dieser Anleitung installierst du SurPlana lokal auf deinem Mac. Die Anwendung läuft vollständig in Docker. Du musst weder Node.js noch PostgreSQL separat installieren.

## 1. Docker Desktop installieren

1. Öffne https://www.docker.com/products/docker-desktop/
2. Lade Docker Desktop für deinen Mac herunter:
   - Apple Silicon (M1, M2, M3, M4 usw.)
   - Intel Mac (falls vorhanden)
3. Installiere Docker Desktop wie eine normale Mac-Anwendung.
4. Starte Docker Desktop.
5. Warte, bis Docker vollständig gestartet ist.

Öffne anschließend das Terminal und prüfe die Installation:

```bash
docker --version
docker compose version
```

Wenn beide Befehle eine Versionsnummer anzeigen, ist alles bereit.

## 2. SurPlana herunterladen

Öffne das Terminal und führe folgende Befehle aus:

```bash
mkdir -p ~/Docker
cd ~/Docker
git clone https://github.com/shephirt/surplana.git
cd surplana
```

Damit liegt SurPlana unter `~/Docker/surplana`.

## 3. Konfiguration manuell erstellen

Kopiere zunächst die Beispielkonfiguration:

```bash
cp .env.example .env
```

Erzeuge ein sicheres Datenbankpasswort:

```bash
openssl rand -hex 32
```

Kopiere das ausgegebene Passwort.

Öffne anschließend die Konfigurationsdatei:

```bash
nano .env
```

Die Datei sollte ungefähr so aussehen:

```dotenv
POSTGRES_USER=financeview
POSTGRES_PASSWORD=HIER_DEIN_GENERIERTES_PASSWORT
POSTGRES_DB=financeview

BACKUP_KEEP_DAYS=14
```

Ersetze `HIER_DEIN_GENERIERTES_PASSWORT` durch das gerade erzeugte Passwort.

Die übrigen Werte kannst du unverändert lassen.

Speichere die Datei in Nano:
- `CTRL + O` und Enter zum Speichern
- `CTRL + X` zum Beenden

**Wichtig:** Das Passwort gut aufbewahren. Es wird für den Zugriff der Anwendung auf die Datenbank verwendet.

## 4. SurPlana starten

Stelle sicher, dass du dich im Verzeichnis `~/Docker/surplana` befindest.

Starte anschließend die Anwendung:

```bash
docker compose up -d
```

Docker lädt nun automatisch:
- SurPlana
- PostgreSQL 18
- Die benötigten Container für automatische Backups

Beim ersten Start kann es einen Moment dauern.

Prüfe den Status:

```bash
docker compose ps
```

Die Container sollten laufen. Die Datenbank muss den Status `healthy` erreichen.

## 5. Anwendung öffnen

Öffne deinen Browser und rufe folgende Adresse auf:

http://localhost:3000

Fertig! SurPlana ist jetzt einsatzbereit.

Es ist keine Registrierung und kein Login erforderlich.

## 6. Anwendung verwalten

Die folgenden Befehle kannst du jederzeit im Verzeichnis `~/Docker/surplana` ausführen.

**Anwendung starten:**

```bash
docker compose up -d
```

**Anwendung stoppen:**

```bash
docker compose stop
```

**Anwendung neu starten:**

```bash
docker compose restart
```

**Protokolle anzeigen:**

```bash
docker compose logs -f
```

**SurPlana aktualisieren:**

```bash
docker compose pull
docker compose up -d
```

## 7. Datensicherung

SurPlana erstellt automatisch täglich ein Datenbank-Backup.

Die Backups werden in einem separaten Docker-Volume gespeichert. Standardmäßig werden sie 14 Tage aufbewahrt.

Zusätzlich kannst du in SurPlana unter dem Menüpunkt „Daten“ eine JSON-Sicherung herunterladen und später wieder importieren.

**Wichtig:** Die Datenbank liegt in einem persistenten Docker-Volume. Auch wenn du die Container stoppst oder neu erstellst, bleiben die Daten erhalten.

Führe deshalb niemals `docker compose down -v` aus, wenn du deine Daten behalten möchtest.

## Hinweise zur Sicherheit

SurPlana besitzt bewusst keine Benutzerverwaltung und keine Anmeldung.

Die Anwendung ist standardmäßig ausschließlich über `localhost` erreichbar. Das bedeutet, dass nur dein eigener Mac darauf zugreifen kann.

Bitte ändere die Portfreigabe nicht einfach auf `0.0.0.0`, da ansonsten möglicherweise andere Geräte auf deine Finanzdaten zugreifen können.

---

**Viel Spaß mit SurPlana!**