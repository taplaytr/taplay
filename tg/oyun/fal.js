// Kahve Fali: tamamen eglence. Her acista parcalardan yeni bir fal kurulur.
import { el, svg, btn, ses, SES, titre, sec, karistir, icerik } from "../ui.js";
import { seg, ekran, icerikHata } from "./ortak.js";

function fincan() {
  return svg(170, 170, [
    ["ellipse", { cx: 85, cy: 140, rx: 72, ry: 16, fill: "#CDBF9F" }],
    ["ellipse", { cx: 85, cy: 136, rx: 60, ry: 11, fill: "#EFE6D2" }],
    ["path", { d: "M38 52 Q38 128 85 130 Q132 128 132 52 Z", fill: "#EFE6D2" }],
    ["path", { d: "M44 62 Q46 118 85 121 Q124 118 126 62", fill: "none", stroke: "#C2353D", "stroke-width": "4" }],
    ["path", { d: "M132 70 q24 2 22 24 q-2 18 -26 18", fill: "none", stroke: "#EFE6D2", "stroke-width": "9", "stroke-linecap": "round" }],
    ["ellipse", { cx: 85, cy: 52, rx: 47, ry: 9, fill: "#D9CBAA" }],
    ["path", { d: "M70 36 q-8 -12 2 -22 M86 32 q-8 -12 2 -22 M102 36 q-8 -12 2 -22", fill: "none", stroke: "rgba(239,230,210,.45)", "stroke-width": "3", "stroke-linecap": "round" }]
  ]);
}

export default async function (ctx) {
  const kok = ctx.kok;
  ekran(kok, "Yükleniyor…", "");
  let veri; try { veri = await icerik("fal"); } catch (e) { icerikHata(ctx); return; }
  let konu = "genel", tmr = 0;
  ctx.temizle(() => clearTimeout(tmr));

  function giris() {
    kok.textContent = "";
    const w = el("div", "fal");
    const f = el("div", "fincan kapali"); f.appendChild(fincan()); w.appendChild(f);
    w.appendChild(el("h2", null, "Kahve Falı"));
    w.appendChild(el("p", "mu", "Kahveni bitir, niyet tut, fincanı tabağa kapat. Biraz soğusun, sonra aç."));
    const a = el("div", "ayar"); a.style.width = "100%";
    a.appendChild(seg("Neye bakalım?", [["genel", "Genel"], ["kalp", "Gönül"], ["kismet", "Kısmet"]], konu, v => konu = v));
    w.appendChild(a);
    w.appendChild(btn("Fincanı aç", "block", ac));
    w.appendChild(el("p", "note", "Tamamen eğlence için. Hiçbir bilgin kaydedilmez."));
    kok.appendChild(w);
  }
  function ac() {
    kok.textContent = "";
    const w = el("div", "fal");
    const f = el("div", "fincan kapali"); f.appendChild(fincan()); w.appendChild(f);
    const m = el("p", "mu", "Fincan açılıyor…"); m.setAttribute("aria-live", "polite"); w.appendChild(m);
    kok.appendChild(w);
    const adim = ["Telveye bakılıyor…", "Şekiller seçiliyor…", "Yorumlanıyor…"]; let i = 0;
    const s = () => { if (i < adim.length) { m.textContent = adim[i++]; ses(440 + i * 80, .1, "sine", .06); tmr = setTimeout(s, 900); } else oku(); };
    tmr = setTimeout(s, 700);
  }
  function oku() {
    SES.kazan(); titre(30);
    const semb = karistir(veri.sembol || []).slice(0, 2);
    const parca = [["Fincanın", sec(veri.giris || [""])], ["Gördüklerim", semb.join(" ")]];
    if (konu === "kalp" || konu === "genel") parca.push(["Gönül", sec(veri.kalp || [""])]);
    if (konu === "kismet" || konu === "genel") parca.push(["Kısmet", sec(veri.kismet || [""])]);
    parca.push(["Son söz", sec(veri.kapanis || [""])]);
    kok.textContent = "";
    const w = el("div", "fal");
    w.appendChild(el("h2", null, "Falın çıktı"));
    const k = el("div", "falmetin"); parca.forEach(([b, t]) => { k.appendChild(el("h4", null, b)); k.appendChild(el("p", null, t)); }); w.appendChild(k);
    const d = el("div", "dugmeler"); d.style.width = "100%"; d.appendChild(btn("Kapat", "ghost", ctx.bitir)); d.appendChild(btn("Yeni fal", "", giris)); w.appendChild(d);
    kok.appendChild(w); kok.scrollTop = 0;
  }
  giris();
}
