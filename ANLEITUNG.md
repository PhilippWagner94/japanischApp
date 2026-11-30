# 日本語 Lern-App: Anleitung

## 1. App öffnen und installieren

Die App liegt unter **https://philippwagner94.github.io/japanischApp/** und wird bei jeder Änderung automatisch neu gebaut (GitHub Actions, wie beim Unterrichtsorganizer).

- **Android (Chrome):** Adresse öffnen → Menü (⋮) → „App installieren“. Danach hast du ein eigenes App-Symbol, die App öffnet sich ohne Browserleiste.
- **iPhone (Safari):** Adresse öffnen → Teilen-Symbol → „Zum Home-Bildschirm“.

Öffne die App danach einmal mit Internet, damit alles zwischengespeichert wird. Danach funktioniert sie auch ohne Netz. Updates kommen automatisch: Beim nächsten Öffnen mit Internet lädt die App die neue Version.

## 2. Lernstand
Deine Lerndaten bleiben nur auf deinem Gerät. Die Version 2.0 nutzt dasselbe Speicherformat wie vorher, dein Lernstand bleibt also erhalten (gleiche Adresse, gleicher Browser). Auf dem iPhone hat eine Home-Bildschirm-App einen eigenen Speicher: Wer wechselt, exportiert vorher unter Mehr → Backup.

## 3. Wichtig für Ton und Sprechen
- **Sprachausgabe:** nutzt die japanische Stimme deines Geräts. Android: Einstellungen → Sprache → Text-to-Speech → Google → japanische Stimme installieren. iPhone: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Japanisch.
- **Spracherkennung (Nachsprechen):** funktioniert am besten in Chrome auf Android und am PC (Chrome/Edge), braucht meist Internet und Mikrofon-Erlaubnis. Auf Geräten ohne Erkennung kannst du dich selbst bewerten.
- Stimme prüfen: Mehr → Einstellungen → „Testsatz anhören“.

## 4. Backup
Mehr → Backup → „Daten exportieren“. Mit „Importieren“ kannst du die Datei auf einem anderen Gerät laden. Bitte alle ein bis zwei Wochen sichern, denn wenn du die Browserdaten löschst, sind die Lerndaten weg.

## 5. Was drin ist
- Einstufungstest, Tagesziel, Streak, Punkte (1 Punkt pro bestandener Lektion, Mindestquote einstellbar)
- 16 Lektionen in 4 Einheiten: Hiragana, Katakana, Begrüßung, Vorstellen, Fragen, Zahlen, Uhrzeit, Essen und Bestellen, Einkaufen, Wege, Verben (ます-Form), Zug und Reisen
- Jede Lektion: 10 Übungen mit ca. 25 Aufgaben, etwa 3–5 Minuten (Version 2.0, vorher 19 Übungen mit 60–80 Aufgaben)
- ca. 140 Wörter, 98 Kana-Übungswörter, 50 Kanji (nach Reise-Nutzen), 50 Beispielsätze
- Wiederholungssystem mit Mastery-Regel (richtig in mehreren Formen), Fehleranalyse nach Art, „Schwächen üben“
- Karteikarten nach Themen, Kanji-Übersicht, Kana-Tabelle, Reise-Phrasen mit Notfallsätzen, Statistik, Backup

## 6. Noch offen (nächste Ausbaustufen)
Mehr Lektionen (Vergangenheit, て-Form, Wünsche, Gründe, Höflichkeitsstufen), mehr Kanji und Vokabeln bis ca. 1.100 Wörter, Strichfolge-Übung, KI-Gespräche über dein eigenes Modell im WLAN (Stufe 2).

## 7. Hinweis zu den Inhalten
Alle Inhalte sind selbst erstellt und nicht von einer Muttersprachlerin / einem Muttersprachler geprüft. Falls dir etwas komisch vorkommt, sag mir Bescheid, ich korrigiere es.

## Update einspielen (Version 1.1)
Lade im GitHub-Repository alle Dateien aus diesem Ordner erneut hoch und überschreibe die alten (besonders `js/`, `style.css`, `sw.js`). Warte 1 bis 2 Minuten, öffne die App einmal mit Internet und schließe sie danach komplett. Beim nächsten Öffnen ist die neue Version aktiv. Deine Lerndaten bleiben dabei erhalten.

Neu in 1.1: Kana-Auswahl statt Tastatur beim Schreiben, natürlichere Verabschiedungen (またね), tolerantere Spracherkennung mit Selbstkorrektur, Gesamtlernzeit, Schnelltest ⏩ pro Lektion und Empfehlung nach dem Einstufungstest.

## Update 1.2: Ton
Die Sprachausgabe probiert jetzt automatisch andere Stimmen, wenn die gewählte nicht antwortet, und zeigt eine Meldung statt Stille. Unter Mehr → Einstellungen → Ton-Diagnose kannst du eine Stimme auswählen und testen.

## Update auf 1.3
Alle Dateien des entpackten Ordners im GitHub-Repo ersetzen (neu: js/data-lessons3.js), einmal online öffnen, App komplett schließen und neu starten.

## Update auf 1.4
Alle Dateien des Ordners im GitHub-Repo ersetzen (neu: js/data-lessons4.js), einmal online öffnen, App komplett schließen und neu starten.

## Version 2.0: Neue Technik und kürzere Lektionen
- Die App ist jetzt wie der Unterrichtsorganizer gebaut (React, Vite, TypeScript) und wird über GitHub Actions veröffentlicht. Du musst keine Dateien mehr hochladen.
- Lektionen sind kürzer: 10 statt 19 Übungen. Inhalts-Lektionen: Aufwärmen (max. 3), Neue Wörter, Grammatik, Zuordnen, Wortschatz, Hören (inkl. Diktat und ähnliche Laute), Lesen und Kanji, Sätze bauen (Partikel, Satz ordnen, Übersetzen), Lesetext oder Hörtext (wechselt bei jedem Durchgang), Gespräch und Abschluss (Rollenspiel, Nachsprechen, Fehler wiederholen). Kana-Lektionen entsprechend.
- Stilles Training: ebenfalls 10 Übungen. Die Kanji-Werkstatt ist unverändert.
- Lernstand, Einstellungen und Punkte bleiben erhalten. Eine angefangene Lektion aus Version 1.x startet einmalig neu.
