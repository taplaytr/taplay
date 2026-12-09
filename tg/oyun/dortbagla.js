// Dortle: 7x6 tahta, dort tasi dizen kazanir. Iki kisi ya da bota karsi.
import { el, btn, SES, titre, rnd } from "../ui.js";
import { seg, ekran } from "./ortak.js";

const C = 7, R = 6;
export default function (ctx) {
  const kok = ctx.kok;
  let rakip = "bot", zor = "orta", B, sira, bitti, skor = [0, 0], ilk = 0, kilit = false, oynandi = false;
  ctx.cikisiSor(() => oynandi && !bitti);
  let botT = 0; ctx.temizle(() => clearTimeout(botT));

  function ayarEkrani() {
    kok.textContent = ""; skor = [0, 0]; ilk = 0;
    const e = el("div", "ekr"); e.appendChild(el("h2", null, "Dörtle"));
    e.appendChild(el("p", null, "Sırayla taş bırakın. Yan yana, alt alta ya da çapraz dört taşı ilk dizen kazanır."));
    const a = el("div", "ayar");
    const zs = seg("Bot", [["kolay", "Kolay"], ["orta", "Orta"], ["zor", "Zor"]], zor, v => zor = v);
    a.appendChild(seg("Rakip", [["bot", "Bota karşı"], ["iki", "İki kişi"]], rakip, v => { rakip = v; zs.hidden = v !== "bot"; }));
    a.appendChild(zs); zs.hidden = rakip !== "bot";
    e.appendChild(a); e.appendChild(btn("Başla", "block", yeni)); kok.appendChild(e);
  }
  const AD = () => rakip === "bot" ? ["Sen", "Bot"] : ["Kırmızı", "Sarı"];
  let izg, hz, siraE, skE, altE;
  function yeni() {
    B = Array.from({ length: R }, () => Array(C).fill(0)); sira = ilk; bitti = false; kilit = false; oynandi = false;
    kok.textContent = "";
    const w = el("div", "d4");
    skE = el("div", "skor"); w.appendChild(skE);
    siraE = el("div", "sira2"); siraE.setAttribute("aria-live", "polite"); w.appendChild(siraE);
    izg = el("div", "izgara"); izg.setAttribute("role", "grid"); izg.setAttribute("aria-label", "Oyun tahtası");
    hz = [];
    for (let r = 0; r < R; r++) { hz.push([]); for (let c = 0; c < C; c++) { const h = el("div", "hz"); h.dataset.c = String(c); izg.appendChild(h); hz[r].push(h); } }
    izg.addEventListener("click", e => { const h = e.target.closest(".hz"); if (h) insanOyna(+h.dataset.c); });
    w.appendChild(izg);
    const kb = el("div", "sutunlar"); for (let c = 0; c < C; c++) { const b = el("button", null, String(c + 1)); b.type = "button"; b.setAttribute("aria-label", (c + 1) + ". sütuna bırak"); b.onclick = () => insanOyna(c); kb.appendChild(b); }
    w.appendChild(kb);
    altE = el("div", "dugmeler"); w.appendChild(altE);
    kok.appendChild(w); yaz();
    if (rakip === "bot" && sira === 1) botSira();
  }
  function yaz() {
    const ad = AD(); skE.textContent = "";
    [0, 1].forEach(i => { const d = el("div", !bitti && sira === i ? "aktif" : null); d.appendChild(el("small", null, ad[i])); d.appendChild(el("b", null, String(skor[i]))); skE.appendChild(d); });
    if (!bitti) { siraE.textContent = ""; const i = el("i"); i.style.background = sira === 0 ? "#C2353D" : "#C8900F"; siraE.appendChild(i); siraE.appendChild(document.createTextNode(rakip === "bot" ? (sira === 0 ? "Senin sıran" : "Bot düşünüyor…") : ad[sira] + " oynuyor")); }
  }
  const dusur = (b, c) => { for (let r = R - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; };
  function insanOyna(c) { if (bitti || kilit || (rakip === "bot" && sira === 1)) return; oyna(c); }
  function oyna(c) {
    const r = dusur(B, c); if (r < 0) { SES.yanlis(); return; }
    oynandi = true; B[r][c] = sira + 1; hz[r][c].classList.add(sira === 0 ? "k" : "s"); SES.dokun(); titre(10);
    const k = kazanan(B, r, c);
    if (k) { bitti = true; k.forEach(([y, x]) => hz[y][x].classList.add("kaz")); skor[sira]++; son(rakip === "bot" ? (sira === 0 ? "Kazandın!" : "Bot kazandı") : AD()[sira] + " kazandı!", sira === 0 || rakip !== "bot"); return; }
    if (B[0].every(x => x)) { bitti = true; son("Berabere", false); return; }
    sira = 1 - sira; yaz();
    if (rakip === "bot" && sira === 1) botSira();
  }
  function botSira() { kilit = true; botT = setTimeout(() => { kilit = false; if (!bitti) oyna(botSec()); }, 450 + rnd(350)); }
  function son(m, iyi) {
    yaz(); siraE.textContent = m; if (iyi) SES.kazan(); else SES.bitti();
    ilk = 1 - ilk; altE.textContent = "";
    altE.appendChild(btn("Ayarlar", "ghost", ayarEkrani)); altE.appendChild(btn("Yeni el", "", yeni));
  }
  function kazanan(b, r, c) {
    const p = b[r][c];
    for (const [dy, dx] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const L = [[r, c]];
      for (const s of [1, -1]) { let y = r + dy * s, x = c + dx * s; while (y >= 0 && y < R && x >= 0 && x < C && b[y][x] === p) { L.push([y, x]); y += dy * s; x += dx * s; } }
      if (L.length >= 4) return L;
    }
    return null;
  }
  // Bot: alfa-beta arama. Kolay seviyede sik sik rastgele hamle yapar.
  function botSec() {
    const gec = [...Array(C).keys()].filter(c => B[0][c] === 0);
    const derin = zor === "kolay" ? 2 : zor === "orta" ? 4 : 7;
    if (zor === "kolay" && rnd(10) < 4) return gec[rnd(gec.length)];
    const b = B.map(r => r.slice()); const sirali = [3, 2, 4, 1, 5, 0, 6].filter(c => gec.includes(c));
    let en = -Infinity, sec = sirali[0];
    for (const c of sirali) {
      const r = dusur(b, c); b[r][c] = 2;
      const v = kazanan(b, r, c) ? 1e6 : -ara(b, derin - 1, -Infinity, Infinity, 1);
      b[r][c] = 0;
      if (v > en) { en = v; sec = c; }
    }
    return sec;
  }
  function ara(b, d, a, be, oy) { // oy: 1 insan (taş 1), 2 bot
    const p = oy === 1 ? 1 : 2;
    const sirali = [3, 2, 4, 1, 5, 0, 6].filter(c => b[0][c] === 0);
    if (!sirali.length) return 0;
    if (d <= 0) return deger(b, p);
    let en = -Infinity;
    for (const c of sirali) {
      const r = dusur(b, c); b[r][c] = p;
      const v = kazanan(b, r, c) ? 1e5 + d : -ara(b, d - 1, -be, -a, oy === 1 ? 2 : 1);
      b[r][c] = 0;
      if (v > en) en = v; if (en > a) a = en; if (a >= be) break;
    }
    return en;
  }
  function deger(b, p) {
    const q = p === 1 ? 2 : 1; let s = 0;
    for (let r = 0; r < R; r++) if (b[r][3] === p) s += 3; else if (b[r][3] === q) s -= 3;
    const pen = (a, bb, cc, dd) => {
      const w = [a, bb, cc, dd]; const m = w.filter(x => x === p).length, o = w.filter(x => x === q).length, e = w.filter(x => !x).length;
      if (m === 3 && e === 1) return 5; if (m === 2 && e === 2) return 2; if (o === 3 && e === 1) return -4; return 0;
    };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (c + 3 < C) s += pen(b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]);
      if (r + 3 < R) s += pen(b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]);
      if (r + 3 < R && c + 3 < C) s += pen(b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]);
      if (r + 3 < R && c - 3 >= 0) s += pen(b[r][c], b[r + 1][c - 1], b[r + 2][c - 2], b[r + 3][c - 3]);
    }
    return s;
  }
  ayarEkrani();
}
