# SurPlana

SurPlana ist eine selbst gehostete Haushaltsplanung für zwei Personen. Ihr plant Einnahmen und Ausgaben eurer persönlichen Budgets und beliebig vieler Gemeinschaftskonten, seht auf einen Blick, was am Monatsende übrig bleibt, und wisst, wie viel jede Person zu den gemeinsamen Kosten beiträgt.

Eure Daten bleiben auf eurem eigenen Server. Es gibt keine Cloud, keine Registrierung und keine Übertragung an externe Dienste.

## Was SurPlana kann

- **Zwei persönliche Budgets und beliebig viele Gemeinschaftskonten** (z. B. Haushalt, Urlaub). Die Namen der Personen lassen sich frei vergeben.
- **Planpositionen** für Einnahmen und Ausgaben, monatlich, vierteljährlich, halbjährlich, jährlich oder einmalig, mit Kategorien, Unterkategorien und Symbolen. Ausgaben lassen sich als fix oder variabel kennzeichnen.
- **Gerechte Kostenverteilung:** Für gemeinsame Ausgaben legt ihr ein Verhältnis fest, z. B. 60:40. SurPlana empfiehlt eines nach euren Einkommen. Mit einem Klick werden die Anteile als monatliche Umbuchungen auf die Gemeinschaftskonten übernommen.
- **Umbuchungen** zwischen allen Budgets, ebenfalls mit Intervall.
- **Jahresansicht** mit Fälligkeiten, Verlauf und der Rücklage, die ihr monatlich für Quartals-, Halbjahres- und Jahreszahlungen zurücklegen müsst.
- **Berichte:** Verlauf der letzten 12 Monate, Ausgaben und Einnahmen nach Kategorie, fixe gegen variable Kosten, Aufteilung der Gemeinschaftskosten.
- **Haus-Tracker:** Wer hat wie viel für Hauskauf und Renovierung bezahlt, getrennt in zwei Listen.
- **Export und Sicherung:** CSV für Tabellenkalkulationen, JSON-Sicherung zum Wiederherstellen, tägliche automatische Datenbank-Backups.

## Installation

Ihr braucht einen Server (oder einen Rechner) mit [Docker](https://docs.docker.com/get-docker/) und Docker Compose.

**1. Ordner anlegen und die zwei Dateien herunterladen**

```bash
mkdir surplana && cd surplana
curl -fsSLO https://raw.githubusercontent.com/shephirt/surplana/main/docker-compose.yml
curl -fsSL https://raw.githubusercontent.com/shephirt/surplana/main/.env.example -o .env
```

Mehr braucht ihr nicht: Die App selbst wird beim Start als fertiges Image geladen. Ohne `curl` könnt ihr die beiden Dateien auch [im Repository](https://github.com/shephirt/surplana) öffnen und von Hand speichern. Die zweite Datei muss dabei `.env` heißen.

**2. Passwort festlegen**

Öffnet die Datei `.env` (sie ist als versteckte Datei evtl. nicht sichtbar; z. B. `nano .env`) und ersetzt `change-this-password` durch ein eigenes Passwort für die Datenbank. Am einfachsten verwendet ihr nur Buchstaben und Ziffern, zum Beispiel das Ergebnis von:

```bash
openssl rand -hex 16
```

Enthält euer Passwort Sonderzeichen wie `$`, setzt es in der `.env` in einfache Anführungszeichen, z. B. `POSTGRES_PASSWORD='abc$def'`.

**3. Starten**

```bash
docker compose up -d
```

Danach ist SurPlana unter **http://localhost:3000** erreichbar. Beim ersten Start legt die App die Datenbank selbst an, mit zwei Personen und ein paar Standardkategorien.

> **Wichtig:** SurPlana hat bewusst keine Anmeldung. Betreibt es nur in eurem privaten Netz oder hinter einem Reverse-Proxy mit Zugriffsschutz, nicht offen im Internet. Der Port ist standardmäßig nur auf dem Rechner selbst erreichbar (`127.0.0.1`).

## Erste Schritte

1. **Namen vergeben:** Öffnet eine Person in der Seitenleiste und klickt auf das Stift-Symbol neben dem Namen.
2. **Kategorien prüfen:** Unter „Kategorien“ könnt ihr die Standardkategorien anpassen, Unterkategorien und Symbole vergeben.
3. **Positionen anlegen:** Auf der Seite einer Person oder eines Gemeinschaftskontos legt ihr Einnahmen und Ausgaben an. Die Art (Einnahme oder Ausgabe) ergibt sich aus der Kategorie.
4. **Gemeinschaftskonto anlegen:** Unter „Gemeinschaftskonten“ legt ihr z. B. ein Haushaltskonto an und plant dort gemeinsame Ausgaben.
5. **Kostenverteilung festlegen:** Dort stellt ihr auch das Standardverhältnis ein. Die Empfehlung nach Einkommen übernehmt ihr mit einem Klick.
6. **Anteil übernehmen:** Auf der Seite einer Person zeigt ein Kasten ihren Anteil an den Gemeinschaftskosten. „Anteil übernehmen“ legt die dazu passenden Umbuchungen an. Ändern sich Beträge später, drückt ihr den Knopf erneut.

## Ausprobieren mit Demodaten

Ihr wollt SurPlana erst mit Beispieldaten ansehen? Ladet die [Demodaten](https://raw.githubusercontent.com/shephirt/surplana/main/fixtures/demo.json) herunter (Rechtsklick, „Link speichern unter“) und importiert sie im Tab „Daten“. Sie enthalten zwei Personen (Anna und Ben), mehrere Gemeinschaftskonten und Positionen in allen Intervallen. Achtung: Der Import ersetzt eure vorhandenen Daten. Mit „Alles löschen und zurücksetzen“ im selben Tab räumt ihr danach wieder auf.

## Eure Daten sichern

- **Automatisch:** Ein eigener Dienst erstellt täglich ein Datenbank-Backup und behält die letzten 14 Tage (einstellbar mit `BACKUP_KEEP_DAYS` in der `.env`).
- **Manuell:** Im Tab „Daten“ ladet ihr eine JSON-Sicherung herunter und könnt sie später wieder einspielen. Der Import ersetzt alle Daten und läuft in einem Schritt: Bei einem Fehler bleibt alles unverändert.
- **Alles zurücksetzen:** Ebenfalls im Tab „Daten“. Das löscht alle Eingaben unwiderruflich und erfordert eine Bestätigung. Ladet vorher eine Sicherung herunter.

Wie ihr ein automatisches Backup wiederherstellt, steht in der [Entwickler- und Betriebsdokumentation](DEVELOPMENT.md).

## Aktualisieren

Das Image `latest` entspricht immer dem neuesten Release. Zwischenstände der Entwicklung gibt es unter dem Tag `main`.

Die aktuelle Version steht unten auf jeder Seite, mit Link zum Projekt auf GitHub. Gibt es eine neuere Version, weist die App darauf hin. Dafür fragt der Server gelegentlich bei GitHub nach der neuesten Version (ohne eure Daten zu übertragen). Wer das nicht möchte, trägt `UPDATE_CHECK=false` in die `.env` ein.

```bash
docker compose pull
docker compose up -d
```

Datenbankänderungen werden beim Start automatisch eingespielt. Eure Daten bleiben erhalten. Sichert vorher sicherheitshalber eine JSON-Datei im Tab „Daten“.

## Hilfe bei Problemen

- **Die Seite lädt nicht:** Prüft mit `docker compose ps`, ob alle drei Dienste laufen. Der Dienst `app` sollte als „healthy“ angezeigt werden.
- **Die App meldet „Datenbank nicht erreichbar“:** Meist passt das Passwort in der `.env` nicht zu dem der Datenbank. Es wird nur beim allerersten Start gespeichert, eine spätere Änderung genügt nicht. Wie ihr das korrigiert, steht in der [Betriebsdokumentation](DEVELOPMENT.md).
- **Der Start bricht mit einer Meldung zum Passwort ab:** Die Datei `.env` fehlt oder `POSTGRES_PASSWORD` ist leer.
- **Das Herunterladen der App schlägt mit „unauthorized“ fehl:** Meldet euch einmal mit `docker login ghcr.io` an.

## Für Entwickler und Administratoren

Lokale Entwicklung, Konfiguration im Detail, Backups wiederherstellen, Datenbankmigrationen und die Build-Pipeline stehen in [DEVELOPMENT.md](DEVELOPMENT.md).
