// TapGame ortak araclar. Kullanici verisi her zaman textContent ile basilir (innerHTML yok).
export const $ = s => document.querySelector(s);
export function el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
const NS = "http://www.w3.org/2000/svg";
export function svg(w, h, parts) {
  const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 " + w + " " + h); s.setAttribute("aria-hidden", "true");
  parts.forEach(p => { const e = document.createElementNS(NS, p[0]); for (const k in p[1]) e.setAttribute(k, p[1][k]); s.appendChild(e); });
  return s;
}
export function btn(txt, cls, fn) { const b = el("button", "btn" + (cls ? " " + cls : ""), txt); b.type = "button"; if (fn) b.onclick = fn; return b; }

let toastT = 0;
export function toast(m) {
  const o = document.querySelector(".toast"); if (o) o.remove(); clearTimeout(toastT);
  const t = el("div", "toast", m); t.setAttribute("role", "status"); document.body.appendChild(t); toastT = setTimeout(() => t.remove(), 2400);
}

// Alttan acilan pencere. build(govde, kapat) ; kapatinca onClose cagrilir.
export function sheet(build, opt) {
  opt = opt || {};
  const sh = el("div", "sh"); const d = el("div", "shin"); d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); sh.appendChild(d);
  let kapandi = false;
  const kapat = () => { if (kapandi) return; kapandi = true; sh.remove(); document.removeEventListener("keydown", esc); if (opt.onClose) opt.onClose(); };
  const esc = e => { if (e.key === "Escape" && !opt.zorunlu) kapat(); };
  if (!opt.zorunlu) sh.addEventListener("click", e => { if (e.target === sh) kapat(); });
  document.addEventListener("keydown", esc);
  build(d, kapat); document.body.appendChild(sh);
  setTimeout(() => { const f = d.querySelector("input,button"); if (f && f.tagName === "INPUT") f.focus(); }, 260);
  return kapat;
}
export function onay(baslik, metin, evet, fn) {
  sheet((d, kapat) => {
    d.appendChild(el("h3", null, baslik)); if (metin) d.appendChild(el("p", "mu", metin));
    const r = el("div", "row"); r.appendChild(btn("Vazgeç", "ghost", kapat)); r.appendChild(btn(evet, "", () => { kapat(); fn(); })); d.appendChild(r);
  });
}

// Ses ve titresim
export const AYAR = { ses: (() => { try { return localStorage.getItem("tg_ses") !== "0"; } catch (e) { return true; } })() };
export function sesAyarla(v) { AYAR.ses = v; try { localStorage.setItem("tg_ses", v ? "1" : "0"); } catch (e) {} }
let AC = null;
export function ses(f, sure, tip, vol) {
  if (!AYAR.ses) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(); o.type = tip || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(vol || .12, AC.currentTime); g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + sure);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + sure);
  } catch (e) {}
}
export const SES = {
  tik: () => ses(660, .08, "sine", .1),
  dokun: () => ses(520, .05, "triangle", .07),
  dogru: () => { ses(660, .12, "triangle"); setTimeout(() => ses(880, .18, "triangle"), 90); },
  yanlis: () => ses(180, .25, "sawtooth", .08),
  pas: () => ses(330, .1, "triangle", .08),
  kazan: () => { ses(523, .15, "triangle"); setTimeout(() => ses(659, .15, "triangle"), 140); setTimeout(() => ses(784, .4, "triangle"), 280); },
  bitti: () => { ses(440, .2, "square", .06); setTimeout(() => ses(330, .35, "square", .06), 180); }
};
export function titre(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

// Guvenli rastgele
export function rnd(n) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
export function karistir(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function sec(a) { return a[rnd(a.length)]; }

// Ekran kararmasin
let wl = null;
export async function uyaniKal(on) {
  try {
    if (on) { if (!wl && navigator.wakeLock) { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => { wl = null; }); } }
    else if (wl) { await wl.release(); wl = null; }
  } catch (e) { wl = null; }
}

// Icerik dosyalari (tg/icerik/*.json) bir kez yuklenir
const ICERIK = {};
export function icerik(ad) {
  if (!/^[a-z0-9]+$/.test(ad)) return Promise.reject(new Error("ad"));
  if (!ICERIK[ad]) ICERIK[ad] = fetch(new URL("./icerik/" + ad + ".json?v=1", import.meta.url)).then(r => { if (!r.ok) throw new Error("yok"); return r.json(); }).catch(e => { delete ICERIK[ad]; throw e; });
  return ICERIK[ad];
}

// Sayac (zamanlayici): her karede kalan saniyeyi verir; durdur() doner
export function sayac(sn, her, bitis) {
  const t0 = performance.now(); let son = -1, raf = 0, dur = false;
  const f = () => { if (dur) return; const k = Math.max(0, sn - (performance.now() - t0) / 1000); const s = Math.ceil(k); if (s !== son) { son = s; her(s, k); } else her(null, k); if (k <= 0) { bitis(); return; } raf = requestAnimationFrame(f); };
  raf = requestAnimationFrame(f);
  return () => { dur = true; cancelAnimationFrame(raf); };
}
export const ADMAX = 16;
// Adda yalniz harf, rakam, bosluk ve . ' - _ kalir (Firestore kurali da ayni kalibi ister)
export function adTemizle(s) { return [...String(s || "").normalize("NFC").replace(/[^\p{L}\p{N} .'_-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, ADMAX).join("").trim(); }
const KABA = /(^|[^a-zçğıöşü])(amk|aq|oç|o\.ç|sik|s1k|piç|yarrak|yarak|orospu|göt|got|pezevenk|ibne|kahpe|sürtük|amcık|amına|siktir)/i;
export function adKontrol(a, mevcut) {
  if (a.length < 2) return "Ad en az 2 harf olsun.";
  if (KABA.test(a)) return "Bu adı kullanamazsın, başka bir ad yaz.";
  const k = a.toLocaleLowerCase("tr");
  if ((mevcut || []).some(x => x.toLocaleLowerCase("tr") === k)) return "Bu ad masada var, başka bir ad yaz.";
  return "";
}
