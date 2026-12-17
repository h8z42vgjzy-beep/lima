# Feindschaft V13

V13 aktualisiert die vorhandene V12-Website. Sie enthält den Server, die Web-App, Spielgrafiken, den Reset-Film und Tests. Die geänderten Regeln stehen in [UMSETZUNG.md](UMSETZUNG.md). Die Prüfergebnisse stehen in [TESTBERICHT.md](TESTBERICHT.md).

## Vor dem ersten Start

**Ein bereits voller Speicher kann beim ersten Start sofort den gesamten Feed und alle Chatverläufe löschen.** Prüfe zuerst die belegte Kapazität, den freien Platz und eine eventuell gesetzte Grenze `F_STORAGE_BYTES`. Wer V13 ausprobieren möchte, nutzt eine getrennte Testinstanz mit eigenem Datenordner.

1. Beende Schreibzugriffe und sichere den vollständigen bisherigen Datenordner an einem getrennten Ort. Die Sicherung umfasst `feindschaft.sqlite`, gegebenenfalls `-wal` und `-shm`, die Verzeichnisse `media` und `documents` und vorhandene Schlüssel wie `push-vapid.json`. Verwende dafür einen konsistenten Snapshot oder die Dateien einer gestoppten Instanz.
2. Prüfe, dass sich die Sicherung lesen und auf einer getrennten Instanz wiederherstellen lässt. Bewahre sie außerhalb des Projektordners und der öffentlichen Website auf.
3. Erhalte den vorhandenen persistenten Datenträger und den Wert von `F_DATA_DIR`. Über diesen Pfad findet der Server Konten, Kontakte, Spielstände, Archiv und Meldungen. Ohne diese Variable legt er im Projektordner `data` an.
4. Für einen Rückwechsel nach einer Bereinigung brauchst du den alten Programmstand und die zusammengehörigen gesicherten Daten. Der Code allein kann gelöschte Inhalte nicht wiederherstellen.

## Vorhandenen Render-Dienst aktualisieren

1. Entpacke die ZIP-Datei. Übernimm den Inhalt mit der vollständigen Ordnerstruktur in das bestehende Repository. `server.mjs`, `moderation.mjs` und `package.json` liegen auf der obersten Ebene. `public/art` enthält die Bilder. Die Tests in `.github/workflows` sind für GitHub Actions vorgesehen.
2. Nutze Node.js 24 und behalte die bestehenden Umgebungsvariablen und das Laufwerk bei. Der Build-Befehl lautet `yarn install --production=true && yarn check && yarn test`. Der Start-Befehl lautet `yarn start`. Alternativ können beide Schritte über npm laufen.
3. Veröffentliche den neuen Stand im vorhandenen Dienst. Nach dem Start muss `/api/design-status` auf deiner Domain `"version":"feindschaft-13"` und `"schema":13` melden. Schließe ältere App-Fenster und lade die Seite neu, wenn die Oberfläche noch den alten Stand zeigt.
4. Melde dich mit Limas vorhandenem Konto an. Öffne **Moderation** und kontrolliere die offenen Fälle. Über das Guthaben oben erreichst du die Tagesbelohnung und den Verlauf.

**Die Filmvorschau in der Moderation ist für alle verbundenen Geräte sichtbar.** Sie löscht selbst keine Daten. Eine tatsächlich erreichte Speichergrenze wird unabhängig davon geprüft. Eine Vorschau verschiebt die automatische Bereinigung bis zum Ende der Vorschau.

## Speichergrenze

`F_STORAGE_BYTES` gibt eine optionale Kapazität in Bytes vor. Der Server zählt die gespeicherten Mediendateien einschließlich zurückgehaltener Belege sowie die Archivdokumente. Dieselbe Datei zählt auch bei mehreren Meldungen nur einmal. Freier Platz auf dem Datenträger kann die nutzbare Kapazität begrenzen. 16 MiB bleiben als Schreibreserve für SQLite und die Bereinigung frei. Text wird in der Datenbank gespeichert und beeinflusst den freien Platz des Laufwerks.

Der Server prüft den Speicher beim Start, nach Uploads und im laufenden Betrieb alle fünf Minuten. Ein Upload, der physisch nicht hineinpasst, wird vor dem Schreiben abgewiesen. Wenn ausschließlich geschützte Daten die Kapazität belegen, bleiben sie erhalten. Weitere Uploads, Feed-Beiträge und Chatnachrichten werden dann abgewiesen. In diesem Fall muss Platz frei werden, etwa durch eine Kapazitätserweiterung oder die Bearbeitung offener Fälle.

## Lokal testen

Nutze einen eigenen, leeren Testordner für `F_DATA_DIR` und Node.js 24. Die Anwendung braucht Sharp, FFmpeg und für Web-Push das Paket `web-push`. Die Abhängigkeiten stehen in `package.json`. Für eine vorhandene FFmpeg-Installation kann `F_FFMPEG` auf deren ausführbare Datei zeigen.

```bash
npm install
npm run check
npm test
npm start
```

Öffne anschließend `http://localhost:3000`. Die Tests erzeugen eigene kurzlebige Konten und Datenbanken. Die ZIP-Datei enthält keine Kontodaten. Der Name `lima` bleibt für das bereits vorhandene Konto reserviert.

Die zusätzlichen Browserprüfungen lassen sich mit installierten Playwright-Browsern ausführen.

```bash
npx playwright install chromium webkit
npm run test:browser
```

Die Datei `DATEIEN.sha256` enthält Prüfsummen der mitgelieferten Dateien. Auf Linux kannst du sie nach dem Entpacken mit `sha256sum -c DATEIEN.sha256` prüfen.
