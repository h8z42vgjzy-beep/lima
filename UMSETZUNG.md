# Was sich in Feindschaft V15 ändert

## Sprache

Die Sprachwahl wird beim Wechsel direkt angewendet und im Konto gespeichert. Das Wörterbuch enthält 1.014 Einträge mit englischer, russischer und ukrainischer Fassung. Zusätzliche Regeln setzen Angaben wie Preise, Zeiten und Spielstatus zusammen. Der Sprachwechsel lässt Entwürfe und die interne Auswahl der Kategorie bestehen. Die App übersetzt auch die fest eingebauten Beispiele. Namen, selbst verfasste Nachrichten und Beiträge, Dateinamen und Moderationsbelege bleiben im Original. Die App verwendet dafür keinen externen Übersetzungsdienst.

## Bewegung

Die bisherige unbewegte Landschaft im angemeldeten Feed hat eine eigene Animationsebene bekommen. Die Einstellungsansicht zeigt die gleiche Szene mit einem Knopf zum Ausprobieren.

| Farbwelt | Bewegung |
| --- | --- |
| Nachtblüte | Fallende Blüten und Sternschnuppen |
| Pride | Sechsfarbige Welle mit Konfetti |
| Waldgrün | Blätter und Glühwürmchen |
| Eisblau | Schneeflocken und Polarlicht |

Die Elemente liegen innerhalb der Landschaft. Das Eingabefeld bleibt frei. Bei Likes und Belohnungen erscheint ein kurzer zusätzlicher Effekt. Bei ausgeblendeter App pausiert die Szene. Die Einstellung zur Bewegungsreduktion des Betriebssystems hat Vorrang. Der persönliche Schalter bleibt gespeichert.

## Auslieferung

Die App lädt die geänderten Skripte und Stile über `/v15/`. Die Versionskennung kann unter `/api/design-status` geprüft werden. V15 übernimmt die folgenden Funktionen und Speicherregeln aus V14.

---

# Was sich in Feindschaft V14 ändert

Grundlage sind der Abschnitt „Was wir wirklich umsetzen“ im Design- und Entwicklungsplan, der vorhandene Stand V13 sowie die späteren Korrekturen zu Speicher, Moderation und Darstellung. Die zuletzt gewünschte vollständige Leerung von Feed und Chat ersetzt die frühere Auswahl der letzten 100 Beiträge.

## Dateien auswählen und veröffentlichen

| Ort | Dateien | Bedingungen |
|---|---|---|
| Feed, Bild | JPG, JPEG, JFIF, PNG, WebP, AVIF, HEIC und HEIF | Bis 10 MB. Kategorie, Bildrechte und Sichtbarkeit prüfen. Der Preis steht vor dem Absenden am Button. |
| Feed, Video | MP4, MOV, M4V und WebM | Bis 100 MB und 3 Minuten. Kategorie und Rechtebestätigung erforderlich. MOV und M4V werden für die Wiedergabe nach MP4 umgewandelt. |
| Feed, Musik | MP3, M4A, OGG und WAV | Bis 25 MB und 60 Minuten. Rechte bestätigen. Die Kategorie ist freiwillig. |
| Einzelchat | Fotos in den oben genannten Bildformaten | Bis 10 MB. Keine Kategorie. Das Foto und eine zusätzliche Textnachricht sind getrennte Sendungen. |
| Lernarchiv und Extras | PDF, DOCX, PPTX, XLSX, TXT, MD, Java, JS, CSS, HTML und JSON | Bis 10 MB. Der Dateiname schlägt einen Titel vor. Bei angehängten Dateien ist der Begleittext freiwillig. Rechte bestätigen. |

Der Server prüft Typ und Größe der Datei. Bei HEIC und HEIF versucht der Browser zuerst, eine JPEG-Kopie zu erzeugen. Fehlt auf Gerät und Server ein passender Decoder, hilft der Export als JPG. Für Office-Dateien werden die Struktur des ZIP-Containers und die erwarteten Bestandteile geprüft. Verschlüsselte Archive und erkannte VBA-Projekte werden abgelehnt. Das ist kein Virenscan. Dokumente werden zum Download angeboten.

Dateien lassen sich über das Dateifeld auswählen oder in das jeweilige Formular ziehen. Unterstützt der Browser die Übernahme der Zwischenablage, funktioniert auch das Einfügen einer einzelnen Datei. Das Kreuz entfernt nur die aktuelle Auswahl. Der Feed zeigt bei lesbaren Fotos ein kleines Vorschaubild. Bereits bezahlte Uploads in Feed und Chat werden beim Wiederholen derselben Übertragungskennung nicht erneut berechnet. Bei einem Fehlschlag nach dem Fotoversand bleibt der noch nicht gesendete Text stehen.

Pro Server läuft eine Medienverarbeitung gleichzeitig. Bis zu vier weitere Uploads können bis zu 30 Sekunden warten. Das begrenzt die gleichzeitige Speicherbelegung. Eine volle Warteschlange führt zu einem erklärenden Hinweis.

## Was bei vollem Speicher passiert

| Bereich | Verhalten |
|---|---|
| Feed | Sämtliche Beiträge einschließlich der neuesten verschwinden. Kommentare, Antworten, zugehörige Reaktionen, Lesezeichen und Medien werden aus den öffentlichen Ansichten entfernt. |
| Einzelchats | Texte und Chatfotos verschwinden in allen bestehenden Gesprächen. Das gilt auch für ungeöffnete und bereits angesehene Fotos. |
| Kontakte und Spiele | Konten, Kontaktlisten, Anfragen, Sperren, Spielstände und bisherige Spielergebnisse bleiben erhalten. |
| Lernarchiv und Extras | Alle Einträge und Dokumente bleiben erhalten. Ältere Einträge lassen sich in weiteren Seiten laden. |
| Moderation | Offene Fälle und ihre Belege bleiben ausschließlich über die Moderation erreichbar, bis der jeweilige Fall entschieden ist. |
| Kontodaten | Zugang, Profil, Einstellungen, Guthaben, Buchungen und freigeschaltete Auszeichnungen bleiben bestehen. Der Wert früherer Reaktionen geht beim Reset ins Guthaben über. |

Die bestehende App nennt den geschützten Bereich **Lernarchiv & Extras**. Dieser Bereich bleibt als Sternarchiv vollständig erhalten. Die normale Funktion „Gespeichert“ ist ein Lesezeichen für einen Feed-Beitrag. Sie erstellt keine separate Kopie des Beitrags.

Wenn die Kapazität erreicht ist, werden die bisherigen Inhalte zuerst serverseitig gesperrt und in einer Datenbanktransaktion entfernt. Danach läuft der Film für die verbundenen Geräte. Wer während des Films dazukommt, steigt an der aktuellen Stelle ein. Bereits abgeschlossene Filme werden beim nächsten Besuch nicht erneut gezeigt. Während eines echten Resets pausieren neue Feed-Beiträge, Nachrichten und Uploads.

Anschließend steht im leeren Feed **„Der Feed wurde zurückgesetzt.“** In jedem geleerten Gespräch steht **„Der Chat wurde zurückgesetzt.“** Die Hinweise verschwinden, sobald dort wieder etwas veröffentlicht oder geschrieben wird. Sie sind keine Beiträge, haben keine Reaktionen und kosten keine Punkte.

Chatfotos haben keine automatische Löschfrist mehr. Die empfangende Person kann jedes Foto weiterhin einmal für 20 Sekunden öffnen. Anzeigedauer und Speicherdauer sind getrennt. Ausdrückliche Lösch- und Moderationsaktionen bleiben möglich. Löst ein kostenpflichtiger Foto-Upload sofort die Bereinigung aus, erhält der Absender die Punkte dafür zurück.

## Moderation

Über „Foto melden“ im geöffneten Bild oder an der Chatnachricht lässt sich ein Hinweis hinzufügen. Das Meldeformular öffnet sich über dem Gespräch. Eine erfolgreiche Meldung zeigt ihre Nummer. Ein bestehender Entwurf und die aktuelle Chatposition bleiben beim Melden erhalten.

Die Moderation zeigt das Bild neben dem zugehörigen Namen und Zeitpunkt. Das Foto lässt sich vergrößern. Die Bildadresse wird bei jedem Abruf für das Moderationskonto und den offenen Fall geprüft. Sie erneuert keine persönliche 20-Sekunden-Freigabe. Sobald die letzte Meldung erledigt ist, entfällt die Beweissicherung für diese Datei. Ein bereits aus Feed und Chat entferntes Foto wird dann freigegeben und gelöscht.

Alte Fotoverweise werden beim ersten Start einmalig abgeglichen. Eine Zuordnung erfordert den gesicherten Fallbezug oder passende Angaben zu Chat, Absender und Zeit. Eine von einer Person neu geschriebene Zeichenfolge wie `[Foto:7]` bleibt Text. Bei einer Altmeldung ohne erreichbaren Anhang erscheint ein Hinweis. Die Entscheidung kann trotzdem gespeichert werden.


Das vorhandene Konto `lima` erhält beim Start wieder Moderationszugriff. In der mobilen Ansicht steht der Zugang oben beim Lernarchiv und im Profil. Auf großen Bildschirmen steht er auch in der Seitenleiste.

Jede Meldung hält den zum Meldezeitpunkt relevanten Inhalt fest. Bei einem gemeldeten Profil gehören die öffentlichen Beiträge dieses Kontos und das gemeinsame Gespräch mit der meldenden Person bis zum Meldezeitpunkt dazu. Weitere private Chats und später eingehende Nachrichten kommen nicht hinzu. Bei einer einzelnen Nachricht bleibt der Fall auf diese Nachricht begrenzt.

Die ältesten offenen Fälle stehen zuerst. Es gibt keine automatische Frist. Aus der Liste führt **Ansehen und bearbeiten** zum Beleg und zur Entscheidung. Die Moderation kann eine Meldung ohne Maßnahme abschließen, warnen, einen konkreten Inhalt entfernen oder eine Sperre verhängen. Nach der Entscheidung endet der Zugriff über diesen Fall. Benötigen weitere offene Fälle die gleiche entfernte Datei, bleibt sie bis zur letzten Entscheidung geschützt. Danach löscht die App die entfernte Datei. Fehlgeschlagene Dateilöschungen werden erneut versucht.

Bei der Aktualisierung übernimmt der Server noch verfügbare Belege aus der früheren Datenhaltung. Was eine frühere Version bereits physisch gelöscht hat, kann die Aktualisierung nicht nachträglich wiederherstellen.

## Feed, Chat und Spiele

| Funktion | Bedienung |
|---|---|
| Kategorien | Textbeiträge, Kommentare, Musik und Archivdokumente benötigen keine Kategorie. Bei Fotos und Videos im Feed ist sie Pflicht. Der Server kontrolliert die Eingabe zusätzlich. |
| Feed-Filter | „Thema wählen“ enthält die vollständige Kategorienliste sowie Musik und Clips. „Für dich“ hebt den Filter auf. |
| Tagespunkte | Das Guthabensymbol öffnet zuerst „Belohnungen abholen · 300“ und darunter den Verlauf. Die Abholung ist einmal pro Kalendertag in der Zeitzone Berlin möglich. |
| Nachrichten | Eine kompakte Foto-Schaltfläche lässt Platz zum Schreiben. Über die drei Punkte an einer Nachricht erreichst du die jeweils verfügbaren Aktionen. Die Preiszeile lässt sich aufklappen. |
| Chatspiele | Mit „Spiele öffnen“ und „Spiele schließen“ wechselst du zwischen Gespräch und Spielansicht. Beim Einklappen bleiben Stellung und Zugrecht gespeichert. Ein laufendes Echtzeitduell läuft weiter. |
| Spielgrafiken | Die fünf Spielmotive sind direkt in der App gezeichnet. Die Spielfiguren benötigen keine speziellen Schriftarten. |
| Erfolge teilen | Unter „Auszeichnungen“ lässt sich ein tatsächlich erreichtes Abzeichen einzeln teilen. Die Spieleansicht bietet zusätzlich eine Rekordkarte. Je nach Gerät stehen Systemfreigabe, PNG-Download, Kopieren und Link zur Verfügung. |

Die bisherigen Preise im Chat bleiben erhalten. Eine Textnachricht kostet 5 Punkte, ein Foto 20, beides zusammen 25. Lesen und Öffnen sind kostenlos. Einladungen zu einem Spiel und deren Annahme kosten je 5 Punkte. Spielzüge sind kostenlos.

## Gestaltung

Nach der Anmeldung beginnt die Seite direkt mit dem Feed. Über dem Eingabefeld ist ein schmaler Ausschnitt der jeweiligen Landschaft zu sehen. Akzente markieren aktive Navigation, Guthaben, Kategorien und Aktionen. Die hellen Texte bleiben in beiden Nachrichtenfarben lesbar.

| Farbwelt | Hintergrund | Hauptbutton | Zweite Akzentfarbe | Eigene Nachrichten |
|---|---|---|---|---|
| Nachtblüte | `#130e21` | `#cd95ff` | `#ff92c1` | `#673399` |
| Pride | `#251025` | `#ff917f` | `#78eedc` | `#873360` |
| Waldgrün | `#071f1a` | `#99ec78` | `#ffcf69` | `#14634e` |
| Eisblau | `#08182e` | `#56d9ff` | `#b7abff` | `#17569c` |

Die übrigen Funktionen der Word-Auswahl bleiben im Projekt. Dazu gehören die Einführung, der persönliche Überblick, die sieben Auszeichnungen, freiwillige Ranglisten, Feedback, Benachrichtigungen, Sprachwahl, reduzierte Bewegung, optionale Töne und Vibration, Medienoptimierung und die installierbare Web-App mit einer Offline-Seite. Feed, Chat und gemeinsame Spiele brauchen eine Verbindung zum Server.

## Zuordnung im Quellcode

| Aufgabe | Dateien |
|---|---|
| Speicher und Reset | `server.mjs`, `reset-service.mjs`, `public/reset-live.js`, `public/reset-animation.js` |
| Meldungen | `moderation.mjs`, `message-delete.mjs`, `server.mjs` |
| Archiv und Kategorien | `extras.mjs`, `media-optimize.mjs`, `public/app.js`, `public/features.js` |
| Spiele, Auszeichnungen und Freigaben | `public/studio.js`, `studio.mjs`, `games.mjs`, `chess.mjs`, `dino.mjs` |
| Darstellung und Navigation | `public/design-system.css`, `public/index.html`, `public/studio.js` |
