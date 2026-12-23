# Änderungsprotokoll

Alle nennenswerten Änderungen an SurPlana. Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionen folgen [Semantic Versioning](https://semver.org/lang/de/).

## [Unveröffentlicht]

## [0.4.0] – 2026-12-23

### Verbessert
- **Jahressicht in den Budgets:** Auf den Seiten der Personen und der Gemeinschaftskonten wählst du statt eines Monats das Jahr (Pfeile oben rechts, auch für das nächste Jahr). Die große Zahl ist der Wert des aktuellen Monats, daneben steht die tatsächliche Jahressumme. Ein Streifen mit zwölf Feldern zeigt pro Position, in welchen Monaten sie gilt, zum Beispiel bei einem Mietwechsel. Positionen ohne Zahlung im gewählten Jahr stehen in einem einklappbaren Bereich „Nicht in … aktiv“ und bleiben auffindbar.
- **Aufgeräumtere Oberfläche:** Die Formulare zum Anlegen von Positionen, Umbuchungen und Konten stehen nicht mehr dauerhaft daneben, sondern öffnen sich über die Schaltflächen „Position“, „Umbuchung“ und „Konto“. Dialoge schließen sich auch mit der Escape-Taste. Die Standard-Kostenaufteilung öffnet über „Kostenaufteilung“.
- **Monatliche Rücklage einklappbar:** Sie hat eine eigene Karte im Kopf der Seite mit Monatsbetrag, Sollstand und der als Nächstes fälligen Zahlung (auch mehrere im selben Monat). Die Einzelpositionen stehen unauffällig am Ende der Seite und lassen sich aufklappen.

## [0.3.0] – 2026-12-14

### Neu
- **Variable Schätzungen werden verteilt:** Variable Ausgaben mit Intervall über einem Monat (z. B. ein Urlaubsbudget von 3.000 € im Jahr) erscheinen in der Jahresansicht nicht mehr als Einzelbetrag in einem Monat, sondern gleichmäßig über die Monate verteilt. Feste Zahlungen bleiben im Fälligkeitsmonat.
- **Dafür ansparen:** Bei solchen variablen Positionen gibt es ein Häkchen. Nur wenn es gesetzt ist, erscheint die Position in der monatlichen Rücklage.

### Hinweise zum Update
- Variable Positionen mit Intervall über einem Monat tauchen nicht mehr automatisch in der Rücklage auf. Wer darauf hinspart (z. B. Urlaub), setzt am Eintrag das Häkchen „Dafür ansparen“.

## [0.2.1] – 2026-12-14

### Verbessert
- Die Schrift ist insgesamt größer und besser lesbar, auch in der Fußzeile und bei Beschriftungen.
- Der Docker-Tag `latest` zeigt nur noch auf das neueste Release. Zwischenstände der Entwicklung gibt es unter dem Tag `main`.

### Behoben
- Auf dem Handy lief die Kategorie-Zuordnung im Tab „Haus“ aus dem Bildschirm.
- Sehr lange Positionsnamen schoben in der Übersicht die anderen Tabellenspalten aus dem Bild.

## [0.2.0] – 2026-12-14

### Neu
- **Version und Update-Hinweis:** Die App zeigt ihre Version und einen Link zum Projekt auf GitHub. Gibt es eine neuere Version, erscheint ein Hinweis (abschaltbar mit `UPDATE_CHECK=false`).
- **Jahresansicht neu:** Filter für einzelne Budgets, ein Diagramm nach Zahlungszeitpunkt und eines mit auf Monate verteilten Beträgen.
- **Monatliche Rücklage pro Budget:** Für nicht monatliche Zahlungen zeigt jedes Budget, wie viel pro Monat zurückzulegen ist.
- **Anteil übernehmen:** Auf der Seite einer Person legt ein Klick die Umbuchungen auf alle Gemeinschaftskonten an, passend zum Kostenanteil.
- **Standard-Kostenaufteilung** mit Empfehlung nach Einkommensverhältnis und der Möglichkeit, sie auf alle gemeinschaftlichen Ausgaben anzuwenden. Nur noch ein Anteil muss gepflegt werden, der zweite wird berechnet.
- **Haus-Tracker:** Zwei Listen für Hauskauf und Renovierung. Kategorien lassen sich direkt im Tab „Haus“ zuordnen.
- **Fix oder variabel:** Ausgaben tragen eine Kostenart, die in Listen, Karten und Berichten sichtbar ist.
- **Personen umbenennen,** Umbuchungen mit Intervall, Umbuchungen zwischen Personen, Symbole für Kategorien und das Verschieben von Positionen in andere Budgets.
- **Positionen, Umbuchungen und Kategorien bearbeiten,** mit Bestätigung beim Löschen und Rückmeldung nach dem Speichern.
- **Berichte, JSON-Sicherung und -Import, tägliche automatische Datenbank-Backups** sowie „Alles löschen und zurücksetzen“ im Tab „Daten“.
- **Demodaten** zum Ausprobieren in `fixtures/demo.json`.

### Verbessert
- Der Name der App ist jetzt **SurPlana**, auch das Container-Image heißt `ghcr.io/shephirt/surplana`.
- Kategorien und Positionen sind nach Einnahmen und Ausgaben, dann alphabetisch sortiert.
- Die Übersicht zeigt alle Positionen und scrollt bei vielen Einträgen.
- Bessere Darstellung auf Handy und Tablet.
- Ein Ausfall der Datenbank beim Start legt die App nicht mehr lahm.

### Behoben
- Es konnte nur eine erste Unterkategorie angelegt werden.
- Die Begrüßung zeigte immer „Guten Abend“.
- Standardanteil wurde beim Wechsel zu einem Gemeinschaftskonto nicht angewendet.

### Hinweise zum Update
- Die Konfiguration steckt jetzt komplett in einer `.env`, die alle Dienste lesen. Eigene Compose-Dateien müssen `env_file: .env` für `app`, `db` und `backup` verwenden. Siehe `DEVELOPMENT.md`.
- Das Image heißt jetzt `ghcr.io/shephirt/surplana`. Den `image:`-Eintrag in der Compose-Datei anpassen.
- Ist-Beträge bei Umbuchungen entfallen. Alle Umbuchungen gelten als ausgeführt.
