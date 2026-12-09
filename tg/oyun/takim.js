// Iki takimli tek telefon oyunlari icin ortak motor (Yasak Kelime, Sessiz Sinema).
import { el, btn, SES, titre, karistir, icerik } from "../ui.js";
import { seg, zaman, sureCubugu, skorlar, siralama, ekran, icerikHata, gizlenince } from "./ortak.js";

// o: { icerik, deste(veri, ayar) -> dizi, kart(oge) -> eleman, dugmeler: [{ad, cls, puan, tip, pas}], ipucu, ekAyar(kok, ayar, veri), pasSecenek }
export async function takimOyunu(ctx, o) {
  const kok = ctx.kok;
  ekran(kok, "Yükleniyor…", "");
  let veri; try { veri = await icerik(o.icerik); } catch (e) { icerikHata(ctx); return; }

  const ayar = { sure: 60, tur: 4, pas: 3 };
  let T, sira, tur, deste, di, z = null, basladi = false;
  ctx.cikisiSor(() => basladi);
  ctx.temizle(() => { if (z) z.durdur(); });
  gizlenince(ctx, () => { if (z && z.calisiyor) duraklat(); });

  function ayarEkrani() {
    basladi = false; kok.textContent = "";
    const e = el("div", "ekr"); e.appendChild(el("h2", null, ctx.oyun.ad)); e.appendChild(el("p", null, o.ipucu));
    const a = el("div", "ayar");
    a.appendChild(seg("Süre", [[45, "45 sn"], [60, "60 sn"], [90, "90 sn"]], ayar.sure, v => ayar.sure = v));
    a.appendChild(seg("Her takım kaç kez anlatsın?", [[3, "3"], [4, "4"], [6, "6"], [8, "8"]], ayar.tur, v => ayar.tur = v));
    if (o.pasSecenek) a.appendChild(seg("Pas hakkı (her turda)", [[1, "1"], [3, "3"], [5, "5"], [99, "Sınırsız"]], ayar.pas, v => ayar.pas = v));
    if (o.ekAyar) o.ekAyar(a, ayar, veri);
    e.appendChild(a);
    e.appendChild(btn("Oyunu başlat", "block", baslat));
    kok.appendChild(e);
  }
  function baslat() {
    T = [{ ad: "Kırmızı takım", puan: 0 }, { ad: "Mavi takım", puan: 0 }];
    sira = 0; tur = 1; deste = karistir(o.deste(veri, ayar)); di = 0; basladi = true;
    if (!deste.length) { ekran(kok, "Kart bulunamadı", "Başka bir seçim yapıp tekrar dene.", [["Geri", ayarEkrani]]); return; }
    siraEkrani();
  }
  function siraEkrani() {
    const ust = el("div"); ust.appendChild(skorlar(T, sira));
    ekran(kok, T[sira].ad + " anlatıyor", "Tur " + tur + " / " + ayar.tur + ". Anlatacak kişi telefonu alsın; ekranı takım arkadaşlarına göstermesin.",
      [["Hazırım, başlat", oyna]], ust);
  }
  let sonuc, pasKalan, sc, kartKutu, pasBtn, durBtn, ortaK;
  function oyna() {
    sonuc = []; pasKalan = o.pasSecenek ? ayar.pas : 99; kok.textContent = "";
    const ust = el("div", "skor"); const bu = el("div", "aktif"); bu.appendChild(el("small", null, T[sira].ad + " · bu tur")); const bp = el("b", null, "0"); bu.appendChild(bp); ust.appendChild(bu);
    const pk = el("div"); pk.appendChild(el("small", null, o.pasSecenek ? "Pas hakkı" : "Toplam")); const pb = el("b", null, o.pasSecenek ? (pasKalan >= 99 ? "∞" : String(pasKalan)) : String(T[sira].puan)); pk.appendChild(pb); ust.appendChild(pk);
    kok.appendChild(ust);
    sc = sureCubugu(); kok.appendChild(sc.kok);
    ortaK = el("div"); ortaK.style.margin = "auto 0"; kartKutu = el("div"); ortaK.appendChild(kartKutu); kok.appendChild(ortaK);
    const d = el("div", "dugmeler");
    o.dugmeler.forEach(b => {
      const x = btn(b.ad, b.cls, () => {
        if (!z || !z.calisiyor) return;
        if (b.pas) { if (pasKalan <= 0) return; if (pasKalan < 99) pasKalan--; if (o.pasSecenek) pb.textContent = pasKalan >= 99 ? "∞" : String(pasKalan); if (pasKalan <= 0) x.disabled = true; }
        sonuc.push([deste[di % deste.length], b.tip]); bp.textContent = String(sonuc.reduce((t, s) => t + puanOf(s[1]), 0));
        if (b.tip === "d") { SES.dogru(); titre(30); } else if (b.tip === "y") { SES.yanlis(); titre([60, 40, 60]); } else SES.pas();
        di++; kartGoster();
      });
      if (b.pas) pasBtn = x; d.appendChild(x);
    });
    kok.appendChild(d);
    durBtn = btn("Duraklat", "ghost block", duraklat); durBtn.style.marginTop = "10px"; kok.appendChild(durBtn);
    kartGoster();
    z = zaman(ayar.sure, (k, r) => sc.yaz(k, r), turBitti); z.basla();
  }
  const puanOf = t => (o.dugmeler.find(b => b.tip === t) || { puan: 0 }).puan;
  function kartGoster() { kartKutu.textContent = ""; kartKutu.appendChild(o.kart(deste[di % deste.length])); }
  function duraklat() {
    if (!z || !z.calisiyor) return; z.dur(); kartKutu.hidden = true;
    const p = el("div", "ekr"); p.appendChild(el("h2", null, "Duraklatıldı")); p.appendChild(el("p", null, "Kart gizlendi. Hazır olunca devam et."));
    p.appendChild(btn("Devam et", "block", () => { p.remove(); kartKutu.hidden = false; z.basla(); })); ortaK.appendChild(p);
  }
  function turBitti() {
    SES.bitti(); titre([200, 80, 200]); z = null;
    const kazanc = sonuc.reduce((t, s) => t + puanOf(s[1]), 0);
    T[sira].puan += kazanc;
    kok.textContent = "";
    const e = el("div", "ekr");
    e.appendChild(el("h2", null, "Süre doldu!"));
    e.appendChild(el("p", null, T[sira].ad + " bu turda " + (kazanc >= 0 ? kazanc + " puan aldı." : (-kazanc) + " puan kaybetti.")));
    e.appendChild(skorlar(T, -1));
    if (sonuc.length) {
      const ul = el("ul", "liste");
      sonuc.forEach(([g, t]) => { const li = el("li"); li.appendChild(el("span", null, o.ad(g))); li.appendChild(el("i", t, t === "d" ? "Doğru" : t === "y" ? "Yasak" : "Pas")); ul.appendChild(li); });
      e.appendChild(ul);
    }
    const son = sira === 1 && tur >= ayar.tur;
    const d = el("div", "dugmeler");
    if (son) d.appendChild(btn("Sonuçları gör", "", () => siralama(kok, null, T, "puan", ayarEkrani, ctx.bitir)));
    else d.appendChild(btn("Sıradaki: " + T[1 - sira].ad, "", () => { if (sira === 1) tur++; sira = 1 - sira; siraEkrani(); }));
    e.appendChild(d); kok.appendChild(e);
    if (son) basladi = true;
  }
  ayarEkrani();
}
