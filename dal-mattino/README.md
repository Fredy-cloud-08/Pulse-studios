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
| Sortenbühne (Scroll-Übergang, Pfeile, Wischen, Autoplay), Sortenraster | `app.js` |
| Eigene Seite pro Sorte (`sorte.html?s=pistazie`), Beschreibung aus `flavors[].text` | `sorte.html`, `sorte.js` |
| Getränke-Animationen Cappuccino und Strawberry Matcha, gesteuert vom Scrollen (Zeitpläne in den Szenen, Scrolllänge `.drink` in `style.css`) | `drinks.js`, Bilder in `media/drinks/` |
| Flüssigkeiten: Flüssigkeitsstränge, Tropfen, Glasfüllung, Dampf (WebGL2) | `fluid.js` |
| Logo (Dalmatiner, nimmt die Textfarbe an), Favicon | `media/logo.svg` |
| Abschnitt «Unterwegs» mit dem Kaffee-Velo | `index.html`, Foto `media/velo.webp` |
| Gestaltung | `style.css` |

### Bilder der Sorten

Pro Sorte liegen in `media/` vier WebP-Dateien mit gleichem Format (928 × 1152):

- `<id>.webp`: das ganze Foto (Sortenraster und Detailansicht)
- `<id>-kugeln.webp`: nur die zwei Kugeln, freigestellt
- `<id>-hinten.webp`: scharfe Zutaten hinter den Kugeln
- `<id>-vorne.webp`: unscharfe Zutaten im Vordergrund

Die Startseite legt die Ebenen übereinander. Der Sortenname liegt hinter allen Ebenen. Beim Scrollen dreht sich die aktuelle Sorte nach rechts weg, während die nächste aus derselben Silhouette hervordreht. Die Reihenfolge in `flavors` folgt dem Farbverlauf Grün → Gelb → Creme → Weiss → Braun → Rot → Rosa → Pfirsich.

### Getränke

In `media/drinks/` liegen freigestellte Einzelteile: volles und leeres Glas (`glas-leer.webp` ist aus dem vollen Glas abgeleitet), Tassen, Crema-Oberflächen, Eiswürfel (`eis-*`, aus dem Eiswürfel-Foto), Toppings und Bohnen.

- Die Flüssigkeiten sind keine Bilder: `fluid.js` zeichnet sie als glänzende Stränge (eine Kette von Kapseln mit Tiefe), die sich in 3D um Glas oder Tasse winden, vorne eine aufreissende Kante haben, Tropfen abwerfen und dann durch die Öffnung hineinfliessen. Material pro Flüssigkeit (Farbe dick/dünn, Glanz, Kerne, Matcha-Korn, Milch-Streuung) steht in `MAT` in `drinks.js`.
- Im Glas steigt der Pegel mit Wellen und Verwirbelung; die neue Flüssigkeit sinkt in Schlieren in die Schicht darunter (Milch in die Erdbeere, Matcha in die Milch). Die Farben dafür stammen aus dem Foto des fertigen Glases.
- Die Eiswürfel fallen mit einer kleinen Physik-Simulation: Sie prallen ab, stossen sich und schwimmen auf. Unter der Oberfläche nehmen sie die Farbe der Flüssigkeit an. Die Simulation wird beim Laden einmal berechnet, beim Scrollen nur nachgeschlagen.
- Die Bühne bleibt stehen, solange man durch den Abschnitt scrollt: Scrollen ist die Zeit, rückwärts scrollen spult zurück. Die Zeit folgt dem Scrollen mit etwas Trägheit, damit es fliesst.
- Cappuccino: Die Oberfläche steigt in der Tassenöffnung (`surfAt` in `drinks.js`). Das Herz breitet sich von der Mitte aus, dann steigt Dampf auf. Danach übernimmt die Draufsicht genau an der Crema und kippt flach.
- Ohne WebGL2 zeigt die Matcha-Bühne das fertige Glas, die Cappuccino-Bühne läuft ohne Flüssigkeitsstränge.

Eine neue Sorte braucht ein Foto im gleichen Stil (zwei Kugeln mittig, einfarbiger Hintergrund, schwebende Zutaten). Das Foto wird freigestellt (z. B. mit rembg/BiRefNet), in die drei Ebenen zerlegt und dann in `data.js` eingetragen. `bg` und `box` werden aus dem Foto gemessen.

Für die öffentliche Version `site.preview` auf `false` setzen. Dann verschwinden der Entwurfshinweis und alle Einträge ohne `confirmed: true`.

Schriften: Instrument Serif und DM Sans liegen lokal in `fonts/`, unter der SIL Open Font License.
