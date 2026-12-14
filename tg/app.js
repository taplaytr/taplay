// TapGame ana uygulama: mekan kapilari, ana ekran, masa (oturum), oyun yukleyici.
import { $, el, svg, btn, toast, sheet, onay, AYAR, sesAyarla, SES, titre, rnd, uyaniKal, adTemizle, adKontrol, ADMAX, icerik } from "./ui.js";
import { ikon, ONE } from "./ikon.js";
import { OYUNLAR, KAT, KATP } from "./oyunlar.js";

const MASA_OMUR = 30 * 60 * 1000;      // 30 dk hareketsiz masa biter
const NABIZ = 5 * 60 * 1000;           // sayfa acikken en fazla 5 dk'da bir "buradayiz" yazilir
const MAXOY = 12;

const qp = k => new URLSearchParams(location.search).get(k) || "";
const KOD = qp("c").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40);
const V = { kod: KOD, ad: "", logo: "", masaNo: "", menu: "", kapali: [], ac: "", kapa: "", lat: null, lng: null, konumYok: false, hazir: false, yok: false, hata: false, konumOk: false };
let FB = null;                               // fb.js (yalniz kart kodu varsa yuklenir)
const ss = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const MKEY = "tg_m_" + (KOD || "yerel");

/* ---------------- yardimcilar ---------------- */
const httpsUrl = u => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } };
function dakika() { const p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(x => p[x.type] = x.value); return (+p.hour) * 60 + (+p.minute); }
function acikMi() {
  if (!V.ac || !V.kapa || V.ac === V.kapa) return true;
  const m = s => +s.slice(0, 2) * 60 + +s.slice(3), a = m(V.ac), k = m(V.kapa), n = dakika();
  return a < k ? (n >= a && n < k) : (n >= a || n < k);
}
function mesafe(a, b, c, d) { const R = 6371000, r = x => x * Math.PI / 180, dl = r(c - a), dg = r(d - b); const q = Math.sin(dl / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); }
const pidUret = () => { const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = ""; for (let i = 0; i < 6; i++) s += a[rnd(a.length)]; return s; };
const kodUret = () => String(100000 + rnd(900000));
function oCoz(o) { return String(o || "").split("|").filter(Boolean).map(x => { const i = x.indexOf(":"); return { i: x.slice(0, i), a: x.slice(i + 1) }; }).filter(x => /^[a-z0-9]{6}$/.test(x.i) && x.a); }
const oYaz = list => list.map(x => x.i + ":" + x.a).join("|");

/* ---------------- masa durumu ---------------- */
// Her grup kendi masasini kurar: masa/{kartKodu}_{6 haneli kod}. Ayni kartta (tek link ya da masa basina link)
// istendigi kadar ayri masa olabilir. Kodu bilmeyen masayi goremez, degistiremez.
// M: { kod, pid, oy:[{i,a}], yerel:bool } ; yalniz bellekte + sessionStorage (sekme kapaninca silinir)
let M = null, dinle = null, sonNabiz = 0;
const mid = kod => V.kod + "_" + kod;
export function masaOyunculari() { return M ? M.oy.map(x => x.a) : []; }

function masaBirak(mesaj) {
  if (dinle) { try { dinle(); } catch (e) {} dinle = null; }
  M = null; ss.set(MKEY, null); if (mesaj) toast(mesaj); ciz();
}
function masaBagla() {
  if (!M || M.yerel || !FB) return;
  if (dinle) dinle();
  dinle = FB.masaDinle(mid(M.kod), d => {
    if (!M) return;
    if (!d) { masaBirak("Masa kapatıldı."); return; }
    const oy = oCoz(d.o);
    if (!oy.some(x => x.i === M.pid)) { masaBirak("Masadan çıkarıldın."); return; }
    const once = M.oy.map(x => x.i).join(",");
    M.oy = oy; M.s = d.s;
    if (once !== oy.map(x => x.i).join(",")) ciz();
  }, () => {});
}
async function masaKur(ad) {
  if (!V.kod || !FB) { M = { yerel: true, kod: "", pid: pidUret(), oy: [] }; M.oy.push({ i: M.pid, a: ad }); ciz(); return "ok"; }
  const pid = pidUret();
  for (let deneme = 0; deneme < 5; deneme++) {
    const kod = kodUret(); let dolu = false;
    await FB.masaYaz(mid(kod), cur => { if (cur) { dolu = true; return undefined; } return { o: oYaz([{ i: pid, a: ad }]), yeni: true }; });
    if (dolu) continue;
    M = { kod, pid, oy: [{ i: pid, a: ad }], s: Date.now() }; ss.set(MKEY, { pid, kod }); sonNabiz = Date.now(); masaBagla(); ciz();
    toast("Masa kuruldu. Katılma kodu: " + kod); return "ok";
  }
  throw new Error("kod");
}
async function masaKatil(kod, ad) {
  const pid = pidUret(); let hata = "", son = null;
  await FB.masaYaz(mid(kod), cur => {
    if (!cur || Date.now() - cur.s > MASA_OMUR) { hata = "Kod yanlış ya da masa kapanmış."; return undefined; }
    const oy = oCoz(cur.o);
    if (oy.length >= MAXOY) { hata = "Masa dolu (en fazla " + MAXOY + " kişi)."; return undefined; }
    const h = adKontrol(ad, oy.map(x => x.a)); if (h) { hata = h; return undefined; }
    oy.push({ i: pid, a: ad }); son = oy; return { o: oYaz(oy) };
  });
  if (hata) return hata;
  M = { kod, pid, oy: son || [{ i: pid, a: ad }], s: Date.now() }; ss.set(MKEY, { pid, kod }); sonNabiz = Date.now();
  masaBagla(); ciz(); toast("Masaya katıldın."); return "";
}
async function masaKalk() {
  if (!M) return;
  if (M.yerel) { masaBirak("Masa temizlendi."); return; }
  const pid = M.pid, kod = M.kod;
  if (dinle) { try { dinle(); } catch (e) {} dinle = null; }
  try {
    await FB.masaYaz(mid(kod), cur => {
      if (!cur) return undefined;
      const oy = oCoz(cur.o).filter(x => x.i !== pid);
      return oy.length ? { o: oYaz(oy) } : null;
    });
  } catch (e) {}
  masaBirak("Masadan kalktın. Adın bu masadan silindi.");
}
// "Buradayiz" sinyali: sayfa acik ve gorunurken en fazla 5 dakikada bir. 30 dakika sinyal gelmeyen masa silinir.
async function masaNabiz(zorla) {
  if (!M || M.yerel || !FB || document.hidden || (!zorla && Date.now() - sonNabiz < NABIZ)) return;
  sonNabiz = Date.now();
  try { await FB.masaYaz(mid(M.kod), cur => cur ? { o: cur.o } : undefined); } catch (e) {}
}
setInterval(() => masaNabiz(false), 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && M && Date.now() - sonNabiz > NABIZ) masaNabiz(true); });
async function masaGeriYukle() {
  const k = ss.get(MKEY); if (!k || !FB || !/^\d{6}$/.test(String(k.kod || ""))) { ss.set(MKEY, null); return; }
  try {
    const d = await FB.masaAl(mid(k.kod));
    if (!d || Date.now() - d.s > MASA_OMUR || !oCoz(d.o).some(x => x.i === k.pid)) { ss.set(MKEY, null); return; }
    M = { kod: k.kod, pid: k.pid, oy: oCoz(d.o), s: d.s }; masaBagla(); masaNabiz(true);
  } catch (e) {}
}

/* ---------------- oyuncu listesi (tek telefon oyunlari icin) ---------------- */
let YEREL = [];   // masa yoksa bu telefonda yazilan adlar; yalniz bellekte
export function oyuncuIste(min, max, baslik) {
  return new Promise(res => {
    const masa = masaOyunculari();
    if (masa.length >= min) { res(masa.slice(0, max)); return; }
    let list = (YEREL.length ? YEREL : masa).slice(0, max);
    sheet((d, kapat) => {
      d.appendChild(el("h3", null, baslik || "Kimler oynuyor?"));
      d.appendChild(el("p", "mu", "En az " + min + " kişi. Adlar yalnız bu telefonda, oyun boyunca durur."));
      const ul = el("div", "adlar"); d.appendChild(ul);
      const sat = el("div", "adekle"); const i = el("input"); i.maxLength = ADMAX; i.placeholder = "Ad yaz"; i.autocomplete = "off"; i.setAttribute("aria-label", "Oyuncu adı");
      const ek = btn("Ekle", "ghost"); sat.appendChild(i); sat.appendChild(ek); d.appendChild(sat);
      const er = el("div", "er"); d.appendChild(er);
      const tamam = btn("Başla", "block");
      const yaz = () => {
        ul.textContent = "";
        list.forEach((a, j) => { const c = el("span", "adc"); c.appendChild(el("b", null, a)); const x = el("button", null, "×"); x.type = "button"; x.setAttribute("aria-label", a + " çıkar"); x.onclick = () => { list.splice(j, 1); yaz(); }; c.appendChild(x); ul.appendChild(c); });
        tamam.disabled = list.length < min; sat.hidden = list.length >= max;
      };
      const ekle = () => { const a = adTemizle(i.value); const h = adKontrol(a, list); if (h) { er.textContent = h; return; } er.textContent = ""; list.push(a); i.value = ""; yaz(); i.focus(); };
      ek.onclick = ekle; i.addEventListener("keydown", e => { if (e.key === "Enter") ekle(); });
      tamam.onclick = () => { YEREL = list.slice(); res(list.slice()); kapat(); };
      d.appendChild(tamam); yaz();
    }, { onClose: () => res(null) });
  });
}

/* ---------------- ana ekran ---------------- */
const SEAT = [[50, 92], [10, 52], [50, 10], [90, 52], [22, 20], [78, 20], [22, 84], [78, 84], [36, 8], [64, 8], [36, 95], [64, 95]];
const RENKLER = ["k", "m", "s", "y"];
let filtre = "hepsi";

function tas(o, cls) {
  const t = el("div", "t " + o.renk + (cls ? " " + cls : "")); const ic = ikon(o.id);
  if (ic) { t.classList.add("ik"); t.appendChild(ic); } else t.appendChild(el("span", null, o.ad.slice(0, 2)));
  return t;
}
const aktifOyunlar = () => OYUNLAR.filter(o => !V.kapali.includes(o.id));

function ust() {
  const top = el("header", "top");
  const lg = el("div", "vlogo");
  if (V.logo) { const im = el("img"); im.src = V.logo; im.alt = ""; lg.appendChild(im); } else lg.textContent = (V.ad || "T").slice(0, 1).toLocaleUpperCase("tr");
  top.appendChild(lg);
  const vn = el("div", "vname"); vn.appendChild(el("b", null, V.ad || "TapGame")); vn.appendChild(el("span", null, (V.masaNo ? "Masa " + V.masaNo + " · " : "") + "TapGame")); top.appendChild(vn);
  top.appendChild(el("div", "sp"));
  if (V.menu) { const a = el("a", "icb mn", "Menü"); a.href = V.menu; a.target = "_blank"; a.rel = "noopener noreferrer"; top.appendChild(a); }
  const sb = el("button", "icb"); sb.type = "button"; sb.setAttribute("aria-label", AYAR.ses ? "Sesi kapat" : "Sesi aç"); sb.setAttribute("aria-pressed", String(AYAR.ses));
  const yol = "M4 9h4l5-4v14l-5-4H4z";
  sb.appendChild(svg(24, 24, AYAR.ses ? [["path", { d: yol, fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linejoin": "round" }], ["path", { d: "M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round" }]]
    : [["path", { d: yol, fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linejoin": "round" }], ["path", { d: "M17 9l5 6M22 9l-5 6", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round" }]]));
  sb.onclick = () => { sesAyarla(!AYAR.ses); ciz(); };
  top.appendChild(sb);
  return top;
}

// iPhone Safari adres cubugunu gizletmez; ana ekrana eklenen TapGame uygulama gibi tam ekran acilir.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const UYGULAMA = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
function ipucuGoster() { try { return IOS && !UYGULAMA && localStorage.getItem("tg_a2hs") !== "1"; } catch (e) { return IOS && !UYGULAMA; } }
function tamEkranIpucu() {
  const k = el("section", "a2hs");
  k.appendChild(el("h3", null, "Tam ekran oyna"));
  k.appendChild(el("p", null, "Adres çubuğu olmadan oynamak için Safari’de Paylaş düğmesine (ya da ••• menüsüne), sonra Ana Ekrana Ekle’ye dokun. TapGame ana ekrandaki simgesinden uygulama gibi açılır."));
  k.appendChild(btn("Tamam", "ghost", () => { try { localStorage.setItem("tg_a2hs", "1"); } catch (e) { /* gizli sekme */ } k.remove(); }));
  return k;
}

function masaBolumu() {
  const m = el("section", "masa"); const ov = el("div", "oval");
  if (!M) {
    const ic = el("div", "ic"); ic.appendChild(el("h1", null, "Masa boş."));
    ic.appendChild(el("p", null, V.kod ? "Masayı kur, arkadaşların telefonlarından katılsın." : "Masayı kur, oyunlarda adlarınız kullanılsın."));
    const r = el("div", "ovb"); r.appendChild(btn("Masayı kur", "", masaKurPenceresi));
    if (V.kod && FB) r.appendChild(btn("Koda katıl", "ghost", () => katilPenceresi("")));
    ic.appendChild(r); ov.appendChild(ic);
  } else {
    M.oy.forEach((o, i) => {
      const p = SEAT[i % SEAT.length]; const s = el("div", "seat"); s.style.left = p[0] + "%"; s.style.top = p[1] + "%";
      const t = el("div", "t " + RENKLER[i % 4]); t.appendChild(el("span", null, o.a.slice(0, 1).toLocaleUpperCase("tr"))); s.appendChild(t);
      s.appendChild(el("small", null, o.a + (o.i === M.pid ? " (sen)" : ""))); ov.appendChild(s);
    });
    const ic = el("div", "ic ic2"); ic.appendChild(el("p", null, M.oy.length + " kişi masada")); ov.appendChild(ic);
  }
  m.appendChild(ov);
  if (M) {
    const k = el("div", "kod");
    if (!M.yerel) {
      const c = el("button", "chip"); c.type = "button"; c.appendChild(document.createTextNode("Katılma kodu ")); c.appendChild(el("b", null, M.kod)); c.onclick = qrGoster; k.appendChild(c);
      const q = el("button", "chip", "QR göster"); q.type = "button"; q.onclick = qrGoster; k.appendChild(q);
    } else {
      const e = el("button", "chip", "Kişi ekle"); e.type = "button"; e.onclick = yerelEkle; k.appendChild(e);
    }
    const x = el("button", "chip", "Masadan kalk"); x.type = "button";
    x.onclick = () => onay("Masadan kalkılsın mı?", M.yerel ? "Bu telefondaki adlar silinir." : "Adın bu masadan silinir. Herkes kalkınca masa tamamen silinir; sonra oturan kimse görmez.", "Masadan kalk", masaKalk);
    k.appendChild(x); m.appendChild(k);
    m.appendChild(el("p", "note", M.yerel ? "Adlar yalnız bu telefonda durur ve sayfa kapanınca silinir." : "Adlar yalnız bu masada durur. Masadan kalkınca ya da sayfa 30 dakika kapalı kalınca silinir."));
  }
  return m;
}

function oneCikanlar() {
  const one = el("section", "one"); one.appendChild(el("h2", null, "Bu akşam öne çıkanlar"));
  const sc = el("div", "onesc");
  const liste = ONE.map(x => [OYUNLAR.find(o => o.id === x[0]), x]).filter(([o]) => o && !V.kapali.includes(o.id));
  // hazir olanlar once
  liste.sort((a, b) => (b[0].hazir - a[0].hazir));
  liste.forEach(([o, [, tx, c1, c2]]) => {
    const b = el("button", "oc"); b.type = "button"; b.style.background = "linear-gradient(140deg," + c1 + " 10%," + c2 + ")";
    b.appendChild(el("b", null, o.ad)); b.appendChild(el("p", null, tx)); b.appendChild(el("span", null, o.hazir ? o.kisi + " kişi" : "Yakında"));
    b.appendChild(tas(o)); b.onclick = () => oyunKarti(o); sc.appendChild(b);
  });
  if (!liste.length) return el("div");
  one.appendChild(sc); return one;
}

function ciz() {
  if (document.querySelector(".oyun")) return;      // oyun acikken ana ekrani bozma
  const app = $("#app"); const y = window.scrollY; app.textContent = "";
  app.appendChild(ust()); app.appendChild(masaBolumu()); if (ipucuGoster()) app.appendChild(tamEkranIpucu()); app.appendChild(oneCikanlar());
  const fl = el("div", "fl"); fl.setAttribute("role", "toolbar"); fl.setAttribute("aria-label", "Oyunları süz");
  [["hepsi", "Hepsi"], ["klasik", "Klasik"], ["grup", "Grup"], ["ikili", "İkili"], ["tek", "Tek kişi"], ["hazir", "Hemen oyna"]].forEach(([k, ad]) => {
    const b = el("button", null, ad); b.type = "button"; b.setAttribute("aria-pressed", String(filtre === k));
    b.onclick = () => { filtre = k; ciz(); const f = $(".fl"); if (f) window.scrollTo({ top: f.offsetTop - 10, behavior: "smooth" }); };
    fl.appendChild(b);
  });
  app.appendChild(fl);
  const ak = aktifOyunlar();
  Object.keys(KAT).forEach(k => {
    const list = ak.filter(o => o.kat === k && (filtre === "hepsi" || filtre === k || (filtre === "hazir" && o.hazir)));
    if (!list.length) return;
    list.sort((a, b) => b.hazir - a.hazir);
    const s = el("section", "sec"); s.appendChild(el("h2", null, KAT[k])); s.appendChild(el("p", null, KATP[k]));
    const gr = el("div", "grid");
    list.forEach(o => {
      const b = el("button", "g" + (o.hazir ? "" : " yk")); b.type = "button"; const t = tas(o);
      if (!o.hazir) t.appendChild(el("i", "rozet gri", "Yakında")); else if (o.yeni) t.appendChild(el("i", "rozet", "Yeni"));
      b.appendChild(t); b.appendChild(el("b", null, o.ad)); b.appendChild(el("span", null, o.kisi + " kişi"));
      b.onclick = () => oyunKarti(o); gr.appendChild(b);
    });
    s.appendChild(gr); app.appendChild(s);
  });
  app.appendChild(el("p", "alt", "TapGame · TaPlay"));
  window.scrollTo(0, y);
}

/* ---------------- pencereler ---------------- */
function masaKurPenceresi() {
  sheet((d, kapat) => {
    d.appendChild(el("h3", null, "Masayı kur"));
    d.appendChild(el("p", "mu", "Bu masa yalnız sizin. Katılma kodunu bilen arkadaşların girer; adın masadan kalkınca silinir."));
    const lb = el("label", null, "Adın"); lb.htmlFor = "tg_ad"; d.appendChild(lb);
    const i = el("input"); i.id = "tg_ad"; i.maxLength = ADMAX; i.autocomplete = "off"; i.placeholder = "Örneğin Batu"; d.appendChild(i);
    const er = el("div", "er"); er.setAttribute("aria-live", "polite"); d.appendChild(er);
    const r = el("div", "row"); r.appendChild(btn("Vazgeç", "ghost", kapat));
    const ok = btn("Masayı kur", "", async () => {
      const a = adTemizle(i.value); const h = adKontrol(a, []); if (h) { er.textContent = h; return; }
      ok.disabled = true; er.textContent = "";
      try {
        await masaKur(a);
        kapat();
      } catch (e) { ok.disabled = false; er.textContent = "Masa kurulamadı. Bağlantını kontrol edip tekrar dene."; }
    });
    r.appendChild(ok); d.appendChild(r);
    i.addEventListener("keydown", e => { if (e.key === "Enter") ok.click(); });
  });
}
function katilPenceresi(kod, ad) {
  sheet((d, kapat) => {
    d.appendChild(el("h3", null, "Masaya katıl"));
    d.appendChild(el("p", "mu", "Masayı kuran arkadaşının ekranındaki 6 haneli kodu yaz."));
    const l1 = el("label", null, "Katılma kodu"); l1.htmlFor = "tg_kod"; d.appendChild(l1);
    const k = el("input"); k.id = "tg_kod"; k.inputMode = "numeric"; k.maxLength = 6; k.autocomplete = "off"; k.placeholder = "123456"; k.value = kod || ""; d.appendChild(k);
    const l2 = el("label", null, "Adın"); l2.htmlFor = "tg_ad2"; d.appendChild(l2);
    const i = el("input"); i.id = "tg_ad2"; i.maxLength = ADMAX; i.autocomplete = "off"; i.placeholder = "Örneğin Ayşe"; i.value = ad || ""; d.appendChild(i);
    const er = el("div", "er"); er.setAttribute("aria-live", "polite"); d.appendChild(er);
    const r = el("div", "row"); r.appendChild(btn("Vazgeç", "ghost", kapat));
    const ok = btn("Katıl", "", async () => {
      const kv = k.value.replace(/\D/g, ""); if (!/^\d{6}$/.test(kv)) { er.textContent = "Kod 6 rakam olmalı."; return; }
      const a = adTemizle(i.value); const h = adKontrol(a, []); if (h) { er.textContent = h; return; }
      ok.disabled = true; er.textContent = "";
      try { const s = await masaKatil(kv, a); if (s) { er.textContent = s; ok.disabled = false; return; } kapat(); }
      catch (e) { ok.disabled = false; er.textContent = "Katılamadın. Bağlantını kontrol edip tekrar dene."; }
    });
    r.appendChild(ok); d.appendChild(r);
    if (kod) setTimeout(() => i.focus(), 300);
    i.addEventListener("keydown", e => { if (e.key === "Enter") ok.click(); });
  });
}
function yerelEkle() {
  sheet((d, kapat) => {
    d.appendChild(el("h3", null, "Kişi ekle"));
    const i = el("input"); i.maxLength = ADMAX; i.autocomplete = "off"; i.placeholder = "Ad"; i.setAttribute("aria-label", "Ad"); d.appendChild(i);
    const er = el("div", "er"); d.appendChild(er);
    const r = el("div", "row"); r.appendChild(btn("Kapat", "ghost", kapat));
    const ok = btn("Ekle", "", () => {
      const a = adTemizle(i.value); const h = adKontrol(a, M.oy.map(x => x.a)); if (h) { er.textContent = h; return; }
      if (M.oy.length >= MAXOY) { er.textContent = "En fazla " + MAXOY + " kişi."; return; }
      M.oy.push({ i: pidUret(), a }); i.value = ""; er.textContent = a + " eklendi."; ciz();
    });
    r.appendChild(ok); d.appendChild(r); i.addEventListener("keydown", e => { if (e.key === "Enter") ok.click(); });
  });
}
let qrYuk = null;
function qrLib() { if (window.TPQR) return Promise.resolve(); if (!qrYuk) qrYuk = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "qr.js"; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); return qrYuk; }
function qrGoster() {
  if (!M || M.yerel) return;
  const url = location.origin + location.pathname + "?c=" + encodeURIComponent(V.kod) + "&k=" + M.kod;
  sheet((d, kapat) => {
    d.appendChild(el("h3", null, "Masaya katıl"));
    d.appendChild(el("p", "mu", "Arkadaşın bu QR'ı okutsun ya da TapGame'i açıp Koda katıl'a dokunarak kodu yazsın."));
    const q = el("div", "qr"); d.appendChild(q);
    qrLib().then(() => {
      const doc2 = new DOMParser().parseFromString(window.TPQR(url, 200), "image/svg+xml"); const s = doc2.documentElement;
      if (s && s.nodeName === "svg") { s.removeAttribute("width"); s.removeAttribute("height"); q.appendChild(document.importNode(s, true)); }
    }).catch(() => { q.textContent = "QR yüklenemedi; kodu söyle."; });
    const c = el("p", "kodbig", M.kod); d.appendChild(c);
    d.appendChild(btn("Tamam", "block", kapat));
  });
}
function oyunKarti(o) {
  sheet((d, kapat) => {
    const h = el("div", "ghd"); h.appendChild(tas(o)); const hx = el("div"); hx.appendChild(el("h3", null, o.ad)); const kp = el("p", "mu", KAT[o.kat]); kp.style.margin = "0"; hx.appendChild(kp); h.appendChild(hx); d.appendChild(h);
    const tg = el("div", "tags"); tg.appendChild(el("span", null, o.kisi + " kişi")); tg.appendChild(el("span", null, o.tip === "h" ? "Herkes kendi telefonundan" : "Tek telefon yeter")); d.appendChild(tg);
    if (!o.hazir) {
      d.appendChild(el("p", "mu", "Bu oyun hazırlanıyor, yakında burada olacak. Şimdilik Hemen oyna düğmesindeki oyunları deneyebilirsin."));
      d.appendChild(btn("Tamam", "block", kapat)); return;
    }
    const ol = el("ol", "adim"); o.adim.forEach(a => ol.appendChild(el("li", null, a))); d.appendChild(ol);
    const r = el("div", "row"); r.appendChild(btn("Kapat", "ghost", kapat)); r.appendChild(btn("Başlat", "", () => { kapat(); oyunAc(o); })); d.appendChild(r);
  });
}

/* ---------------- oyun yukleyici ---------------- */
let acik = null;
async function oyunAc(o) {
  if (acik) return;
  if (V.kod && !acikMi()) { kapaliEkran(); return; }
  masaNabiz();
  const kok = el("div", "oyun"); kok.setAttribute("role", "region"); kok.setAttribute("aria-label", o.ad);
  const bar = el("div", "obar"); const geri = el("button", "icb"); geri.type = "button"; geri.setAttribute("aria-label", "Oyundan çık");
  geri.appendChild(svg(24, 24, [["path", { d: "M15 5l-7 7 7 7", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" }]]));
  const bas = el("b", "obas", o.ad); const yard = el("button", "icb", "?"); yard.type = "button"; yard.setAttribute("aria-label", "Nasıl oynanır");
  bar.appendChild(geri); bar.appendChild(bas); bar.appendChild(yard);
  const govde = el("div", "ogov"); kok.appendChild(bar); kok.appendChild(govde);
  document.body.appendChild(kok); document.body.classList.add("oyunda"); window.scrollTo(0, 0);
  const temiz = [];
  const kapat = () => { if (!acik) return; temiz.forEach(f => { try { f(); } catch (e) {} }); kok.remove(); document.body.classList.remove("oyunda"); uyaniKal(false); acik = null; ciz(); };
  acik = { o, kapat };
  geri.onclick = () => { if (acik && acik.cikSor && acik.cikSor()) onay("Oyundan çıkılsın mı?", "Bu oyundaki skorlar silinir.", "Çık", kapat); else kapat(); };
  yard.onclick = () => sheet((d, k) => { d.appendChild(el("h3", null, o.ad)); const ol = el("ol", "adim"); o.adim.forEach(a => ol.appendChild(el("li", null, a))); d.appendChild(ol); d.appendChild(btn("Tamam", "block", k)); });
  uyaniKal(true);
  const ctx = {
    kok: govde, oyun: o, bar,
    temizle: f => temiz.push(f),
    bitir: kapat,
    tamEkran: v => kok.classList.toggle("tam", !!v),
    cikisiSor: f => { acik.cikSor = f; },
    oyuncuIste, oyuncular: masaOyunculari, nabiz: masaNabiz
  };
  try {
    const mod = await import("./oyun/" + o.id + ".js?v=1");
    if (!acik || acik.o !== o) return;
    await mod.default(ctx);
  } catch (e) {
    govde.textContent = ""; const p = el("div", "oyhata"); p.appendChild(el("b", null, "Oyun açılamadı.")); p.appendChild(el("p", null, "Bağlantını kontrol edip tekrar dene."));
    p.appendChild(btn("Geri dön", "", kapat)); govde.appendChild(p);
  }
}

/* ---------------- kapilar ---------------- */
function tamSayfa(baslik, metin, ek) {
  const app = $("#app"); app.textContent = "";
  const k = el("div", "kapi"); const lg = el("div", "vlogo buyuk"); if (V.logo) { const im = el("img"); im.src = V.logo; im.alt = ""; lg.appendChild(im); } else lg.textContent = "T"; k.appendChild(lg);
  k.appendChild(el("h1", null, baslik)); k.appendChild(el("p", null, metin)); if (ek) k.appendChild(ek); app.appendChild(k);
}
function kapaliEkran() {
  if (acik) acik.kapat();
  if (M) masaKalk();
  tamSayfa("Oyunlar şu an kapalı", "Bu mekânda oyun saatleri " + V.ac + " – " + V.kapa + " arası. Açılış saatinde masadaki karta tekrar dokun.");
}
function konumKapisi(durum) {
  const metin = durum === "uzak" ? "Mekânın dışında görünüyorsun. Oyunlar yalnız mekânda oynanır." : durum === "izin" ? "Konum izni verilmedi. Tarayıcının konum iznini açıp tekrar dene." : "Oyunlar bu mekânda oynanır. Mekânda olduğunu doğrulamak için konumunu bir kez kontrol edeceğiz.";
  const b = btn(durum === "bekle" ? "Kontrol ediliyor…" : "Konumumu kontrol et", "", () => konumKontrol());
  b.disabled = durum === "bekle";
  const w = el("div"); w.appendChild(b); w.appendChild(el("p", "note", "Konumun kaydedilmez; yalnız mekâna yakınlığın kontrol edilir."));
  tamSayfa(V.ad || "TapGame", metin, w);
}
function konumKontrol() {
  if (!navigator.geolocation) { konumKapisi("izin"); return; }
  konumKapisi("bekle");
  navigator.geolocation.getCurrentPosition(p => {
    const d = mesafe(p.coords.latitude, p.coords.longitude, V.lat, V.lng);
    if (d <= 1000) { V.konumOk = true; basla2(); } else konumKapisi("uzak");
  }, () => konumKapisi("izin"), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
}

/* ---------------- baslangic ---------------- */
async function mekanYukle() {
  if (!V.kod) return;
  try { FB = await import("./fb.js"); } catch (e) { FB = null; V.hata = true; return; }
  try {
    const d = await FB.kartAl(V.kod);
    if (!d || d.aktif === false || d.mekanDur === true) { V.yok = true; return; }
    V.ad = String(d.mekanAd || d.isletme || "").trim().slice(0, 60);
    V.masaNo = String(d.masa || "").slice(0, 20);
    V.menu = d.menu ? httpsUrl(d.menu) : "";
    V.kapali = Array.isArray(d.oyunkapali) ? d.oyunkapali.filter(x => typeof x === "string") : [];
    const hm = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || "")) ? String(x) : "";
    V.ac = hm(d.saatAc); V.kapa = hm(d.saatKapa);
    V.lat = typeof d.lat === "number" ? d.lat : null; V.lng = typeof d.lng === "number" ? d.lng : null;
    V.konumYok = d.konum === "kapali"; // isletme istediyse panelden konum kontrolu kapatilir
    let lg = d.logo;
    if (typeof lg === "string" && lg[0] === "@") lg = await Promise.race([FB.logoAl((lg.slice(1) || V.kod) + "_logo"), new Promise(r => setTimeout(() => r(""), 3000))]);
    V.logo = (typeof lg === "string" && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(lg)) ? lg : "";
  } catch (e) { V.hata = true; /* kart okunamazsa kapilar denetlenemez: oyun acilmaz */ }
}
function basla2() {
  // Oyunlar yalniz mekanda oynanir: kart kodu, acik saat ve (panelde kapatilmadiysa) mekanin 1 km cevresinde olmak zorunlu.
  if (!V.kod) { tamSayfa("TapGame mekânda oynanır", "Oyunları açmak için mekândaki masa kartına telefonunu dokundur ya da üzerindeki QR kodu okut."); return; }
  if (V.hata) { const b = btn("Tekrar dene", "", () => location.reload()); tamSayfa("Bağlantı kurulamadı", "İnternet bağlantını kontrol edip tekrar dene.", b); return; }
  if (V.yok) { tamSayfa("Bu masa kartı şu an kullanımda değil", "Lütfen mekân çalışanlarına haber ver."); return; }
  if (!acikMi()) { kapaliEkran(); return; }
  if (!V.konumYok && (V.lat == null || V.lng == null)) { tamSayfa("Oyunlar henüz açılmadı", "Bu mekânın oyun ayarları tamamlanmamış. Lütfen mekân çalışanlarına haber ver."); return; }
  if (!V.konumYok && !V.konumOk) { konumKapisi(""); return; }
  ciz();
  const k = qp("k").replace(/\D/g, "").slice(0, 6);
  if (k && !M && V.kod && FB) katilPenceresi(k);
  onYukle();
}
// Tek telefon oyunlari ve icerikleri arka planda indirilir; internet sonradan gitse de acilirlar.
const ICERIKLER = { tabu: "tabu", pantomim: "pantomim", kimbu: "kimbu", bomba: "bomba", emoji: "emoji", kelimle: "kelimle", fal: "fal" };
let onYuklendi = false;
function onYukle() {
  if (onYuklendi) return; onYuklendi = true;
  const kapali = new Set(V.kapali || []);
  const liste = OYUNLAR.filter(o => o.hazir && o.tip === "1" && !kapali.has(o.id));
  let i = 0;
  const sonraki = () => {
    if (i >= liste.length) return;
    const o = liste[i++];
    Promise.allSettled([import("./oyun/" + o.id + ".js?v=1"), ICERIKLER[o.id] ? icerik(ICERIKLER[o.id]) : null]).then(() => setTimeout(sonraki, 150));
  };
  setTimeout(sonraki, 1500);
}
async function basla() {
  const app = $("#app"); app.appendChild(el("div", "yukle", "Yükleniyor…"));
  await mekanYukle();
  if (V.ad) document.title = V.ad + " · TapGame";
  await masaGeriYukle();
  basla2();
  // mekan saati kontrolu
  setInterval(() => { if (V.kod && !V.yok && !acikMi() && !document.querySelector(".kapi")) kapaliEkran(); }, 60000);
}
basla();
