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
| Caffè, Matcha, Dolci | `data.js` → `caffe`, `matcha`, `dolci` |
| Sortenbühne (Scroll-Übergang, Pfeile, Wischen, Autoplay), Sortenraster | `app.js` |
| Eigene Seite pro Sorte (`sorte.html?s=pistazie`), Beschreibung aus `flavors[].text` | `sorte.html`, `sorte.js` |
| Strawberry-Matcha-Animation (Glas füllt sich: Eis, Erdbeere, Milch, Matcha; Zeitplan oben in der Datei) | `matcha.js`, Bilder in `media/drinks/` |
| Gestaltung | `style.css` |

### Bilder der Sorten

Pro Sorte liegen in `media/` vier WebP-Dateien mit gleichem Format (928 × 1152):

- `<id>.webp`: das ganze Foto (Sortenraster und Detailansicht)
- `<id>-kugeln.webp`: nur die zwei Kugeln, freigestellt
- `<id>-hinten.webp`: scharfe Zutaten hinter den Kugeln
- `<id>-vorne.webp`: unscharfe Zutaten im Vordergrund

Die Startseite legt die Ebenen übereinander. Der Sortenname liegt hinter allen Ebenen. Beim Scrollen dreht sich die aktuelle Sorte nach rechts weg, während die nächste aus derselben Silhouette hervordreht. Die Reihenfolge in `flavors` folgt dem Farbverlauf Grün → Gelb → Creme → Weiss → Braun → Rot → Rosa → Pfirsich.

### Getränke

`media/drinks/` enthält das fertige Glas (freigestellt, wird beim Füllen von unten aufgedeckt), die Zutaten hinten und vorne, die drei Strahlen (Erdbeere, Milch, Matcha) und einzelne Eiswürfel. Das leere Glas ist eine gezeichnete Kontur (SVG in `index.html`), weil es kein Foto davon gibt.

Eine neue Sorte braucht ein Foto im gleichen Stil (zwei Kugeln mittig, einfarbiger Hintergrund, schwebende Zutaten). Das Foto wird freigestellt (z. B. mit rembg/BiRefNet), in die drei Ebenen zerlegt und dann in `data.js` eingetragen. `bg` und `box` werden aus dem Foto gemessen.

Für die öffentliche Version `site.preview` auf `false` setzen. Dann verschwinden der Entwurfshinweis und alle Einträge ohne `confirmed: true`.

Schriften: Instrument Serif und DM Sans liegen lokal in `fonts/`, unter der SIL Open Font License.
