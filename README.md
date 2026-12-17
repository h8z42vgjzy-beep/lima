# Feindschaft V14

V14 aktualisiert die vorhandene V13-Website. Sie enthält den Server, die Web-App, Spielgrafiken, den Reset-Film und Tests. Die geänderten Regeln stehen in [UMSETZUNG.md](UMSETZUNG.md). Die Prüfergebnisse stehen in [TESTBERICHT.md](TESTBERICHT.md).

## Was mit diesem Update hinzukommt

- Die Moderation sieht das gemeldete Foto direkt bei der Nachricht und kann es vergrößern. Beim ersten Start prüft V14 noch offene Altfälle auf eine passende Datei. Der Server übernimmt nur vorhandene, zuordenbare Belege. Die Prüfung kann eine bereits gelöschte Datei nicht wiederherstellen.
- Die drei Upload-Formulare zeigen die gewählte Datei, Übertragungsstatus und Fehler an. Ein Foto, Video oder Musikstück im Feed braucht keinen Begleittext. Dokumente aus der Dateiauswahl des Feeds lassen sich ins Lernarchiv übernehmen und dort getrennt veröffentlichen.
- Vier kräftigere Farben und die zum Projekt gehörenden Landschaften erscheinen im Feed und in der Designauswahl. Die Bedienung des Chats bleibt erhalten.

## Vor dem ersten Start

**Ein bereits voller Speicher kann beim ersten Start sofort den gesamten Feed und alle Chatverläufe löschen.** Prüfe zuerst die belegte Kapazität, den freien Platz und eine eventuell gesetzte Grenze `F_STORAGE_BYTES`. Wer V14 ausprobieren möchte, nutzt eine getrennte Testinstanz mit eigenem Datenordner.

1. Beende Schreibzugriffe und sichere den vollständigen bisherigen Datenordner an einem getrennten Ort. Die Sicherung umfasst `feindschaft.sqlite`, gegebenenfalls `-wal` und `-shm`, die Verzeichnisse `media` und `documents` und vorhandene Schlüssel wie `push-vapid.json`. Verwende dafür einen konsistenten Snapshot oder die Dateien einer gestoppten Instanz.
2. Prüfe, dass sich die Sicherung lesen und auf einer getrennten Instanz wiederherstellen lässt. Bewahre sie außerhalb des Projektordners und der öffentlichen Website auf.
3. Erhalte den vorhandenen persistenten Datenträger und den Wert von `F_DATA_DIR`. Über diesen Pfad findet der Server Konten, Kontakte, Spielstände, Archiv und Meldungen. Ohne diese Variable legt er im Projektordner `data` an.
4. Für einen Rückwechsel nach einer Bereinigung brauchst du den alten Programmstand und die zusammengehörigen gesicherten Daten. Der Code allein kann gelöschte Inhalte nicht wiederherstellen.

## Vorhandenen Render-Dienst aktualisieren

1. Entpacke die ZIP-Datei. Übernimm den Inhalt mit der vollständigen Ordnerstruktur in das bestehende Repository. `server.mjs`, `moderation.mjs` und `package.json` liegen auf der obersten Ebene. `public/art` enthält die Bilder. Die Tests in `.github/workflows` sind für GitHub Actions vorgesehen.
2. Nutze Node.js 24 und behalte die bestehenden Umgebungsvariablen und das Laufwerk bei. Installiere die Abhängigkeiten der neuen `package.json` einschließlich `jszip`. Der Build-Befehl lautet `yarn install --production=true && yarn run check && yarn test`. Der Start-Befehl lautet `yarn start`. Alternativ können beide Schritte über npm laufen.
3. Veröffentliche den neuen Stand im vorhandenen Dienst. Nach dem Start muss `/api/design-status` auf deiner Domain `"version":"feindschaft-14"` und `"schema":14` melden. Schließe ältere App-Fenster und lade die Seite neu, wenn die Oberfläche noch den alten Stand zeigt.
4. Melde dich mit Limas vorhandenem Konto an. Öffne **Moderation** und kontrolliere die offenen Fälle. Über das Guthaben oben erreichst du die Tagesbelohnung und den Verlauf.

**Die Filmvorschau in der Moderation ist für alle verbundenen Geräte sichtbar.** Sie löscht selbst keine Daten. Eine tatsächlich erreichte Speichergrenze wird unabhängig davon geprüft. Eine Vorschau verschiebt die automatische Bereinigung bis zum Ende der Vorschau.

## Update kontrollieren

- Die Seite lädt die geänderten Dateien über Pfade unter `/v14/`. Auch eine installierte App mit einem Service Worker von V13 lädt nach dem Neuladen nur noch die neue Fassung dieser Dateien. Der Server stellt die Pfade bereit. Ein eigener Ordner `public/v14` ist nicht nötig.
- Auf einer getrennten Testinstanz ein Chatfoto senden, über die drei Punkte melden und den Fall mit dem Moderationskonto ansehen. Bis zur Entscheidung muss die Großansicht aufgehen. Eine fehlende Originaldatei wird als fehlend gekennzeichnet. Bei einem Übertragungsfehler erscheint „Erneut laden“.
- Bei einem Uploadfehler bleiben Datei und Eingabe im offenen Formular. Bei einem Verbindungsabbruch prüfe vor einem neuen Versuch den Feed, den Chat oder das Archiv. Lade keine Datenbank, Zugangsdaten oder Benutzerdaten in das Code-Repository hoch.
- Wenn ein Altfoto fehlt, prüfe die zusammengehörige Sicherung des Datenträgers auf einer separaten Instanz. Keine Fotos aus einem anderen Chat anhand einer Nummer zuordnen. Prüfe den ursprünglichen Dateinamen im Datensatz und die Zuordnung zum Fall.

## Speichergrenze

`F_STORAGE_BYTES` gibt eine optionale Kapazität in Bytes vor. Der Server zählt die gespeicherten Mediendateien einschließlich zurückgehaltener Belege sowie die Archivdokumente. Dieselbe Datei zählt auch bei mehreren Meldungen nur einmal. Freier Platz auf dem Datenträger kann die nutzbare Kapazität begrenzen. 16 MiB bleiben als Schreibreserve für SQLite und die Bereinigung frei. Text wird in der Datenbank gespeichert und beeinflusst den freien Platz des Laufwerks.

Der Server prüft den Speicher beim Start, nach Uploads und im laufenden Betrieb alle fünf Minuten. Ein Upload, der physisch nicht hineinpasst, wird vor dem Schreiben abgewiesen. Wenn ausschließlich geschützte Daten die Kapazität belegen, bleiben sie erhalten. Weitere Uploads, Feed-Beiträge und Chatnachrichten werden dann abgewiesen. In diesem Fall muss Platz frei werden, etwa durch eine Kapazitätserweiterung oder die Bearbeitung offener Fälle.

## Lokal testen

Nutze einen eigenen, leeren Testordner für `F_DATA_DIR` und Node.js 24. Die Anwendung braucht Sharp und FFmpeg für die Medienverarbeitung, JSZip für Office-Dokumente sowie `web-push` für den Push-Versand. Die Abhängigkeiten stehen in `package.json`. Für eine vorhandene FFmpeg-Installation kann `F_FFMPEG` auf deren ausführbare Datei zeigen.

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
