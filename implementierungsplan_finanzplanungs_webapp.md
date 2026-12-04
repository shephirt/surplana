# Implementierungsplan: Gemeinsame Finanzplanungs-Web-App

## Ziel

Eine schlanke, selbst gehostete Web-Anwendung digitalisiert die bisherige Excel-Finanzplanung. Sie verwaltet die persönlichen Budgets von Person 1 und Person 2 sowie **beliebig viele Gemeinschaftskonten**. Die App erfasst Planpositionen und manuelle Ist-Umbuchungen, aber keine einzelnen Kontobewegungen und keine Bankdaten.

Die Anwendung hat **keine Benutzerverwaltung und keine Anmeldung**. Beide Personen verwenden dieselbe Oberfläche und denselben Datenbestand.

## Leitentscheidungen

- Ein gemeinsamer Datenbestand für beide Personen.
- Zwei fest vorgesehene persönliche Budgets: Person 1 und Person 2.
- Gemeinschaftskonten können angelegt, umbenannt, deaktiviert und archiviert werden.
- Intern werden Gemeinschaftskonten als einzelne Budgets modelliert. Dadurch können Planpositionen, Überschüsse und Finanzierungslücken pro Konto ausgewertet werden.
- Umbuchungen werden einmalig als Transfer mit Quell- und Zielbudget erfasst. Ein Gemeinschaftskonto kann dabei Quelle oder Ziel sein.
- Interne Transfers erhöhen oder verringern Kontostände und verfügbare Beträge, gelten aber in der konsolidierten Haushaltsübersicht nicht als neue Einnahmen oder Ausgaben.
- Geldbeträge werden als ganze Cent-Beträge gespeichert; Währung EUR, Zeitzone `Europe/Berlin`.

## Vorgeschlagener Stack

- Next.js mit React und TypeScript
- Tailwind CSS und shadcn/ui
- PostgreSQL und Prisma
- React Hook Form und Zod
- Recharts für die Jahresauswertung
- Docker Compose für den Betrieb; HTTPS über den vorhandenen Caddy-Reverse-Proxy

Auth.js entfällt, da keine Anmeldung oder Benutzerverwaltung vorgesehen ist.

## Umsetzungsschritte

### 1. Projektgrundlage und Datenmodell

Projektgerüst, Datenbankverbindung und Migrationen einrichten. Budgets so modellieren, dass die zwei persönlichen Budgets fest eingerichtet sind und Gemeinschaftskonten als zusätzliche, verwaltbare Budgets angelegt werden können.

Vorgesehene Kernmodelle:

- `Budget`: Typ (persönlich oder gemeinschaftlich), Name, Aktiv-/Archivstatus
- `Category` und `BudgetCategory`: zentrale Kategorien und deren Budgetzuordnung
- `PlanItem`: geplante Einnahme oder Ausgabe mit Intervall und Gültigkeitszeitraum
- `TransferPlan`: geplante Umbuchung zwischen zwei Budgets
- `TransferOccurrence`: manuell erfasste tatsächliche Umbuchung mit Ist-Betrag und Datum/Monat
- `MonthOverride`: monatliche Abweichung von einer wiederkehrenden Planposition
- `AuditLog`: nachvollziehbare Änderungen und Löschungen

Für Transfers muss die Datenstruktur Quell- und Zielbudget speichern und verhindern, dass interne Bewegungen in der Haushaltskonsolidierung doppelt gezählt werden. Gelöschte oder archivierte Gemeinschaftskonten dürfen historische Auswertungen nicht verfälschen.

### 2. Kategorien und Planpositionen

- Zentrale Kategorien und Unterkategorien anlegen, sortieren, umbenennen, deaktivieren und archivieren.
- Kategorien einem oder mehreren Budgets zuordnen.
- Einnahmen und Ausgaben mit Bezeichnung, Budget, Kategorie, Betrag, Intervall, Startmonat, optionalem Endmonat und optionaler Notiz pflegen.
- Monatliche, vierteljährliche, halbjährliche, jährliche und einmalige Intervalle unterstützen.
- Einmalige Ausgaben wahlweise einem Monat zuordnen oder anteilig über einen Zeitraum verteilen.
- Änderungen an wiederkehrenden Positionen ab einem ausgewählten Monat übernehmen.

Alle Positionen werden für Monatsauswertungen auf Monatswerte umgerechnet; Originalbetrag und ursprüngliche Zahlungsperiode bleiben sichtbar.

### 3. Umbuchungen

- Transfers zwischen persönlichen Budgets und beliebigen Gemeinschaftskonten planen.
- Transfers auch zwischen zwei Gemeinschaftskonten erlauben, falls Geld zwischen Konten verschoben wird.
- Tatsächliche Ausführung manuell markieren und einen abweichenden Ist-Betrag erfassen.
- Geplante und tatsächliche Transfers je Monat vergleichen und Abweichungen anzeigen.
- Transfers in jeder beteiligten Budgetansicht sichtbar machen, aber nur einmal speichern.

### 4. Berechnungen und Monatsübersichten

Berechnungen serverseitig zentral implementieren:

- **Persönlicher Restbetrag** = persönliche Einnahmen − persönliche Ausgaben − geplante Transfers an andere Budgets.
- **Gemeinschaftskonto-Überschuss** = externe geplante Einnahmen + geplante Einzahlungen aus anderen Budgets − geplante Ausgaben − geplante Transfers an andere Budgets.
- **Gesamthaushaltsüberschuss** = externe Haushaltseinnahmen − persönliche Ausgaben − Ausgaben aller Gemeinschaftskonten.

In der Gesamthaushaltsrechnung werden persönliche Einzahlungen auf Gemeinschaftskonten und Transfers zwischen Gemeinschaftskonten herausgerechnet. Damit erscheinen sie weder als zusätzliche Haushaltseinnahmen noch als zusätzliche Haushaltsausgaben.

Die Monatsansicht bietet einen Monatswähler und zeigt die zwei Personenbudgets sowie jedes aktive Gemeinschaftskonto separat. Eine zusätzliche Gemeinschaftszusammenfassung summiert alle Gemeinschaftskonten und weist Konten mit Fehlbetrag deutlich aus.

### 5. Bedienoberfläche

Navigation und Seiten:

1. Gesamtübersicht
2. Budget Person 1
3. Budget Person 2
4. Gemeinschaftskonten
5. Kategorien
6. Einstellungen

Die Gemeinschaftskonten-Seite ermöglicht das Anlegen, Bearbeiten und Archivieren mehrerer Konten. Je Konto werden geplante Einzahlungen, Ausgaben, Transfers, Überschuss/Fehlbetrag und Deckungsgrad dargestellt. Die App wird für Desktop, Tablet und Smartphone responsiv gestaltet.

### 6. Jahresansicht, Export und Betrieb

- Monatsverläufe und Jahressummen für persönliche Budgets und jedes Gemeinschaftskonto ergänzen.
- Finanzierungslücken sowie Jahreskosten sichtbar machen.
- CSV-Export für Planpositionen und Auswertungen anbieten.
- Docker-Compose-Deployment und regelmäßige Datenbank-Backups vorbereiten.
- HTTPS über den Caddy-Reverse-Proxy betreiben.

Da keine Anmeldung vorgesehen ist, muss der Zugriff auf die Anwendung auf Netzwerk- oder Serverebene passend zur geplanten Selfhosting-Umgebung begrenzt werden.

## Empfohlene MVP-Reihenfolge

1. Projektgerüst, PostgreSQL/Prisma und zwei persönliche Budgets plus dynamische Gemeinschaftskonten.
2. Kategorienverwaltung und Planpositionen mit Monatswertberechnung.
3. Transferplanung und manuelle Ist-Erfassung.
4. Monatsansicht je Budget und Gemeinschaftskonto.
5. Konsolidierte Gesamtübersicht mit korrekter Transfer-Eliminierung.
6. Gemeinschaftskonten verwalten, CSV-Export und Docker-Compose-Betrieb.
7. Jahresansicht und PWA-Funktionen als nachgelagerte Ausbaustufe.

## Fachliche Abnahmekriterien

Die Beispielrechnung aus den Anforderungen muss weiterhin gelten:

- Person 1: 3.000 € Einnahmen − 800 € persönliche Ausgaben − 1.000 € Transfer = **1.200 € Restbetrag**.
- Person 2: 2.500 € Einnahmen − 700 € persönliche Ausgaben − 800 € Transfer = **1.000 € Restbetrag**.
- Gemeinschaft: 1.800 € Einzahlungen − 1.650 € Ausgaben = **150 € Überschuss**.
- Gesamthaushalt: 5.500 € externe Einnahmen − 1.500 € persönliche Ausgaben − 1.650 € Gemeinschaftsausgaben = **2.350 € Überschuss**.

Für mehrere Gemeinschaftskonten zusätzlich prüfen:

- Jedes Konto hat eigene Planpositionen und eine eigene Monatsauswertung.
- Einzahlungen lassen sich einem konkreten Gemeinschaftskonto zuordnen.
- Transfers zwischen Gemeinschaftskonten verändern die jeweiligen Kontowerte, aber nicht den konsolidierten Haushaltsüberschuss.
- Die Gemeinschaftszusammenfassung entspricht der Summe der Gemeinschaftskonten; interne Transfers heben sich dort auf.
- Archivierte Konten bleiben in vergangenen Monaten nachvollziehbar und werden nicht als aktive Konten für zukünftige Planung angeboten.
