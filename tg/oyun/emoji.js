// Emojiden Bil: emojiler cikar, ilk bilen puani alir. Tek telefon.
import { el, btn, SES, titre, karistir, icerik } from "../ui.js";
import { seg, cipler, siralama, ekran, icerikHata } from "./ortak.js";

export default async function (ctx) {
  const kok = ctx.kok;
  ekran(kok, "Yükleniyor…", "");
  let veri; try { veri = await icerik("emoji"); } catch (e) { icerikHata(ctx); return; }
  const kat = Object.keys(veri); const secili = new Set(kat);
  let adet = 10, O = [], deste = [], i = 0, basladi = false;
  ctx.cikisiSor(() => basladi);

  function ayarEkrani() {
    basladi = false; kok.textContent = "";
    const e = el("div", "ekr"); e.appendChild(el("h2", null, "Emojiden Bil"));
    e.appendChild(el("p", null, "Telefonu tutan kişi emojileri herkese gösterir. Cevabı ilk bilen puanı alır."));
    const a = el("div", "ayar");
    a.appendChild(cipler("Kategoriler", kat, secili));
    a.appendChild(seg("Kaç soru?", [[10, "10"], [15, "15"], [20, "20"], [30, "30"]], adet, v => adet = v));
    e.appendChild(a); e.appendChild(btn("Oyuncuları seç", "block", async () => {
      const ad = await ctx.oyuncuIste(2, 12, "Kimler oynuyor?"); if (!ad) return;
      O = ad.map(a => ({ ad: a, puan: 0 }));
      deste = []; kat.forEach(k => { if (secili.has(k)) (veri[k] || []).forEach(x => deste.push({ k, e: x[0], c: x[1] })); });
      deste = karistir(deste).slice(0, adet); i = 0; basladi = true; soru();
    }));
    kok.appendChild(e);
  }
  function ust() {
    const s = el("div", "skor");
    const a = el("div"); a.appendChild(el("small", null, "Soru")); a.appendChild(el("b", null, (i + 1) + "/" + deste.length)); s.appendChild(a);
    const lider = O.slice().sort((x, y) => y.puan - x.puan)[0];
    const b = el("div"); b.appendChild(el("small", null, lider.puan ? "Önde: " + lider.ad : "Henüz puan yok")); b.appendChild(el("b", null, String(lider.puan))); s.appendChild(b);
    return s;
  }
  function soru() {
    if (i >= deste.length) { siralama(kok, null, O, "puan", ayarEkrani, ctx.bitir); basladi = true; return; }
    const q = deste[i]; kok.textContent = ""; kok.appendChild(ust());
    const c = el("div", "kart"); c.appendChild(el("p", "kat", q.k)); const em = el("p", "soz emo", q.e); c.appendChild(em);
    const orta = el("div"); orta.style.margin = "auto 0"; orta.appendChild(c); kok.appendChild(orta);
    const d = el("div", "dugmeler"); d.appendChild(btn("Cevabı göster", "", () => cevap(q, c, d))); kok.appendChild(d);
  }
  function cevap(q, c, d) {
    SES.tik();
    const ul = el("ul"); ul.appendChild(el("li", null, q.c)); c.appendChild(ul);
    d.textContent = "";
    const w = el("div"); w.appendChild(el("p", "mu", "Kim bildi?"));
    const cp = el("div", "cips");
    O.forEach(o => { const b = el("button", null, o.ad); b.type = "button"; b.onclick = () => { o.puan++; SES.dogru(); titre(30); i++; soru(); }; cp.appendChild(b); });
    w.appendChild(cp); d.appendChild(w);
    const k = btn("Kimse bilemedi", "ghost block", () => { SES.pas(); i++; soru(); }); k.style.marginTop = "12px";
    d.parentNode.appendChild(k);
    d.style.display = "block";
  }
  ayarEkrani();
}
