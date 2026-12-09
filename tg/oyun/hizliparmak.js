// Hizli Parmak: telefon masanin ortasinda, BAS yazinca kendi kosesine ilk dokunan puan alir.
import { el, btn, ses, SES, titre, rnd } from "../ui.js";
import { seg, ekran } from "./ortak.js";

const RENK = [["#C2353D", "Kırmızı"], ["#2160B0", "Mavi"], ["#C8900F", "Sarı"], ["#2F8A5B", "Yeşil"]];
export default function (ctx) {
  const kok = ctx.kok;
  let n = 2, hedef = 5, P, durum = "yok", tmr = 0, oynuyor = false;
  ctx.cikisiSor(() => oynuyor);
  ctx.temizle(() => { clearTimeout(tmr); ctx.tamEkran(false); });

  function ayarEkrani() {
    oynuyor = false; clearTimeout(tmr); ctx.tamEkran(false); kok.textContent = "";
    const e = el("div", "ekr"); e.appendChild(el("h2", null, "Hızlı Parmak"));
    e.appendChild(el("p", null, "Telefonu masanın ortasına düz koyun. Herkes kendi rengine bir parmak hazırlasın. Ekranda BAS yazınca ilk dokunan puanı alır, erken dokunan bir puan kaybeder."));
    const a = el("div", "ayar");
    a.appendChild(seg("Kaç kişi?", [[2, "2"], [3, "3"], [4, "4"]], n, v => n = v));
    a.appendChild(seg("Kaç puana?", [[3, "3"], [5, "5"], [7, "7"]], hedef, v => hedef = v));
    e.appendChild(a); e.appendChild(btn("Başla", "block", basla)); kok.appendChild(e);
  }
  let alan, orta, Z;
  function basla() {
    oynuyor = true; ctx.tamEkran(true); kok.textContent = "";
    P = RENK.slice(0, n).map(([r, a]) => ({ r, a, puan: 0 }));
    alan = el("div", "hp");
    alan.style.gridTemplateColumns = n === 2 ? "1fr" : "1fr 1fr"; alan.style.gridTemplateRows = "1fr 1fr";
    Z = P.map((p, i) => {
      const b = el("button"); b.type = "button"; b.style.background = p.r; b.setAttribute("aria-label", p.a + " oyuncu");
      if (n === 3 && i === 2) b.style.gridColumn = "1 / span 2";
      if (i < (n === 2 ? 1 : 2)) b.classList.add("ters");
      const pb = el("b", null, "0"); b.appendChild(pb); b.appendChild(el("small", null, p.a));
      b.addEventListener("pointerdown", e => { e.preventDefault(); dokun(i); });
      alan.appendChild(b); return { b, pb };
    });
    orta = el("div", "orta"); orta.setAttribute("aria-live", "assertive"); alan.appendChild(orta);
    alan.addEventListener("contextmenu", e => e.preventDefault());
    kok.appendChild(alan); tur();
  }
  function tur() {
    durum = "hazir"; orta.classList.remove("bas"); orta.textContent = "Hazır…";
    Z.forEach(z => z.b.style.filter = "");
    tmr = setTimeout(() => {
      durum = "bekle"; orta.textContent = "Bekle…";
      tmr = setTimeout(() => { durum = "bas"; orta.classList.add("bas"); orta.textContent = "BAS!"; ses(880, .15, "square", .1); titre(50); }, 1200 + rnd(3800));
    }, 900);
  }
  function dokun(i) {
    if (durum === "bekle" || durum === "hazir") {
      if (durum === "hazir") return;
      clearTimeout(tmr); durum = "ara"; P[i].puan = Math.max(0, P[i].puan - 1); Z[i].pb.textContent = String(P[i].puan);
      orta.classList.remove("bas"); orta.textContent = P[i].a + " erken bastı! −1";
      Z[i].b.style.filter = "grayscale(1) brightness(.6)"; SES.yanlis(); titre([80, 40, 80]);
      tmr = setTimeout(tur, 1500); return;
    }
    if (durum !== "bas") return;
    durum = "ara"; P[i].puan++; Z[i].pb.textContent = String(P[i].puan);
    Z.forEach((z, j) => { if (j !== i) z.b.style.filter = "brightness(.45)"; });
    orta.classList.remove("bas"); SES.dogru(); titre(30);
    if (P[i].puan >= hedef) { orta.textContent = P[i].a + " kazandı!"; SES.kazan(); oynuyor = false; tmr = setTimeout(sonEkran, 1400); return; }
    orta.textContent = P[i].a + " +1"; tmr = setTimeout(tur, 1300);
  }
  function sonEkran() {
    ctx.tamEkran(false);
    const s = P.slice().sort((a, b) => b.puan - a.puan);
    const ust = el("ol", "sira"); s.forEach((p, k) => { const li = el("li"); li.appendChild(el("em", null, String(k + 1))); const sp = el("span", null, p.a); sp.style.color = p.r; li.appendChild(sp); li.appendChild(el("b", null, p.puan + " puan")); ust.appendChild(li); });
    const e = ekran(kok, s[0].a + " kazandı!", "", [["Ayarlar", ayarEkrani, "ghost"], ["Tekrar oyna", basla]]);
    e.insertBefore(ust, e.lastChild);
  }
  ayarEkrani();
}
