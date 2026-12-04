# Anforderungen: Gemeinsame Finanzplanungs-Web-App

## 1. Ziel und Grundidee

Es soll eine schlanke, selbst gehostete Web-App für die gemeinsame
Finanzplanung eines Haushalts entstehen.

Die Anwendung soll die bisherige Excel-Systematik digitalisieren. Im
Mittelpunkt stehen **monatliche Einnahmen- und Ausgabenplanwerte**, drei
getrennte Budgets und die Finanzierung des Gemeinschaftshaushalts.

Die App ist ausdrücklich **kein klassisches Haushaltsbuch**: - Keine
Pflicht, einzelne Kartenzahlungen oder Kontobewegungen zu erfassen. -
Keine Bankanbindung und kein automatischer Kontenabruf. - Stattdessen
werden regelmäßige Einnahmen, geplante Ausgaben und Umbuchungen zwischen
Budgets verwaltet. - Jährliche und andere periodische Kosten sollen auf
einen vergleichbaren Monatswert umgerechnet werden.

## 2. Die drei getrennten Budgets

Es gibt genau drei miteinander verknüpfte Budgets:

### 2.1 Persönliches Budget -- Person 1

-   Vollständiges monatliches Nettoeinkommen der Person.
-   Persönliche Einnahmen und Ausgaben.
-   Geplante Überweisung an das Gemeinschaftsbudget.
-   Anzeige des persönlichen verbleibenden Betrags nach Ausgaben und
    geplanter Überweisung.

### 2.2 Persönliches Budget -- Person 2

-   Vollständiges monatliches Nettoeinkommen der Partnerin.
-   Persönliche Einnahmen und Ausgaben.
-   Geplante Überweisung an das Gemeinschaftsbudget.
-   Anzeige des persönlichen verbleibenden Betrags nach Ausgaben und
    geplanter Überweisung.

### 2.3 Gemeinschaftsbudget

-   Einzahlungen aus beiden persönlichen Budgets.
-   Gemeinsame Einnahmen, sofern vorhanden.
-   Gemeinsame Ausgaben, beispielsweise Wohnen, Lebensmittel, Strom,
    Versicherungen und Mobilität.
-   Anzeige des monatlichen Überschusses oder einer Finanzierungslücke.

Die drei Budgets sollen getrennt ausgewertet werden können. Zusätzlich
gibt es eine zentrale Gesamtübersicht.

## 3. Zentrale Kategorienverwaltung

Kategorien und Unterkategorien werden zentral angelegt und verwaltet.
Sie können in allen drei Budgets verwendet werden.

Beispielhafte Struktur:

-   **Wohnen**
    -   Kredit / Miete
    -   Strom
    -   Wasser
    -   Heizung
    -   Internet
    -   Instandhaltung
-   **KFZ**
    -   Kfz-Versicherung
    -   Kfz-Steuer
    -   Wartung und Reparaturen
    -   Kraftstoff
-   **Lebenshaltung**
    -   Lebensmittel
    -   Drogerie
    -   Kleidung
-   **Versicherungen**
    -   Haftpflicht
    -   Hausrat
    -   Rechtsschutz
-   **Freizeit**
    -   Urlaub
    -   Hobbys
    -   Ausflüge

Anforderungen: - Kategorien und Unterkategorien zentral pflegen. -
Kategorien einem oder mehreren Budgets zuordnen können. - Kategorien
umbenennen, sortieren, deaktivieren und archivieren können. -
Einheitliche Kategorienamen und Hierarchien in allen Budgets. -
Optionale Kennzeichnung, ob eine Kategorie persönlich oder
gemeinschaftlich vorgesehen ist.

## 4. Einnahmen und Ausgaben planen

Die Erfassung erfolgt auf Ebene wiederkehrender oder einmaliger
Planpositionen -- nicht auf Ebene einzelner Banktransaktionen.

Jede Position enthält mindestens: - Bezeichnung - Budget (Person 1,
Person 2 oder Gemeinschaft) - Kategorie und optional Unterkategorie -
Betrag - Zahlungs-/Abrechnungsintervall - Startmonat und optional
Endmonat - Aktiv/Inaktiv - Optional: Notiz

Unterstützte Intervalle: - monatlich - vierteljährlich - halbjährlich -
jährlich - einmalig - optional frei definierbarer Rhythmus

### Umrechnung auf Monatswerte

Alle Positionen sollen für die Monatsübersicht in einen monatlichen
Vergleichswert umgerechnet werden.

Beispiele: - Kfz-Versicherung: 600 € jährlich → 50 € monatlich -
Kfz-Steuer: 180 € jährlich → 15 € monatlich - Lebensmittel: 300 €
monatlich → 300 € monatlich

Die ursprüngliche Zahlungsperiode und der Originalbetrag bleiben
sichtbar. Die App darf jährliche Kosten nicht versehentlich als
monatliche Zahlung interpretieren.

Bei einmaligen Ausgaben soll auswählbar sein, ob sie nur im betreffenden
Monat oder anteilig über einen Zeitraum berücksichtigt werden.

## 5. Umbuchungen zwischen den Budgets

Umbuchungen sind ein Kernbestandteil der Anwendung.

Beispiel: - Person 1 plant monatlich 1.000 € an das Gemeinschaftsbudget
zu überweisen. - Person 2 plant monatlich 800 € an das
Gemeinschaftsbudget zu überweisen. - Im Gemeinschaftsbudget werden diese
Beträge als geplante Einnahmen berücksichtigt. - In den persönlichen
Budgets reduzieren sie den jeweils verfügbaren Restbetrag.

Wichtig: - Eine Umbuchung wird **einmal** angelegt und wirkt automatisch
auf Quell- und Zielbudget. - Sie darf in der Gesamtübersicht nicht als
neue Einnahme oder Ausgabe gezählt werden. - Jede Umbuchung hat ein
Quellbudget, ein Zielbudget, einen Betrag und einen
Gültigkeitszeitraum. - Geplante und tatsächlich ausgeführte Umbuchungen
sollen unterscheidbar sein. - Abweichungen zwischen geplantem und
tatsächlich überwiesenem Betrag sollen sichtbar sein. - Die App soll
erkennen, ob die geplanten Einzahlungen zur Deckung der geplanten
Gemeinschaftsausgaben ausreichen. - Fehlbetrag oder Überschuss des
Gemeinschaftsbudgets sollen klar ausgewiesen werden.

Eine tatsächliche Umbuchung muss nicht aus einem Bankkonto importiert
werden. Sie kann manuell als ausgeführt markiert oder mit einem
tatsächlichen Betrag versehen werden.

## 6. Berechnungen und Kennzahlen

Alle Berechnungen erfolgen monatsbezogen und sollen auch für zukünftige
Monate funktionieren.

### Persönliches Budget

**Verfügbarer Restbetrag = Einnahmen − persönliche Ausgaben − geplante
Umbuchungen**

Für jede Person anzeigen: - Monatliche Einnahmen - Monatliche
persönliche Ausgaben - Geplante Einzahlung in das Gemeinschaftsbudget -
Tatsächliche Einzahlung (falls erfasst) - Verbleibender Betrag -
Abweichung zwischen geplantem und tatsächlichem Verlauf

### Gemeinschaftsbudget

**Gemeinschaftlicher Überschuss = geplante Einnahmen inklusive
Umbuchungen − geplante Gemeinschaftsausgaben**

Anzeigen: - Summe der geplanten Einzahlungen von Person 1 und Person 2 -
Tatsächliche Einzahlungen - Summe der geplanten Gemeinschaftsausgaben -
Monatlicher Überschuss oder Fehlbetrag - Deckungsgrad der
Gemeinschaftsausgaben - Fehlender Betrag, falls die Einzahlungen nicht
ausreichen

### Gesamtübersicht

-   Gesamte Haushaltseinnahmen
-   Persönliche Ausgaben beider Personen
-   Gemeinschaftsausgaben
-   Umbuchungen separat, nicht doppelt gezählt
-   Persönlicher Restbetrag je Person
-   Überschuss des Gemeinschaftsbudgets
-   Gesamter verbleibender Haushaltsüberschuss

Die Gesamtübersicht muss Umbuchungen konsolidieren und darf diese nicht
als zusätzliche Haushaltsausgaben oder Haushaltseinnahmen zählen.

## 7. Monats- und Jahresansicht

### Monatsansicht

-   Monat auswählen und zwischen Monaten wechseln.
-   Alle drei Budgets nebeneinander oder in getrennten Bereichen
    darstellen.
-   Planwerte und Ist-Umbuchungen gegenüberstellen.
-   Änderungen an Planpositionen für einen Monat oder ab einem
    bestimmten Monat ermöglichen.
-   Künftige Monate auf Basis wiederkehrender Positionen
    vorausberechnen.

### Jahresansicht

-   Monatliche Entwicklung der drei Budgets.
-   Jahresgesamtsummen für Einnahmen und Ausgaben.
-   Verlauf des persönlichen Restbetrags je Person.
-   Verlauf des Gemeinschaftsüberschusses.
-   Erkennen von Monaten mit Finanzierungslücken.
-   Jahreskosten nachvollziehbar darstellen.

## 8. Benutzer und Zusammenarbeit

-   Zwei persönliche Benutzerkonten: Person 1 und Person 2.
-   Beide können die gemeinsame Finanzplanung einsehen.
-   Änderungen sollen zentral gespeichert und für beide zeitnah sichtbar
    sein.
-   Änderungen und Löschungen sollen nachvollziehbar sein.
-   Optional: Rollen/Rechte, beispielsweise Administrator und regulärer
    Benutzer.
-   Keine getrennten Datenkopien oder manuelle Synchronisation.

## 9. Bedienoberfläche

Die Anwendung soll übersichtlich und für die regelmäßige monatliche
Pflege optimiert sein.

Hauptnavigation: 1. Übersicht 2. Mein Budget 3. Budget Partnerin 4.
Gemeinschaft 5. Kategorien 6. Einstellungen

Die Startseite zeigt: - Monatlicher Gesamtüberblick - Restbetrag Person
1 - Restbetrag Person 2 - Überschuss/Fehlbetrag Gemeinschaft -
Finanzierungsstatus des Gemeinschaftskontos - Geplante und tatsächliche
Umbuchungen

Die Oberfläche soll responsive sein und auf Desktop, Tablet und
Smartphone funktionieren.

## 10. Datenexport und Datensicherheit

-   Export der Planpositionen und Auswertungen als CSV.
-   Optional Excel-Export.
-   Regelmäßige Datenbank-Backups.
-   Keine Weitergabe von Finanzdaten an externe Dienste.
-   Sichere Anmeldung und Passwort-Hashing.
-   Ausschließlich verschlüsselte Verbindungen über HTTPS.
-   Änderungs- und Löschvorgänge sollen abgesichert sein.

## 11. Bewusst nicht Bestandteil des MVP

Folgende Funktionen sind zunächst ausdrücklich nicht erforderlich: -
Bankanbindung / PSD2 - Automatischer Abruf von Kontoumsätzen - Erfassung
einzelner Kartenzahlungen - Belegverwaltung und OCR - Steuererklärung
oder Buchhaltung - Anlage- und Wertpapierverwaltung - Schulden- oder
Kreditverwaltung mit Tilgungsplänen - Komplexe Envelope- oder
Zero-Based-Budgeting-Mechanik

## 12. Vorgeschlagener Tech Stack

Der Stack soll self-hosted, wartbar, verbreitet und gut mit Docker
betreibbar sein.

  -----------------------------------------------------------------------
  Bereich                 Technologie             Begründung
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js mit React und   Moderne Web-App, gute
                          TypeScript              Komponentenstruktur

  UI                      Tailwind CSS und        Responsive, konsistente
                          shadcn/ui               Oberfläche

  Formulare/Validierung   React Hook Form und Zod Robuste Eingabe und
                                                  Validierung

  Backend                 Next.js Server Actions  Backend und Frontend in
                          / Route Handlers        einem Projekt

  Datenbank               PostgreSQL              Zuverlässige
                                                  relationale
                                                  Datenhaltung

  ORM                     Prisma                  Typsichere
                                                  Datenbankzugriffe und
                                                  Migrationen

  Authentifizierung       Auth.js                 Benutzerkonten und
                                                  Sessions

  Diagramme               Recharts                Monats- und
                                                  Jahresauswertungen

  Tests                   Vitest und Playwright   Unit-, Integrations-
                                                  und End-to-End-Tests

  Deployment              Docker Compose          Einfaches Selfhosting

  Reverse Proxy / TLS     Vorhandener             HTTPS und
                          Caddy-Server            Veröffentlichung der
                                                  Anwendung

  PWA                     Web App Manifest und    Installierbar auf iOS
                          Service Worker          und Desktop
  -----------------------------------------------------------------------

### Architekturprinzipien

-   Eine Anwendung und eine zentrale PostgreSQL-Datenbank.
-   Mehrbenutzerbetrieb mit zwei persönlichen Logins.
-   Alle drei Budgets liegen in derselben Datenhaltung.
-   Kategorien werden zentral verwaltet.
-   Umbuchungen werden als verknüpfte Quell- und Zielbewegung
    modelliert.
-   Planwerte und tatsächliche Umbuchungen werden getrennt gespeichert.
-   Berechnungen werden serverseitig durchgeführt und getestet.
-   Geldbeträge werden als ganzzahlige Cent-Beträge gespeichert, nicht
    als Fließkommazahlen.
-   Zeitzone: Europe/Berlin.
-   Währung: EUR.
-   Datums- und Monatslogik muss Jahreswechsel und Schaltjahre korrekt
    behandeln.

## 13. Vorschlag für das Datenmodell

Zentrale Entitäten:

-   `User`: Benutzerkonto
-   `Budget`: eines der drei Budgets
-   `Category`: zentrale Kategorie
-   `BudgetCategory`: Zuordnung einer Kategorie zu einem Budget, falls
    erforderlich
-   `PlanItem`: geplante Einnahme oder Ausgabe mit Betrag und Intervall
-   `TransferPlan`: geplante Umbuchung zwischen zwei Budgets
-   `TransferOccurrence`: tatsächliche Ausführung einer geplanten
    Umbuchung
-   `MonthOverride`: monatliche Abweichung von einer wiederkehrenden
    Planposition
-   `AuditLog`: nachvollziehbare Änderungen

Die Datenstruktur soll verhindern, dass Umbuchungen bei der
Gesamtberechnung doppelt gezählt werden.

## 14. MVP -- erste umsetzbare Version

Die erste Version soll bereits den vollständigen Kernnutzen liefern:

1.  Anmeldung für zwei Benutzer.
2.  Drei fest angelegte Budgets.
3.  Zentrale Kategorien und Unterkategorien.
4.  Einnahmen und Ausgaben mit monatlichen, jährlichen und einmaligen
    Intervallen.
5.  Automatische Umrechnung auf Monatswerte.
6.  Geplante Umbuchungen zwischen den Budgets.
7.  Erfassung tatsächlich ausgeführter Umbuchungen.
8.  Monatliche Übersicht mit Restbetrag je Person.
9.  Gemeinschaftsübersicht mit Finanzierungsprüfung und Überschuss.
10. Zentrale Gesamtübersicht.
11. CSV-Export.
12. Docker-Compose-Deployment.

## 15. Abnahmekriterien / Beispielrechnung

Die Anwendung gilt im Kern als korrekt, wenn sie beispielsweise folgende
Werte richtig berechnet:

**Person 1** - Nettoeinkommen: 3.000 € - Persönliche Ausgaben: 800 € -
Geplante Umbuchung Gemeinschaft: 1.000 € - Persönlicher Restbetrag:
1.200 €

**Person 2** - Nettoeinkommen: 2.500 € - Persönliche Ausgaben: 700 € -
Geplante Umbuchung Gemeinschaft: 800 € - Persönlicher Restbetrag: 1.000
€

**Gemeinschaft** - Einzahlungen Person 1: 1.000 € - Einzahlungen Person
2: 800 € - Gemeinschaftsausgaben: 1.650 € - Gemeinschaftlicher
Überschuss: 150 €

**Gesamthaushalt** - Gesamteinnahmen: 5.500 € - Persönliche Ausgaben:
1.500 € - Gemeinschaftsausgaben: 1.650 € - Gesamter Haushaltsüberschuss:
2.350 €

Die Umbuchungen von insgesamt 1.800 € dürfen in der Gesamtberechnung
weder als zusätzliche Einnahmen noch als zusätzliche Ausgaben
erscheinen.

------------------------------------------------------------------------

## 16. Leitlinie für die Produktentwicklung

Die App soll die bisherige Excel-Arbeitsweise möglichst direkt und
komfortabel digitalisieren. Sie soll nicht versuchen, ein klassisches
Haushaltsbuch, eine Buchhaltungssoftware oder ein
Envelope-Budgeting-System nachzubauen.

**Das zentrale Produktversprechen lautet:**

> Zwei Personen planen ihre privaten Finanzen und ihren gemeinsamen
> Haushalt in drei getrennten, aber miteinander verbundenen Budgets. Die
> Anwendung zeigt automatisch, wie viel jeder Person nach den geplanten
> Ausgaben und Einzahlungen verbleibt und ob die Einzahlungen das
> Gemeinschaftsbudget ausreichend finanzieren -- ohne dass einzelne
> Kontobewegungen erfasst werden müssen.
