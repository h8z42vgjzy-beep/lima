# Prüfbericht für Feindschaft V15

Die Tests liefen lokal mit getrennten Testkonten und temporären Datenbanken. Die produktive Website und ihre Daten blieben unverändert.

## Automatisierte Tests

`npm run check` prüfte die Syntax von 57 JavaScript-Modulen. Von 109 Tests in `npm test` bestanden 109. Kein Test wurde übersprungen. Die vier zusätzlichen Tests in `v15.test.mjs` prüfen Sprachwechsel und Wörterbuch, Preise und Zeiten, den Vorrang der systemweiten Bewegungsreduktion sowie die getrennte Speicherung der Einstellungen je Konto.

## Oberfläche in WebKitGTK

| Prüfung | Beobachtung |
| --- | --- |
| Russisch → Deutsch → Ukrainisch → Englisch → Russisch | Eingabehinweis und Oberfläche wechselten. Entwurf und ausgewählte Kategorie blieben bestehen. |
| Russische Oberfläche | Feed, Preise, Spiele, Archiv, Einstellungen und Moderationsansicht wurden mit Beispieldaten geprüft. Echte Freitexte bleiben im Original. |
| Alle vier Farbwelten | In der sichtbaren Szene änderte sich die Position animierter Elemente zwischen zwei Messzeitpunkten. Auch die Vorschau und das Auslösen eines Effekts wurden geprüft. |
| Schalter | Das Ausschalten stoppte die Bewegung. Nach einem Neuladen blieb sie aus und ließ sich wieder einschalten. |
| Kleine Fenster | Der Feed passte bei 320, 375 und 430 CSS-Pixeln in die verfügbare Breite. |
| Separate HTML-Vorschau | Sprachwahl, Bewegung an und aus sowie das Vergrößern eines gemeldeten Fotos funktionierten mit lokalen Beispieldaten. |

Verwendet wurden Node.js 24.24.0, Sharp 0.35.6 und das systemweite FFmpeg. Das Projekt selbst gibt Sharp 0.35.5 und `ffmpeg-static` vor. Ein frischer Download der Abhängigkeiten, Safari auf einem echten iPhone und die Veröffentlichung auf dem Server gehörten nicht zum Test. Die Kontrolle der Übersetzungen umfasste ausgewählte Dialoge und die Vollständigkeit des Wörterbuchs. Sie ist keine sprachliche Einzelabnahme jeder möglichen Servermeldung.

---

Die folgenden Prüfungen dokumentieren den vorherigen Stand.

# Prüfbericht für Feindschaft V14

Die Prüfungen liefen lokal mit Testkonten und eigenen temporären SQLite-Datenbanken. Die produktive Website wurde weder geändert noch zurückgesetzt.

## Automatisierte Tests

`npm run check` hat 55 JavaScript-Module syntaktisch geprüft und die vorgesehenen Grafiken gefunden. `npm test` hat 105 Tests ausgeführt. Alle 105 waren erfolgreich, keiner wurde übersprungen.

| Fall | Ergebnis |
|---|---|
| Alte Fotomeldungen | Ein Neustart mit einem nachgebildeten Altdatenbestand ordnete eine noch vorhandene Datei zu. Ein gelöschtes Foto blieb als fehlend erkennbar. Der Verweis auf einen anderen Chat führte zu keiner Freigabe. |
| Neue Nachrichten | Ein manuell eingegebener Text in der Form `[Foto:7]` bleibt über einen Neustart hinweg Text. |
| Einmalfoto | Nach Ablauf der privaten Ansicht war der persönliche Link ungültig. Die zwei offenen Meldungen behielten Zugriff über ihre getrennten Moderationslinks, auch über den Speicherreset hinweg. |
| Uploads | Gleichzeitig gestartete Uploads wurden der Reihe nach verarbeitet. Eine wiederholte Kennung belastete das Konto einmal. Ein fehlendes Einverständnis und fehlende Pflichtkategorien wurden abgefangen. |
| Video und Musik | Ein Testfilm im MOV-Format kam als MP4 an. Audio ohne Kategorie und ohne Beschreibung wurde angenommen. |
| Lernmaterial | DOCX-, PPTX- und XLSX-Testcontainer wurden bytegleich zurückgegeben. Ungültige Container und ein VBA-Eintrag wurden abgelehnt. Die Strukturprüfung ersetzt keine Prüfung in den Office-Programmen. |
| Alte App-Version | Aufrufe der neuen Skript- und Stylesheet-Pfade lieferten die zum Paket gehörenden Bytes. |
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

V14 lief mit Testkonten in WebKitGTK. Geprüft wurden unter anderem 320, 375, 390 und 1320 CSS-Pixel Breite. Der Dateidialog wurde über das sichtbare Bedienelement geöffnet. Die Testumgebung hat dem geöffneten Dialog lokale Testdateien übergeben.

- Der Feed nahm ein Foto ohne Beschreibung, eine WAV-Datei ohne Kategorie und einen MOV-Film mit Kategorie an. Ein als JPG benannter ungültiger Anhang blieb mit einer Fehlermeldung im Formular. Entfernen leerte das Dateifeld.
- Ein direkt ausgewähltes Textdokument kam im Lernarchiv an. Eine zweite Auswahl wurde aus dem Feed ins Archiv übernommen, entfernt und durch ein DOCX-Dokument ersetzt. Der Download-Link erschien nach dem Absenden.
- Die Auswahl eines Chatfotos zeigte den Namen sowie den Preis. Das Entfernen der Auswahl und das Ein- und Ausblenden des Spiels bewahrten den Textentwurf. Die gesendete Textnachricht erschien im Gespräch.
- Der Test öffnete ein Chatfoto, meldete es über die Bildansicht und rief den neuen Fall auf. Das Foto mit 1440 Pixeln Originalbreite erschien innerhalb des Dialogs. Für eine gemeldete Nachricht funktionierten die Großansicht und das Speichern der Entscheidung. Der Test einer Meldung über das Drei-Punkte-Menü bewahrte einen Entwurf.
- Die vier Farben wurden im Feed gewechselt. Die separate HTML-Vorschau enthält Beispieldaten, Farben, Anhang und Bildvergrößerung. Sie hat keine Verbindung zum Server.

### Frühere Browserprüfungen von V13

Die folgenden Ergebnisse aus der Vorgängerversion sind als Vergleich erhalten. Unter V14 wurden die zugrunde liegenden automatisierten Prüfungen erneut ausgeführt.

In WebKitGTK lief die Anwendung mit erfundenen Konten und Inhalten. Geprüft wurden Ansichten von 320, 375, 390 und 1260 CSS-Pixeln Breite. Die Dokumentbreite überschritt die sichtbare Breite in diesen Ansichten nicht.

- Bei 375 × 667 Pixeln erschienen die Belohnung über dem Verlauf, alle fünf Spielmotive, ein gezeichnetes Schachbrett und die Vorschau der Rekord- und Erfolgskarten. Das Texteingabefeld war 234 Pixel breit.
- Bei auf 332 Pixel verkleinerter Fensterhöhe blieb die Eingabe sichtbar. Das bildet den Platzbedarf einer Tastatur näherungsweise nach.
- Das Öffnen und Schließen des Spielbereichs brachte das Texteingabefeld zurück. Die Ansicht der Moderation und ein einzelner Fall ließen sich öffnen.
- Über „Ältere Einträge laden“ wurden in der Browserprobe alle 102 Einträge der separaten Testdatenbank angezeigt.
- Ein Upload erreichte die simulierte Kapazitätsgrenze. Der Server sendete das Ereignis an den Browser und der Film startete. Bei fünf Messpunkten zwischen rund 5 und 122 Sekunden meldete der Videoplayer laufende Wiedergabe. Der Dialog schloss am Ende selbstständig. Danach zeigten die leeren Ansichten „Der Feed wurde zurückgesetzt.“ und „Der Chat wurde zurückgesetzt.“

## Grenzen der Prüfung

Die Testumgebung nutzte Node.js 24.24.0, das vorhandene Sharp 0.35.6 und das systemweite FFmpeg. Die Installationsdatei des Projekts nennt Sharp 0.35.5 und `ffmpeg-static`. Die Tests liefen mit bereitgestellten Abhängigkeiten. Der optionale Push-Versand wurde ohne echte Geräte geprüft. Die komplette Playwright-Matrix aus Chromium und WebKit ist hier mangels passender Browserdateien nicht gelaufen.

Ein echtes iPhone, die native Bildschirmtastatur, das iOS-Teilen-Menü, die hörbare Tonwiedergabe und das Produktionssystem waren nicht Teil des Tests. Für einen Test mit echten Geräten sollte eine getrennte Instanz mit Testdaten verwendet werden. Ein absichtlich stark verkleinertes Speicherlimit kann auf der produktiven Instanz Daten löschen.
