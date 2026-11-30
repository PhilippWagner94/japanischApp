# 日本語 Lern-App

Private Web-App (PWA) zum Japanischlernen: Kana, Wörter, Kanji, Hören, Sprechen, Lesetexte und Rollenspiele.
Lernpfad mit 40 Lektionen (je 10 Übungen, ca. 3–5 Minuten), Wiederholungssystem, Stilles Training, Kanji-Werkstatt.

- Alle Lerndaten bleiben auf dem Gerät (`localStorage`, Schlüssel `jp-lern-app-v1`). Kein Server, keine KI-Dienste.
- Sicherung: Mehr → Backup (JSON-Datei exportieren/importieren).

Anleitung für Nutzer: [ANLEITUNG.md](ANLEITUNG.md) · Technische Doku: [PROJEKT-BACKUP.md](PROJEKT-BACKUP.md)

## Veröffentlichen (GitHub Pages)
Repository → Settings → Pages → **Source: GitHub Actions**. Danach baut `.github/workflows/deploy.yml`
bei jedem Push auf `main` die App. Adresse: https://philippwagner94.github.io/japanischApp/

## Auf dem Handy
Adresse im Browser öffnen → **Android (Chrome):** Menü ⋮ → „App installieren“. **iPhone (Safari):** Teilen → „Zum Home-Bildschirm“.
Danach läuft die App wie eine eigene App, auch offline.

## Entwicklung
```
cd app && npm ci && npm run dev   # Entwicklung
npm test && npm run build         # Tests und Produktionsbuild
```
