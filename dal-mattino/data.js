/* Alles, was der Betrieb später austauscht, steht hier: Geschäftsdaten, Sorten, Getränke, Dolci und Medien.
   Bild- und Videopfade sind relativ zu diesem Ordner (z. B. "media/pistazie.jpg"). Steht null, zeigt die Seite
   ein gerechnetes Vorschau-Rendering. `confirmed: true` heisst: vom Betrieb freigegeben. Ist `preview` false
   (öffentliche Version), erscheinen nur bestätigte Einträge, und Merkmale wie «vegan» nur aus bestätigten Daten. */

export const site = {
  preview: true, // Entwurfsmodus: Hinweisleiste, Beispielsorten sichtbar und markiert
  name: "Dal Mattino",
  tagline: "Gelato, caffè e dolci · Luzern",
  address: { street: "Hirschmattstrasse 28", city: "6003 Luzern" },
  route: "https://www.google.com/maps/search/?api=1&query=Dal%20Mattino%2C%20Hirschmattstrasse%2028%2C%206003%20Luzern",
  instagram: "https://www.instagram.com/dalmattino/",
  hours: null, // erst nach Bestätigung, z. B. [["Mo–Fr", "08.00–18.30"], ["Sa", "09.00–18.00"]]
  storefront: null, // freigegebenes Foto der Ladenfront, z. B. { src: "media/laden.jpg", alt: "Ladenfront an der Hirschmattstrasse" }
  hero: { image: null, video: null, alt: "Pistazien-Gelato in Nahaufnahme, seitlich beleuchtet" },
};

/* Sorten der Vitrine. look steuert das Vorschau-Rendering:
   base = Grundfarbe, rib = Farbe einer Sauce-Welle (variegato), inc = Farbe von Stückchen, speck = feine Punkte. */
export const flavors = [
  { id: "pistazie", name: "Pistazie", line: "Pistazie, nussig und mild, mit kleinen Stückchen im Eis.",
    tone: "#cdd3a4", ink: "#2d3519", image: null, confirmed: false, tags: [],
    look: { base: "#b9bf86", rib: null, inc: "#7d8a3a", incAmt: .22, incSize: .2, speck: 0 } },
  { id: "haselnuss", name: "Haselnuss", line: "Geröstete Haselnuss, kräftig und tief im Geschmack.",
    tone: "#d9c2a5", ink: "#3b2818", image: null, confirmed: false, tags: [],
    look: { base: "#b48c63", rib: null, inc: "#7a5232", incAmt: .18, incSize: .18, speck: 0 } },
  { id: "fior-di-latte", name: "Fior di Latte", line: "Milch und Rahm, rein und ganz weich auf der Zunge.",
    tone: "#efe9dc", ink: "#3a3128", image: null, confirmed: false, tags: [],
    look: { base: "#f3ede0", rib: null, inc: null, incAmt: 0, incSize: .2, speck: 0 } },
  { id: "cioccolato", name: "Cioccolato fondente", line: "Dunkle Schokolade, dicht und samtig, mit einem leicht herben Nachklang.",
    tone: "#7a5544", ink: "#f4e9dc", image: null, confirmed: false, tags: [],
    look: { base: "#4a2b1d", rib: null, inc: "#24130b", incAmt: .1, incSize: .12, speck: 0 } },
  { id: "fragola", name: "Fragola", line: "Erdbeere, fruchtig und leuchtend, mit einer Welle aus Erdbeersauce.",
    tone: "#f0c6c4", ink: "#4a1c20", image: null, confirmed: false, tags: [],
    look: { base: "#eba6a5", rib: "#b8243a", inc: "#c7303f", incAmt: .12, incSize: .16, speck: .06, speckCol: "#7a1420" } },
  { id: "limone", name: "Limone", line: "Zitrone mit feinem Abrieb. Hell, spritzig und sauber.",
    tone: "#f2ecbf", ink: "#3d3a14", image: null, confirmed: false, tags: [],
    look: { base: "#f2e8a6", rib: null, inc: null, incAmt: 0, incSize: .2, speck: .05, speckCol: "#d2b52a" } },
];

// Gelato zum Mitnehmen: Grössen sind dokumentiert, Preise und Bestelllink erst mit aktuellen Angaben
export const takeaway = { sizes: [500, 750, 1000], prices: null, orderUrl: null };

/* Die beiden Zubereitungen. video/poster: eigene Aufnahmen ersetzen die gerechnete 3D-Szene vollständig.
   Ein Video wird auf grossen Bildschirmen per Scroll abgespielt, auf dem Handy per Knopf. */
export const drinks = {
  cappuccino: { label: "Cappuccino", video: null, poster: null, bg: "#2a1b13" },
  matcha: { label: "Iced Matcha", video: null, poster: null, bg: "#dfe6c6" },
};

// Getränkekarte (Namen aus öffentlichen Angaben; Preise nur mit Bestätigung)
export const drinkMenu = [
  { name: "Espresso", price: null }, { name: "Cappuccino", price: null }, { name: "Eiskaffee", price: null },
  { name: "Heisse Schokolade", price: null }, { name: "Iced Matcha", price: null }, { name: "Strawberry Matcha", price: null },
];

// Dolci. look.mode: "roll" = Zimtschnecke von oben, "crepe" = Crêpe mit Füllung
export const dolci = [
  { id: "cinnamon", name: "Cinnamon Roll", line: "Weicher Teig, gerollt mit Zimt und Zucker.", image: null, confirmed: false,
    look: { mode: "roll", base: "#d39a58", rib: "#7a4219", inc: "#f6eee0" } },
  { id: "crepe-pistazie", name: "Crêpe Pistazie", line: "Dünn ausgebacken, mit Pistaziencreme gefüllt.", image: null, confirmed: false,
    look: { mode: "crepe", base: "#e2b979", rib: "#9fae55", inc: "#6f7d2c" } },
  { id: "crepe-haselnuss", name: "Crêpe Haselnusscreme", line: "Warm gefaltet, mit Haselnusscreme.", image: null, confirmed: false,
    look: { mode: "crepe", base: "#e2b979", rib: "#5a321a", inc: "#3c1f0f" } },
  { id: "crepe-ovo", name: "Crêpe OVO Crunch", line: "Mit knuspriger Ovomaltine-Creme.", image: null, confirmed: false,
    look: { mode: "crepe", base: "#e2b979", rib: "#7b4a26", inc: "#d9b47c" } },
];

// public version shows only what the business has confirmed
export const visible = (list) => site.preview ? list : list.filter((x) => x.confirmed);
