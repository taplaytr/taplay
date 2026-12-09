// Oyunlarin ortak parcalari: secim dugmeleri, durdurulabilir sure, skor ve siralama ekrani.
import { el, btn, SES } from "../ui.js";

// Tek secimli dugme grubu. secenek: [[deger, yazi], ...]
export function seg(baslik, secenek, deger, degisti) {
  const k = el("div"); if (baslik) k.appendChild(el("h4", null, baslik));
  const s = el("div", "seg"); s.setAttribute("role", "group"); if (baslik) s.setAttribute("aria-label", baslik);
  const yaz = () => s.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(deger))));
  secenek.forEach(([v, a]) => { const b = el("button", null, a); b.type = "button"; b.dataset.v = String(v); b.onclick = () => { deger = v; yaz(); SES.dokun(); degisti(v); }; s.appendChild(b); });
  yaz(); k.appendChild(s); return k;
}
// Cok secimli cipler. secili: Set
export function cipler(baslik, liste, secili, degisti) {
  const k = el("div"); if (baslik) k.appendChild(el("h4", null, baslik));
  const c = el("div", "cips");
  liste.forEach(a => {
    const b = el("button", null, a); b.type = "button"; b.setAttribute("aria-pressed", String(secili.has(a)));
    b.onclick = () => { if (secili.has(a)) { if (secili.size === 1) return; secili.delete(a); } else secili.add(a); b.setAttribute("aria-pressed", String(secili.has(a))); SES.dokun(); if (degisti) degisti(); };
    c.appendChild(b);
  });
  k.appendChild(c); return k;
}

// Durdurulabilir geri sayim. her(kalanSn, oran) her karede; bitis() sure dolunca.
export function zaman(sn, her, bitis) {
  let kalan = sn * 1000, son = performance.now(), raf = 0, calis = false, bitti = false;
  const f = () => {
    if (!calis || bitti) return;
    const n = performance.now(); kalan -= n - son; son = n;
    if (kalan <= 0) { kalan = 0; bitti = true; her(0, 0); bitis(); return; }
    her(Math.ceil(kalan / 1000), kalan / (sn * 1000)); raf = requestAnimationFrame(f);
  };
  const z = {
    basla() { if (bitti || calis) return; calis = true; son = performance.now(); raf = requestAnimationFrame(f); },
    dur() { if (!calis) return; calis = false; cancelAnimationFrame(raf); kalan -= performance.now() - son; },
    durdur() { bitti = true; calis = false; cancelAnimationFrame(raf); },
    get calisiyor() { return calis; },
    get kalan() { return kalan / 1000; }
  };
  return z;
}

// Sure cubugu: { kok, yaz(kalan, oran) }
export function sureCubugu() {
  const kok = el("div"); const b = el("div", "zbar"); const i = el("i"); b.appendChild(i); const s = el("div", "zsay");
  kok.appendChild(b); kok.appendChild(s);
  let sonSn = -1;
  return {
    kok,
    yaz(kalan, oran) {
      i.style.transform = "scaleX(" + Math.max(0, oran) + ")"; b.classList.toggle("az", kalan <= 10);
      if (kalan !== sonSn) { sonSn = kalan; s.textContent = kalan + " sn"; if (kalan <= 5 && kalan > 0) SES.tik(); }
    }
  };
}

// Skor kutulari. takimlar: [{ad, puan}], aktif: indeks
export function skorlar(takimlar, aktif) {
  const k = el("div", "skor");
  takimlar.forEach((t, i) => { const d = el("div", i === aktif ? "aktif" : null); d.appendChild(el("small", null, t.ad)); d.appendChild(el("b", null, String(t.puan))); k.appendChild(d); });
  return k;
}

// Siralama ekrani. liste: [{ad, puan}]
export function siralama(kok, baslik, liste, birim, tekrar, cik) {
  kok.textContent = "";
  const s = liste.slice().sort((a, b) => b.puan - a.puan);
  const e = el("div", "ekr");
  const ilk = s.filter(x => x.puan === s[0].puan);
  e.appendChild(el("h2", null, baslik || (ilk.length > 1 ? "Berabere!" : ilk[0].ad + " kazandı!")));
  const ol = el("ol", "sira");
  s.forEach((x, i) => { const li = el("li"); li.appendChild(el("em", null, String(i + 1))); li.appendChild(el("span", null, x.ad)); li.appendChild(el("b", null, x.puan + " " + (birim || "puan"))); ol.appendChild(li); });
  e.appendChild(ol);
  const d = el("div", "dugmeler"); d.appendChild(btn("Çık", "ghost", cik)); d.appendChild(btn("Tekrar oyna", "", tekrar)); e.appendChild(d);
  kok.appendChild(e); SES.kazan();
}

// Basit bilgi ekrani: baslik, metin, dugmeler [[yazi, fn, cls]]
export function ekran(kok, baslik, metin, dugmeler, ust) {
  kok.textContent = "";
  const e = el("div", "ekr");
  if (ust) e.appendChild(ust);
  e.appendChild(el("h2", null, baslik)); if (metin) e.appendChild(el("p", null, metin));
  if (dugmeler && dugmeler.length) { const d = el("div", "dugmeler"); dugmeler.forEach(([a, f, c]) => d.appendChild(btn(a, c || "", f))); e.appendChild(d); }
  kok.appendChild(e); return e;
}

// Icerik yuklenemezse gosterilecek ekran
export function icerikHata(ctx) {
  ekran(ctx.kok, "İçerik yüklenemedi", "İnternet bağlantını kontrol edip tekrar dene.", [["Geri dön", ctx.bitir, "ghost"]]);
}

// Sayfa gizlenince calisan sureyi durdur, donunce sor
export function gizlenince(ctx, fn) {
  const h = () => { if (document.hidden) fn(); };
  document.addEventListener("visibilitychange", h); ctx.temizle(() => document.removeEventListener("visibilitychange", h));
}
