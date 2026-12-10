/* Alles, was der Betrieb später austauscht, steht hier. Bilder liegen in media/:
   <id>.webp ist das ganze Foto, <id>-kugeln / -hinten / -vorne.webp sind die freigestellten Ebenen für die
   Startseite (Kugeln, Zutaten hinten, Zutaten vorne). Neue Sorte: Foto im gleichen Stil erstellen, mit dem
   Skript aus der README in Ebenen zerlegen und hier einen Eintrag ergänzen.
   `confirmed: true` heisst: vom Betrieb freigegeben. Ist `preview` false, erscheinen nur bestätigte Sorten. */

export const site = {
  preview: true, // Entwurfsmodus: Hinweisleiste, Beispielsorten markiert
  name: "Dal Mattino",
  tagline: "Gelato, caffè e dolci · Luzern",
  address: { street: "Hirschmattstrasse 28", city: "6003 Luzern" },
  route: "https://www.google.com/maps/search/?api=1&query=Dal%20Mattino%2C%20Hirschmattstrasse%2028%2C%206003%20Luzern",
  instagram: "https://www.instagram.com/dalmattino/",
  hours: null, // erst nach Bestätigung, z. B. [["Mo–Fr", "08.00–18.30"], ["Sa", "09.00–18.00"]]
  storefront: null, // freigegebenes Foto der Ladenfront, z. B. { src: "media/laden.jpg", alt: "Ladenfront an der Hirschmattstrasse" }
};

/* line: kurze Zeile, text: Beschreibung auf der Sortenseite. Beides sind Entwurfstexte, keine Rezeptangaben.
   Zeilen sind neutrale Bildbeschreibungen, keine Rezeptangaben: durch Texte des Betriebs ersetzen.
   Reihenfolge = Farbverlauf auf der Startseite: Grün, Gelb, Creme, Weiss, Grauweiss, Braun, Rot, Rosa, Pfirsich.
   bg = [Mitte, Rand] des Hintergrunds, ink = Schriftfarbe, box = Lage der Kugeln im Bild (links, oben, rechts, unten). */
export const flavors = [
  { id: "pistazie", name: "Pistazie", line: "Nussig, grün und cremig.", text: "Ein sattes, helles Grün, nussig und rund. Cremig gerührt, mit Stücken zum Draufbeissen.", bg: ["#d5deac", "#acb883"], ink: "#2c3a14", box: [.273, .199, .737, .813], confirmed: false },
  { id: "zitrone", name: "Zitrone", line: "Hell, frisch und spritzig.", text: "Hell wie die Morgensonne und angenehm spritzig. Die Erfrischung für heisse Tage.", bg: ["#f3e6a1", "#e1d07d"], ink: "#4a3d08", box: [.28, .231, .73, .78], confirmed: false },
  { id: "vanille", name: "Vanille", line: "Mild, warm und cremig.", text: "Der Klassiker: mild, warm und samtig. Passt zu jeder zweiten Kugel.", bg: ["#f6e9d1", "#e5d2b8"], ink: "#4b331c", box: [.266, .2, .737, .777], confirmed: false },
  { id: "stracciatella", name: "Stracciatella", line: "Milchig weiss mit dunklen Splittern.", text: "Milchig weiss mit dunklen, feinen Splittern. Zart schmelzend, mit leichtem Knack.", bg: ["#f4f3ef", "#dfdfda"], ink: "#2b221d", box: [.273, .223, .728, .782], confirmed: false },
  { id: "cookies", name: "Cookies & Cream", line: "Helle Glace mit dunklen Keksstücken.", text: "Helle, cremige Glace mit dunklen Keksstücken. Für alle, die beides wollen.", bg: ["#eae6dc", "#d1cdc3"], ink: "#1f1916", box: [.253, .228, .755, .826], confirmed: false },
  { id: "schokolade", name: "Schokolade", line: "Dunkel, dicht und samtig.", text: "Dunkel, dicht und samtig. Für echte Schokoladenmomente.", bg: ["#532c1f", "#351b11"], ink: "#f2e1d1", box: [.287, .254, .758, .797], confirmed: false },
  { id: "himbeere", name: "Himbeere", line: "Kräftig rot und fruchtig.", text: "Kräftig rot, fruchtig und frisch. Ein Hauch Säure, viel Sommer.", bg: ["#c4445a", "#8a2333"], ink: "#fde6ea", box: [.275, .209, .724, .797], confirmed: false },
  { id: "erdbeere", name: "Erdbeere", line: "Rosa, fruchtig und frisch.", text: "Rosa, fruchtig und sanft. Schmeckt nach Erdbeerzeit.", bg: ["#f0b5b1", "#c78585"], ink: "#5a1a22", box: [.18, .196, .73, .799], confirmed: false },
  { id: "melone", name: "Melone", line: "Reif, süss und sommerlich.", text: "Reif, süss und sonnig. Ein Stück Sommer in der Waffel oder im Becher.", bg: ["#f8ba88", "#e19f73"], ink: "#5a2a0c", box: [.281, .254, .72, .773], confirmed: false },
];

// Gelato zum Mitnehmen: Grössen sind dokumentiert, Preise und Bestelllink erst mit aktuellen Angaben
export const takeaway = { sizes: [500, 750, 1000], prices: null, orderUrl: null };

// Karte (Namen aus öffentlichen Angaben; Preise nur mit Bestätigung)
export const caffe = [{ name: "Espresso" }, { name: "Cappuccino" }, { name: "Eiskaffee" }, { name: "Heisse Schokolade" }];
export const matcha = [{ name: "Iced Matcha" }, { name: "Strawberry Matcha" }];
export const dolci = [
  { name: "Cinnamon Roll", line: "" },
  { name: "Crêpe Pistazie", line: "" },
  { name: "Crêpe Haselnusscreme", line: "" },
  { name: "Crêpe OVO Crunch", line: "" },
];

// public version shows only what the business has confirmed
export const visible = (list) => site.preview ? list : list.filter((x) => x.confirmed);
