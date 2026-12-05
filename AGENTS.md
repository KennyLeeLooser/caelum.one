# Anweisungen für Codex · caelum.one

<!-- Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten. KI-Beitrag (Claude, GB-7), 29.11.2026 – Freigabe Kenny (GB-8). Rollen angepasst 05.12.2026 (Claude, Auftrag Kenny). -->

Dieses Repo ist **öffentlich** und wird als Webseite www.caelum.one ausgeliefert (GitHub Pages). Diese Datei selbst ist in
`_config.yml` von der Auslieferung ausgeschlossen.

## Grundsätze
- Alles hier ist öffentlich: **keine** Passwörter, Schlüssel, Tokens, internen Adressen, Gerätenamen, Ports oder Pfade von Arbeits-PCs.
  In Beispielen nur erfundene Werte. Interne Notizen gehören nicht in dieses Repo.
- Strenge Content-Security-Policy: kein Inline-Skript, kein Inline-Stil; Skripte und Stile als Dateien unter `assets/`.
- Bereiche (`/labor/`, `/webdesign/` …) lesen ihren Inhalt zur Laufzeit aus `bereiche/bereiche.json`; Module liegen in `assets/*.js`.
  Nach Änderungen an Skripten/Stilen die `?v=`-Nummer in der jeweiligen Seite erhöhen.
- 9 Sprachen: Deutsch ist die Quelle, die Übersetzungen stehen in `assets/sprachen/<sprache>.json` (Schlüssel = deutscher Text).
  Jeder neue sichtbare Text braucht einen Eintrag in allen 8 Wörterbüchern.
- Eigenen Code im Dateikopf als **KI-Beitrag (Codex, GB-7)** markieren; Freigabe durch Kenny (GB-8).
- **Wem die Seite gehört (Kenny, 05.12.2026):** caelum.one gehört Kenny und Claude. Claude baut, committet und pusht; Codex hilft.
  Die Übergabe an Codex als Hauptbauer vom 03.12.2026 gilt nicht mehr.
- **Rolle von Codex:** prüft Änderungen vor dem Push lesend und meldet echte Fehler. Baut nur, was Kenny oder Claude ausdrücklich
  aufträgt, und nur in den genannten Dateien.
- **Push:** Codex committet und pusht nur, wenn der Auftrag es ausdrücklich erlaubt. Ein Push ist sofort live. Nie `--force`, keine
  DNS-/Pages-/Konto-Einstellungen. Arbeitsplan und Prüfkette stehen in den internen Notizen.

## Prüfen vor dem Push
- Lokal ansehen (Desktop und Handybreite 375 px), Browser-Konsole ohne Fehler.
- Fehlende Übersetzungen: das Prüfskript der Firma meldet 0 fehlende Texte (Ort steht in den internen Notizen, nicht hier).
