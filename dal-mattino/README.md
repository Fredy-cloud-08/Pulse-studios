# Dal Mattino · Kundenentwurf

Statische Seite ohne Build-Schritt, wie der Rest des Repos.

## Lokal starten und auf dem Handy testen

```sh
cd Pulse-studios            # Repo-Wurzel
python3 -m http.server 8000
```

- Computer: http://localhost:8000/dal-mattino/
- Handy im selben WLAN: http://<IP-des-Computers>:8000/dal-mattino/ (IP auf dem Mac: `ipconfig getifaddr en0`)

Ein Doppelklick auf `index.html` funktioniert nicht, weil Browser JavaScript-Module nur über einen Server laden.

## Was wo ausgetauscht wird

| Was | Datei |
| --- | --- |
| Geschäftsdaten (Adresse, Route, Instagram, Öffnungszeiten, Ladenfoto), Vorschau ein/aus | `data.js` → `site` |
| Sorten: Reihenfolge, Name, Satz, Hintergrund- und Schriftfarbe, Lage der Kugeln, freigegeben | `data.js` → `flavors` |
| Gelato zum Mitnehmen (Grössen, Preise, Bestelllink) | `data.js` → `takeaway` |
| Karte (Caffè, Matcha, Dolci in einem Abschnitt) | `data.js` → `caffe`, `matcha`, `dolci` |
| Start: drehender Kugelring, öffnet sich beim Scrollen (Scrolllänge `INTRO` in `app.js` und `.probe` in `style.css`) | `index.html`, `app.js`, Bilder in `media/ring/` |
| Sortenbühne (Scroll-Übergang, Pfeile, Wischen, Autoplay im Kreis), Sortenraster | `app.js` |
| Eigene Seite pro Sorte (`sorte.html?s=pistazie`), Beschreibung aus `flavors[].text` | `sorte.html`, `sorte.js` |
| Strawberry-Matcha-Film, gesteuert vom Scrollen (Scrolllänge `.drink` in `style.css`) | `drinks.js`, Bilder in `media/matcha/` |
| Logo (Dalmatiner, nimmt die Textfarbe an), Favicon | `media/logo.svg` |
| Abschnitt «Unterwegs» mit dem Kaffee-Velo | `index.html`, Foto `media/velo.webp` |
| Impressum und Datenschutz (Entwurf mit Platzhaltern in [Klammern]) | `rechtliches.html` |
| Vorschau beim Teilen (Bild, Titel, Text), Angaben für Google, Icon für den iPhone-Homescreen | `<head>` in `index.html`, `media/og.jpg`, `media/touch-icon.png` |
| Bild neben der Karte (fertiges Glas aus dem Matcha-Film) | `media/matcha-glas.webp` |
| Gestaltung | `style.css` |

### Bilder der Sorten

Pro Sorte liegen in `media/` vier WebP-Dateien mit gleichem Format (928 × 1152):

- `<id>.webp`: das ganze Foto (Sortenraster und Detailansicht)
- `<id>-kugeln.webp`: nur die zwei Kugeln, freigestellt
- `<id>-hinten.webp`: scharfe Zutaten hinter den Kugeln
- `<id>-vorne.webp`: unscharfe Zutaten im Vordergrund

Die Startseite legt die Ebenen übereinander. Der Sortenname liegt hinter allen Ebenen. Beim Scrollen dreht sich die aktuelle Sorte nach rechts weg, während die nächste aus derselben Silhouette hervordreht. Die Reihenfolge in `flavors` folgt dem Farbverlauf Grün → Gelb → Creme → Weiss → Braun → Rot → Rosa → Pfirsich.

### Kugelring am Start

`media/ring/<id>.webp` sind die neun Kugelpaare aus dem Ringbild des Kunden, freigestellt und einzeln zugeschnitten; ihre Lage steht direkt im `style` der Bilder in `index.html`. Der Ring dreht sich mit CSS von selbst (90 s pro Umdrehung), jedes Kugelpaar dreht sich gleich stark zurück und bleibt so aufrecht. Der Farbverlauf dahinter ist ein langsam drehender Farbkreis in den Farben des Bildes. Beim Scrollen wird der Ring grösser und blendet aus, darunter erscheint die erste Sorte. Bleibt man mittendrin stehen, läuft der Übergang zu Ende; ein Tippen auf den Ring öffnet ihn ebenfalls. Bei reduzierter Bewegung dreht sich nichts.

### Strawberry Matcha

`media/matcha/000.webp` bis `306.webp` sind die Bilder des OpenArt-Clips (30 Bilder pro Sekunde). Jedes Bild ist mit dem KI-Upscaler Real-ESRGAN (`realesr-general-x4v3`) vierfach hochgerechnet und dann auf 1920 × 1100 verkleinert; das entfernt auch die Kompressionsspuren des Clips. Zusammen rund 20 MB. Sie laden erst, wenn man in die Nähe des Abschnitts scrollt. Bei aktiviertem Datensparmodus oder langsamer Verbindung lädt die Seite stattdessen `media/matcha/s/` (1280 × 733, rund 10 MB). Die zwei harten Schnitte im Clip sind beim Erstellen geglättet: Nach dem ersten Schnitt ist die weitere Einstellung so vergrössert, dass das Glas gleich gross bleibt, und zoomt dann langsam zurück; beide Schnitte sind kurz überblendet. Die letzte Einstellung des Clips mit eingebrannter Schrift ist weggelassen.

- Beim Scrollen durch den Abschnitt zeigt `drinks.js` das passende Bild auf einer Leinwand (wie `object-fit: cover`). Rückwärts scrollen spult zurück.
- Am Ende erscheint der Name in der Schrift der Sortennamen hinter dem Glas: `glas.webp` ist das Glas aus dem letzten Bild, freigestellt, und liegt über dem Namen.
- Mit reduzierter Bewegung steht sofort das fertige Glas mit Namen da.

Eine neue Sorte braucht ein Foto im gleichen Stil (zwei Kugeln mittig, einfarbiger Hintergrund, schwebende Zutaten). Das Foto wird freigestellt (z. B. mit rembg/BiRefNet), in die drei Ebenen zerlegt und dann in `data.js` eingetragen. `bg` und `box` werden aus dem Foto gemessen.

Für die öffentliche Version `site.preview` auf `false` setzen. Dann verschwinden der Entwurfshinweis und alle Einträge ohne `confirmed: true`.

Schriften: Instrument Serif und DM Sans liegen lokal in `fonts/`, unter der SIL Open Font License.

## Vor dem Livegang

- `<meta name="robots" content="noindex, nofollow">` in allen HTML-Dateien entfernen.
- `og:image` und `og:url` in `index.html` als volle Adresse eintragen (z. B. `https://dalmattino.ch/media/og.jpg`).
- Platzhalter in `rechtliches.html` ausfüllen, Text prüfen lassen.
- In `data.js` `preview: false` setzen und nur bestätigte Sorten, Zeiten und Preise freigeben.
