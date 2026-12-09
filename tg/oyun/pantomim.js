// Sessiz Sinema: iki takim, tek telefon, konusmadan anlat.
import { el } from "../ui.js";
import { takimOyunu } from "./takim.js";
import { cipler } from "./ortak.js";

export default function (ctx) {
  let secili = null;
  return takimOyunu(ctx, {
    icerik: "pantomim",
    ipucu: "Hiç konuşmadan, yalnız hareketlerle anlat. Takımın bilirse Bildi, geçmek için Pas.",
    ekAyar: (a, ayar, veri) => { const k = Object.keys(veri); if (!secili) secili = new Set(k); a.appendChild(cipler("Kategoriler", k, secili)); },
    deste: v => { const d = []; Object.keys(v).forEach(k => { if (secili.has(k)) v[k].forEach(s => d.push({ k, s })); }); return d; },
    ad: g => g.s,
    kart: g => { const c = el("div", "kart"); c.appendChild(el("p", "kat", g.k)); c.appendChild(el("p", "soz", g.s)); return c; },
    dugmeler: [
      { ad: "Pas", cls: "ghost", puan: 0, tip: "p", pas: true },
      { ad: "Bildi", cls: "yesil", puan: 1, tip: "d" }
    ],
    pasSecenek: false
  });
}
