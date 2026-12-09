// 2048: kaydir, ayni sayilar birlesir. En iyi skor bu telefonda saklanir.
import { el, btn, SES, titre, rnd } from "../ui.js";
import { ekran } from "./ortak.js";

const RENK = { 2: ["#EFE6D2", "#1F1C17"], 4: ["#E6D6B3", "#1F1C17"], 8: ["#E9B872", "#1F1C17"], 16: ["#E39A55", "#fff"], 32: ["#DC7A48", "#fff"], 64: ["#C2353D", "#fff"], 128: ["#D2A84E", "#1F1C17"], 256: ["#C8900F", "#fff"], 512: ["#2F8A5B", "#fff"], 1024: ["#2160B0", "#fff"], 2048: ["#26231E", "#F2C14E"] };
const ENK = "tg_2048";
export default function (ctx) {
  const kok = ctx.kok;
  let G, skor, enIyi = (() => { try { return +(localStorage.getItem(ENK) || 0) || 0; } catch (e) { return 0; } })(), kazandi, bitti, id = 0, oynandi = false;
  ctx.cikisiSor(() => oynandi && !bitti && skor > 0);
  let pano, skE, enE, tas = new Map();
  const yer = i => (3 + i * 24.25) + "%";
  function yeni() {
    G = Array.from({ length: 4 }, () => Array(4).fill(null)); skor = 0; kazandi = false; bitti = false; oynandi = false; tas.clear();
    kok.textContent = "";
    const w = el("div", "k48");
    const ust = el("div", "ust3");
    const a = el("div"); a.appendChild(el("small", null, "Skor")); skE = el("b", null, "0"); a.appendChild(skE); ust.appendChild(a);
    const b = el("div"); b.appendChild(el("small", null, "En iyi")); enE = el("b", null, String(enIyi)); b.appendChild(enE); ust.appendChild(b);
    ust.appendChild(btn("Yeni", "ghost", () => yeni()));
    w.appendChild(ust);
    pano = el("div", "pano"); pano.setAttribute("aria-label", "2048 tahtası. Ok tuşları ya da kaydırma ile oyna."); pano.tabIndex = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const e = el("div", "bos"); e.style.left = yer(c); e.style.top = yer(r); pano.appendChild(e); }
    w.appendChild(pano);
    w.appendChild(el("p", "note", "Parmağını kaydır ya da ok tuşlarını kullan."));
    kok.appendChild(w);
    ekle(); ekle();
  }
  function ekle() {
    const bos = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!G[r][c]) bos.push([r, c]);
    if (!bos.length) return;
    const [r, c] = bos[rnd(bos.length)]; const t = { id: ++id, v: rnd(10) === 0 ? 4 : 2, r, c };
    G[r][c] = t; ciz(t, "yeni");
  }
  function ciz(t, cls) {
    let e = tas.get(t.id);
    if (!e) { e = el("div", "ts"); tas.set(t.id, e); pano.appendChild(e); }
    const [bg, fg] = RENK[t.v] || ["#1F1C17", "#F2C14E"];
    e.textContent = String(t.v); e.style.background = bg; e.style.color = fg; e.style.left = yer(t.c); e.style.top = yer(t.r);
    e.style.fontSize = t.v < 100 ? "clamp(24px,8vw,38px)" : t.v < 1000 ? "clamp(20px,7vw,32px)" : "clamp(16px,5.5vw,26px)";
    if (cls) { e.classList.remove("yeni", "bir"); void e.offsetWidth; e.classList.add(cls); }
  }
  function kaydir(y) { // 0 sol, 1 sag, 2 yukari, 3 asagi
    if (bitti) return;
    let oynadi = false, kaz = 0; const sil = [];
    for (let i = 0; i < 4; i++) {
      const hat = [0, 1, 2, 3].map(j => y < 2 ? [i, y === 0 ? j : 3 - j] : [y === 2 ? j : 3 - j, i]);
      const dolu = hat.map(([r, c]) => G[r][c]).filter(Boolean); const yeniH = [];
      for (let k = 0; k < dolu.length; k++) {
        if (k + 1 < dolu.length && dolu[k].v === dolu[k + 1].v) { const a = dolu[k], b = dolu[k + 1]; a.v *= 2; kaz += a.v; sil.push([b, a]); yeniH.push(a); a.bir = true; k++; }
        else yeniH.push(dolu[k]);
      }
      hat.forEach(([r, c], j) => { const t = yeniH[j] || null; if (G[r][c] !== t) oynadi = true; G[r][c] = t; if (t) { if (t.r !== r || t.c !== c) oynadi = true; t.r = r; t.c = c; } });
    }
    if (!oynadi) return;
    oynandi = true;
    sil.forEach(([b, a]) => { b.r = a.r; b.c = a.c; const e = tas.get(b.id); if (e) { e.style.left = yer(a.c); e.style.top = yer(a.r); e.style.zIndex = "0"; setTimeout(() => { e.remove(); tas.delete(b.id); }, 130); } });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const t = G[r][c]; if (t) { ciz(t, t.bir ? "bir" : null); t.bir = false; } }
    skor += kaz; skE.textContent = String(skor);
    if (skor > enIyi) { enIyi = skor; enE.textContent = String(enIyi); try { localStorage.setItem(ENK, String(enIyi)); } catch (e) {} }
    if (kaz) SES.dokun();
    setTimeout(() => {
      ekle();
      if (!kazandi && G.some(r => r.some(t => t && t.v >= 2048))) { kazandi = true; SES.kazan(); titre([60, 40, 120]); ust("2048!", "Harika! İstersen devam et ve rekorunu büyüt.", "Devam et"); return; }
      if (!hamleVar()) { bitti = true; SES.bitti(); ust("Hamle kalmadı", "Skorun " + skor + (skor >= enIyi && skor > 0 ? ". Yeni rekor!" : "."), "Yeni oyun", yeni); }
    }, 130);
  }
  function ust(b, m, d, f) {
    const o = el("div", "ekr"); o.style.position = "absolute"; o.style.inset = "0"; o.style.background = "rgba(10,44,33,.86)"; o.style.borderRadius = "18px"; o.style.justifyContent = "center"; o.style.margin = "0"; o.style.padding = "16px"; o.style.zIndex = "5";
    o.appendChild(el("h2", null, b)); o.appendChild(el("p", null, m)); o.appendChild(btn(d, "", () => { o.remove(); if (f) f(); }));
    pano.appendChild(o);
  }
  function hamleVar() {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const t = G[r][c]; if (!t) return true; if (c < 3 && G[r][c + 1] && G[r][c + 1].v === t.v) return true; if (r < 3 && G[r + 1][c] && G[r + 1][c].v === t.v) return true; }
    return false;
  }
  const tus = e => { const m = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 }[e.key]; if (m != null) { e.preventDefault(); kaydir(m); } };
  document.addEventListener("keydown", tus); ctx.temizle(() => document.removeEventListener("keydown", tus));
  let sx = 0, sy = 0, sid = null;
  kok.addEventListener("pointerdown", e => { if (!e.target.closest(".pano")) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
  kok.addEventListener("pointerup", e => {
    if (sid !== e.pointerId) return; sid = null;
    const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    kaydir(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : (dy < 0 ? 2 : 3));
  });
  yeni();
}
