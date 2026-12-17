# Prüfbericht für Feindschaft V13

Die Prüfungen liefen lokal mit Testkonten und eigenen temporären SQLite-Datenbanken. Die produktive Website wurde weder geändert noch zurückgesetzt.

## Automatisierte Tests

`npm run check` hat 54 JavaScript-Module syntaktisch geprüft und die vorgesehenen Grafiken gefunden. `npm test` hat 95 Tests ausgeführt. Alle 95 waren erfolgreich, keiner wurde übersprungen.

| Fall | Ergebnis |
|---|---|
| 99,9 Prozent des Testlimits | Vorhandene Beiträge und Dateien blieben erhalten. |
| Volle Kapazität | Null Feed-Beiträge und null Chatnachrichten. Auch die letzten 100 Beiträge und die normalen Chatfotos waren weg. |
| Erhalt der geschützten Daten | Kontakte und unveränderte Schachstellung vorhanden. Das Dokument im Lernarchiv stimmte bytegenau mit der ursprünglichen Datei überein. |
| Neue Einträge nach dem Reset | Die App verwendet für neue Beiträge, Nachrichten und Kommentare keine durch den Reset freigewordenen IDs. Eine alte Meldung trifft so keinen neuen Beitrag. |
| Geschützte Inhalte allein füllen den Speicher | Kein weiterer Reset ohne löschbare Inhalte. Neue Uploads und Beiträge werden abgewiesen. |
| Foto als letzter Upload | Die Kosten im Chat und im Feed wurden genau einmal ausgeglichen. Ein erneuter Versuch mit derselben Kennung verursachte keine weitere Buchung. |
| Übernahme älterer Meldungen | Eine zweite Serverinstanz öffnete eine vorbereitete Datenbank mit einer alten Meldung und noch vorhandenem Beleg. Limas Zugriff wurde wiederhergestellt. Nach einer Warnung war der Fall geschlossen. |
| Zwei offene Fälle für dieselbe Datei | Nur die Moderation konnte die entfernte Datei über die jeweiligen Fälle öffnen. Nach dem ersten Abschluss war der zweite Fall weiter lesbar. Nach dem letzten Abschluss wurde die entfernte Datei gelöscht. |
| Profilmeldung | Ein anderer Chat und später gesendete Nachrichten tauchten im Fall nicht auf. |
| Kategorien | Texte, Kommentare und Audio ohne Kategorie wurden angenommen. Bilder und Videos ohne Kategorie wurden abgewiesen. Ein als Audiodatei umbenanntes Video wurde erkannt. |
| Großes Lernarchiv | 104 Einträge ließen sich in der richtigen Reihenfolge laden, auch wenn zwischen beiden Seiten ein weiterer Eintrag erschien. |
| Teilen | Rekord und freigeschaltetes Abzeichen lieferten PNG-Daten. Gesperrte Erfolge blieben gesperrt. Eine fehlende Hintergrundgrafik verhinderte die Ausgabe nicht. |

Weitere Tests prüfen unter anderem Anmeldung, Sichtbarkeit, Rollen, Spielregeln, Preise, Buchungen, Ranglisten, Medien, Auszeichnungen, Web-App-Cache und Benachrichtigungen.

## Browserprüfung

In WebKitGTK lief die Anwendung mit erfundenen Konten und Inhalten. Geprüft wurden Ansichten von 320, 375, 390 und 1260 CSS-Pixeln Breite. Die Dokumentbreite überschritt die sichtbare Breite in diesen Ansichten nicht.

- Bei 375 × 667 Pixeln erschienen die Belohnung über dem Verlauf, alle fünf Spielmotive, ein gezeichnetes Schachbrett und die Vorschau der Rekord- und Erfolgskarten. Das Texteingabefeld war 234 Pixel breit.
- Bei auf 332 Pixel verkleinerter Fensterhöhe blieb die Eingabe sichtbar. Das bildet den Platzbedarf einer Tastatur näherungsweise nach.
- Das Öffnen und Schließen des Spielbereichs brachte das Texteingabefeld zurück. Die Ansicht der Moderation und ein einzelner Fall ließen sich öffnen.
- Über „Ältere Einträge laden“ wurden in der Browserprobe alle 102 Einträge der separaten Testdatenbank angezeigt.
- Ein Upload erreichte die simulierte Kapazitätsgrenze. Der Server sendete das Ereignis an den Browser und der Film startete. Bei fünf Messpunkten zwischen rund 5 und 122 Sekunden meldete der Videoplayer laufende Wiedergabe. Der Dialog schloss am Ende selbstständig. Danach zeigten die leeren Ansichten „Der Feed wurde zurückgesetzt.“ und „Der Chat wurde zurückgesetzt.“

## Grenzen der Prüfung

Die Testumgebung nutzte Node.js 24.24.0, das vorhandene Sharp 0.35.6 und das systemweite FFmpeg. Die Installationsdatei des Projekts nennt Sharp 0.35.5 und `ffmpeg-static`. Die Tests liefen mit bereitgestellten Abhängigkeiten. Der optionale Push-Versand wurde ohne echte Geräte geprüft. Die komplette Playwright-Matrix aus Chromium und WebKit ist hier mangels passender Browserdateien nicht gelaufen.

Ein echtes iPhone, die native Bildschirmtastatur, das iOS-Teilen-Menü, die hörbare Tonwiedergabe und das Produktionssystem waren nicht Teil des Tests. Für einen Test mit echten Geräten sollte eine getrennte Instanz mit Testdaten verwendet werden. Ein absichtlich stark verkleinertes Speicherlimit kann auf der produktiven Instanz Daten löschen.
