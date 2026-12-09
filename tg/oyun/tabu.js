// Yasak Kelime: iki takim, tek telefon.
import { el } from "../ui.js";
import { takimOyunu } from "./takim.js";

export default function (ctx) {
  return takimOyunu(ctx, {
    icerik: "tabu",
    ipucu: "Kartı takımına anlat, ama altındaki yasak kelimeleri söyleme. Doğru +1, yasak −1, pas 0.",
    pasSecenek: true,
    deste: v => v.filter(k => Array.isArray(k) && k.length >= 4),
    ad: k => k[0],
    kart: k => {
      const c = el("div", "kart"); c.appendChild(el("p", "kat", "Anlat")); c.appendChild(el("p", "soz", k[0]));
      const ul = el("ul"); ul.setAttribute("aria-label", "Yasak kelimeler"); k.slice(1).forEach(y => ul.appendChild(el("li", null, y))); c.appendChild(ul); return c;
    },
    dugmeler: [
      { ad: "Yasak", cls: "kirmizi", puan: -1, tip: "y" },
      { ad: "Pas", cls: "ghost", puan: 0, tip: "p", pas: true },
      { ad: "Doğru", cls: "yesil", puan: 1, tip: "d" }
    ]
  });
}
