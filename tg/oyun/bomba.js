// Bomba: gorevi yap, telefonu yanindakine ver. Ne zaman patlayacagi belli degil.
import { el, btn, ses, SES, titre, karistir, rnd, icerik } from "../ui.js";
import { seg, ekran, icerikHata, gizlenince } from "./ortak.js";

export default async function (ctx) {
  const kok = ctx.kok;
  ekran(kok, "Yükleniyor…", "");
  let veri; try { veri = await icerik("bomba"); } catch (e) { icerikHata(ctx); return; }
  let mod = "gorev", sure = "orta", tur = 0, aktif = false, tmr = 0, bitisZ = 0, t0 = 0;
  const gorevler = karistir(veri.gorev || []), heceler = karistir(veri.hece || []);
  let gi = 0, hi = 0;
  ctx.cikisiSor(() => aktif);
  const dur = () => { clearTimeout(tmr); aktif = false; };
  ctx.temizle(dur);
  gizlenince(ctx, () => { if (aktif) { dur(); ekran(kok, "Tur durduruldu", "Ekrandan çıkıldığı için bomba etkisiz kaldı. Yeni bir turla devam edin.", [["Yeni tur", turBasla]]); } });

  function ayarEkrani() {
    dur(); kok.textContent = "";
    const e = el("div", "ekr"); e.appendChild(el("h2", null, "Bomba"));
    e.appendChild(el("p", null, "Ekrandaki göreve uygun bir cevap söyle, Verdim'e bas ve telefonu yanındakine uzat. Bomba patladığında telefon kimdeyse o kaybeder."));
    const a = el("div", "ayar");
    a.appendChild(seg("Görev türü", [["gorev", "Bir şey söyle"], ["hece", "Hece"], ["karisik", "Karışık"]], mod, v => mod = v));
    a.appendChild(seg("Fitil", [["kisa", "Kısa"], ["orta", "Orta"], ["uzun", "Uzun"]], sure, v => sure = v));
    e.appendChild(a); e.appendChild(btn("Başla", "block", turBasla)); kok.appendChild(e);
  }
  function gorevAl() {
    const h = mod === "hece" || (mod === "karisik" && rnd(2) === 0);
    if (h && heceler.length) return { ust: "İçinde bu hece geçen bir kelime söyle", soz: heceler[hi++ % heceler.length] };
    return { ust: "Görev", soz: gorevler[gi++ % gorevler.length] };
  }
  let topE, verE, sayE, verildi = 0;
  function turBasla() {
    tur++; aktif = true; verildi = 0; kok.textContent = "";
    const [a, b] = sure === "kisa" ? [12, 25] : sure === "uzun" ? [35, 70] : [20, 45];
    bitisZ = (a + rnd(b - a + 1)) * 1000; t0 = performance.now();
    const g = gorevAl();
    const w = el("div", "bmb");
    w.appendChild(el("p", "mu", g.ust));
    const gE = el("div", "gorev", g.soz); w.appendChild(gE);
    topE = el("div", "top"); topE.appendChild(el("i")); topE.setAttribute("aria-hidden", "true"); w.appendChild(topE);
    sayE = el("p", "mu", "Tur " + tur);
    verE = btn("Söyledim, verdim", "buyuk block", () => { if (!aktif) return; verildi++; sayE.textContent = verildi + " kez el değiştirdi"; SES.dokun(); titre(15); });
    w.appendChild(verE); w.appendChild(sayE);
    kok.appendChild(w);
    tikla();
  }
  function tikla() {
    if (!aktif) return;
    const gecen = performance.now() - t0, kalan = bitisZ - gecen;
    if (kalan <= 0) { patla(); return; }
    const oran = gecen / bitisZ, ara = Math.max(110, 900 - oran * 780);
    ses(oran > .75 ? 980 : 760, .05, "square", .05);
    topE.classList.remove("tik"); void topE.offsetWidth; topE.classList.add("tik");
    tmr = setTimeout(tikla, Math.min(ara, kalan));
  }
  function patla() {
    aktif = false; clearTimeout(tmr);
    ses(70, .9, "sawtooth", .25); setTimeout(() => ses(50, .7, "square", .2), 60); titre([400, 100, 300]);
    kok.textContent = "";
    const p = el("div", "patla");
    p.appendChild(el("p", "buyukyazi", "BUM!"));
    p.appendChild(el("h2", null, "Telefon kimdeyse kaybetti."));
    p.appendChild(el("p", null, verildi ? "Bomba " + verildi + " kez el değiştirdi." : "Bomba ilk elde patladı!"));
    const d = el("div", "dugmeler"); d.appendChild(btn("Ayarlar", "ghost", ayarEkrani)); d.appendChild(btn("Yeni tur", "kemik", turBasla)); p.appendChild(d);
    kok.appendChild(p);
  }
  ayarEkrani();
}
