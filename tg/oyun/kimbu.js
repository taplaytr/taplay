// Alnindaki Ne?: telefon alinda, arkadaslar anlatir. Egme ya da dokunma ile Dogru / Pas.
import { el, btn, SES, titre, karistir, icerik } from "../ui.js";
import { seg, zaman, ekran, icerikHata, gizlenince } from "./ortak.js";

// iPhone ivme degerlerini Android'e (W3C) gore ters isaretle verir; hepsi tek yone cevrilir.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const ISARET = IOS ? -1 : 1;

export default async function (ctx) {
  const kok = ctx.kok;
  ekran(kok, "Yükleniyor…", "");
  let veri; try { veri = await icerik("kimbu"); } catch (e) { icerikHata(ctx); return; }
  const kat = Object.keys(veri);
  let secKat = kat[0], sure = 60, z = null, oyunda = false, egme = false, g0 = null, kilit = false, son = [];
  ctx.cikisiSor(() => oyunda);
  const temizle = () => { if (z) z.durdur(); z = null; window.removeEventListener("devicemotion", hareket); yanBirak(); ctx.tamEkran(false); };
  ctx.temizle(temizle);
  gizlenince(ctx, () => { if (oyunda) bitir(); });

  // Telefon alinda yatay durur. Donme kilidi acik olsa da yazi, telefonun yatirildigi yone cevrilir.
  let yon = 0, yanAcik = false; // 0: cevirme yok, 90: saat yonunde, -90: tersine
  function yonUygula() {
    if (!alan) return;
    const dikey = window.innerWidth < window.innerHeight;
    const y = dikey ? (yon || 90) : 0;
    alan.classList.toggle("yr", y === 90); alan.classList.toggle("yl", y === -90); alan.dataset.yon = String(y);
  }
  function yonOku(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0) || 9.8; const gx = ISARET * a.x / g;
    if (Math.abs(gx) > 0.55) { const y = gx > 0 ? 90 : -90; if (y !== yon) { yon = y; yonUygula(); } }
  }
  function yanKilit() {
    // Android: tam ekran + yatay kilit. iPhone desteklemez; orada yazi cevrilerek cozulur.
    try {
      const d = document.documentElement;
      const p = (!document.fullscreenElement && d.requestFullscreen) ? d.requestFullscreen({ navigationUI: "hide" }) : Promise.resolve();
      p.then(() => screen.orientation && screen.orientation.lock ? screen.orientation.lock("landscape") : null).catch(() => {});
    } catch (e) { /* desteklenmiyor */ }
  }
  function yanAc() {
    if (yanAcik) return; yanAcik = true;
    window.addEventListener("devicemotion", yonOku); window.addEventListener("resize", yonUygula);
  }
  function yanBirak() {
    window.removeEventListener("devicemotion", yonOku); window.removeEventListener("resize", yonUygula); yanAcik = false;
    try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* yok */ }
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } catch (e) { /* yok */ }
  }

  function ayarEkrani() {
    oyunda = false; temizle(); kok.textContent = "";
    const e = el("div", "ekr"); e.appendChild(el("h2", null, "Alnındaki Ne?"));
    e.appendChild(el("p", null, "Telefonu ekranı dışarı bakacak şekilde alnına koy. Arkadaşların anlatsın, sen bil."));
    const a = el("div", "ayar");
    const kh = el("div"); kh.appendChild(el("h4", null, "Kategori")); const c = el("div", "cips");
    kat.forEach(k => { const b = el("button", null, k); b.type = "button"; b.setAttribute("aria-pressed", String(k === secKat)); b.onclick = () => { secKat = k; c.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.textContent === k))); SES.dokun(); }; c.appendChild(b); });
    kh.appendChild(c); a.appendChild(kh);
    a.appendChild(seg("Süre", [[45, "45 sn"], [60, "60 sn"], [90, "90 sn"]], sure, v => sure = v));
    e.appendChild(a);
    e.appendChild(btn("Başla", "block", hazirla));
    e.appendChild(el("p", "note", "Bildiysen telefonu öne eğ ya da ekranın sağına dokun. Geçmek için geriye eğ ya da soluna dokun."));
    const app = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    if (IOS && !app) e.appendChild(el("p", "note", "İpucu: Safari’de Paylaş → Ana Ekrana Ekle yaparsan oyun adres çubuğu olmadan tam ekran açılır."));
    kok.appendChild(e);
  }

  async function hazirla() {
    // iPhone'da hareket izni bir dokunuşla istenir
    yanKilit();
    egme = false;
    try {
      if (typeof DeviceMotionEvent !== "undefined") {
        if (typeof DeviceMotionEvent.requestPermission === "function") egme = (await DeviceMotionEvent.requestPermission()) === "granted";
        else egme = matchMedia("(pointer:coarse)").matches;
      }
    } catch (e) { egme = false; }
    geriSay();
  }

  let alan, sozE, ustE;
  function geriSay() {
    oyunda = true; ctx.tamEkran(true); kok.textContent = "";
    alan = el("div", "alin"); ustE = el("div", "ust2"); sozE = el("div", "soz"); const ip = el("div", "ipucu", egme ? "Öne eğ: doğru · Geriye eğ: pas · Dokunarak da olur" : "Sağa dokun: doğru · Sola dokun: pas");
    alan.appendChild(ustE); alan.appendChild(sozE); alan.appendChild(ip); kok.appendChild(alan);
    yonUygula(); if (egme) yanAc(); else window.addEventListener("resize", yonUygula);
    let n = 3; sozE.textContent = "Alnına koy"; ustE.textContent = secKat;
    const t = setInterval(() => {
      if (!oyunda) { clearInterval(t); return; }
      if (n > 0) { sozE.textContent = String(n); SES.tik(); titre(20); n--; return; }
      clearInterval(t); basla();
    }, 900);
    ctx.temizle(() => clearInterval(t));
  }

  let deste, di;
  function basla() {
    deste = karistir(veri[secKat] || []); di = 0; son = []; g0 = null; kilit = false;
    yeniKart();
    z = zaman(sure, k => { ustE.textContent = k + " sn"; if (k <= 5 && k > 0 && k !== basla.s) { basla.s = k; SES.tik(); } }, bitir); z.basla();
    if (egme) window.addEventListener("devicemotion", hareket);
    alan.onpointerdown = e => {
      if (!z) return; const r = alan.getBoundingClientRect(); const y = Number(alan.dataset.yon || 0);
      // Yazi cevrildiyse "sag", ekranda alt (90) ya da ust (-90) taraftir.
      const sag = y === 90 ? e.clientY - r.top > r.height / 2 : y === -90 ? e.clientY - r.top < r.height / 2 : e.clientX - r.left > r.width / 2;
      karar(sag ? "d" : "p");
    };
  }
  function yeniKart() { alan.classList.remove("dogru", "pas"); sozE.textContent = deste.length ? deste[di % deste.length] : "—"; }
  function karar(t) {
    if (!z || kilit) return; kilit = true;
    son.push([deste[di % deste.length], t]); di++;
    alan.classList.add(t === "d" ? "dogru" : "pas"); sozE.textContent = t === "d" ? "Doğru!" : "Pas";
    if (t === "d") { SES.dogru(); titre(40); } else { SES.pas(); titre([30, 30, 30]); }
    setTimeout(() => { if (!z) return; yeniKart(); setTimeout(() => { kilit = false; }, 250); }, 650);
  }
  // Yercekimi ekseninin ekrana dik bileseni (z) degisince egme algilanir.
  let notr = true;
  function hareket(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.z == null) return;
    const g = Math.hypot(a.x || 0, a.y || 0, a.z || 0) || 9.8; const zz = ISARET * a.z / g;
    if (g0 === null) { g0 = zz; return; }
    const d = zz - g0;
    if (notr && !kilit) { if (d < -0.6) { notr = false; karar("d"); } else if (d > 0.6) { notr = false; karar("p"); } }
    else if (Math.abs(d) < 0.25) notr = true;
  }
  function bitir() {
    if (!oyunda) return; oyunda = false;
    if (z) z.durdur(); z = null; window.removeEventListener("devicemotion", hareket); yanBirak(); ctx.tamEkran(false);
    SES.bitti(); titre([200, 80, 200]);
    const d = son.filter(s => s[1] === "d").length;
    kok.textContent = ""; const e = el("div", "ekr");
    e.appendChild(el("p", "buyukyazi", String(d))); e.appendChild(el("h2", null, "doğru bildin"));
    if (son.length) { const ul = el("ul", "liste"); son.forEach(([s, t]) => { const li = el("li"); li.appendChild(el("span", null, s)); li.appendChild(el("i", t, t === "d" ? "Doğru" : "Pas")); ul.appendChild(li); }); e.appendChild(ul); }
    const b = el("div", "dugmeler"); b.appendChild(btn("Kategori değiştir", "ghost", ayarEkrani)); b.appendChild(btn("Tekrar oyna", "", hazirla)); e.appendChild(b);
    kok.appendChild(e);
  }
  ayarEkrani();
}
