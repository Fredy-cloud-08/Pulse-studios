# Dal Mattino · Kundenentwurf

Statische Seite ohne Build-Schritt, wie der Rest des Repos. three.js kommt aus `../vendor/`.

## Lokal starten und auf dem Handy testen

```sh
cd Pulse-studios            # Repo-Wurzel, nicht dieser Ordner (three.js liegt in ../vendor)
python3 -m http.server 8000
```

- Computer: http://localhost:8000/dal-mattino/
- Handy im selben WLAN: http://<IP-des-Computers>:8000/dal-mattino/ (IP auf dem Mac: `ipconfig getifaddr en0`)

Ein Doppelklick auf `index.html` funktioniert nicht, weil Browser JavaScript-Module nur über einen Server laden.

## Was wo ausgetauscht wird

| Was | Datei |
| --- | --- |
| Geschäftsdaten (Adresse, Route, Instagram, Öffnungszeiten, Ladenfoto), Vorschau ein/aus | `data.js` → `site` |
| Eissorten (Name, Satz, Farben, Foto, freigegeben, Merkmale wie vegan) | `data.js` → `flavors` |
| Gelato zum Mitnehmen (Grössen, Preise, Bestelllink) | `data.js` → `takeaway` |
| Getränkekarte, Videos/Poster für Cappuccino und Iced Matcha | `data.js` → `drinkMenu`, `drinks` |
| Dolci | `data.js` → `dolci` |
| Gerechnete Vorschaubilder (Gelato, Zimtschnecke, Crêpe) | `surface.js` |
| 3D-Zubereitung Cappuccino und Iced Matcha | `drinks.js` (Zeitplan in `build()`) |
| Spatel-Übergang, Vitrine, Detailansicht, Dolci-Wechsel | `app.js` |
| Gestaltung | `style.css` |

Eigene Fotos und Videos kommen in einen Ordner `media/`. Danach trägt man den Pfad in `data.js` ein, z. B. `image: "media/pistazie.jpg"`. Ein Foto ersetzt das Rendering. Ein Video ersetzt die 3D-Szene: Auf dem Desktop wird es per Scrollen abgespielt, auf dem Handy per Knopf.

Für die öffentliche Version `site.preview` auf `false` setzen. Dann verschwinden der Entwurfshinweis und alle Einträge ohne `confirmed: true`.

Schriften: Instrument Serif und DM Sans liegen lokal in `fonts/`, unter der SIL Open Font License.
