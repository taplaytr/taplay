// Gunun Kelimesi: 5 harfli kelimeyi 6 denemede bul. Gunun kelimesi herkes icin ayni.
import { el, btn, SES, titre, toast, rnd, icerik } from "../ui.js";
import { seg, ekran, icerikHata } from "./ortak.js";

const KLAVYE = [["E", "R", "T", "Y", "U", "I", "O", "P", "Ğ", "Ü"], ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ş", "İ"], ["⏎", "Z", "C", "V", "B", "N", "M", "Ö", "Ç", "⌫"]];
const HARF = new Set(KLAVYE.flat().filter(h => h.length === 1 && h !== "⏎" && h !== "⌫"));
const ANAHTAR = "tg_kl";
const oku = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { return {}; } };
const kaydet = v => { try { localStorage.setItem(ANAHTAR, JSON.stringify(v)); } catch (e) {} };
function bugun() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y, m, d] = p.split("-").map(Number); return { tarih: p, no: Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(2026, 11, 1)) / 864e5) };
}
export function puanla(tahmin, cevap) {
  const t = [...tahmin], c = [...cevap], r = Array(5).fill("g"), kalan = {};
  for (let i = 0; i < 5; i++) { if (t[i] === c[i]) r[i] = "y"; else kalan[c[i]] = (kalan[c[i]] || 0) + 1; }
  for (let i = 0; i < 5; i++) { if (r[i] !== "y" && kalan[t[i]]) { r[i] = "s"; kalan[t[i]]--; } }
  return r;
}

export default async function (ctx) {
  const kok = ctx.kok;
  ekran(kok, "Yükleniyor…", "");
  let veri; try { veri = await icerik("kelimle"); } catch (e) { icerikHata(ctx); return; }
  const CEV = veri.c || []; const GEC = new Set(); for (let i = 0; i + 5 <= (veri.g || "").length; i += 5) GEC.add(veri.g.slice(i, i + 5)); CEV.forEach(w => GEC.add(w));
  let mod = "gun", cevap, tahmin, yazilan, bitti, gunNo, tarih;
  const tusa = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") { e.preventDefault(); bas("⏎"); return; }
    if (e.key === "Backspace") { e.preventDefault(); bas("⌫"); return; }
    if (e.key && e.key.length === 1) { const h = e.key.toLocaleUpperCase("tr"); if (HARF.has(h)) bas(h); }
  };
  document.addEventListener("keydown", tusa); ctx.temizle(() => document.removeEventListener("keydown", tusa));
  ctx.cikisiSor(() => false);

  function basla(m) {
    mod = m; const b = bugun(); gunNo = b.no; tarih = b.tarih;
    const kayit = oku();
    if (mod === "gun") {
      cevap = CEV[((gunNo % CEV.length) + CEV.length) % CEV.length];
      const g = kayit.gun && kayit.gun.tarih === tarih ? kayit.gun : { tarih, t: [], bitti: false, kaz: false };
      tahmin = g.t.slice(); bitti = g.bitti;
    } else { cevap = CEV[rnd(CEV.length)]; tahmin = []; bitti = false; }
    yazilan = ""; ciz();
    if (bitti) setTimeout(() => sonuc(tahmin[tahmin.length - 1] === cevap), 500);
  }
  let tablo, tus = {}, msgE;
  function ciz() {
    kok.textContent = "";
    const w = el("div", "kl");
    const ust = el("div", "seg"); ust.setAttribute("role", "group");
    [["gun", "Günün kelimesi"], ["serbest", "Serbest oyun"]].forEach(([v, a]) => { const b = el("button", null, a); b.type = "button"; b.setAttribute("aria-pressed", String(mod === v)); b.onclick = () => { if (mod !== v) basla(v); }; ust.appendChild(b); });
    w.appendChild(ust);
    msgE = el("div", "mu"); msgE.setAttribute("aria-live", "polite"); msgE.style.textAlign = "center"; msgE.style.minHeight = "20px"; msgE.style.fontSize = "14px";
    msgE.textContent = mod === "gun" ? "Bugünün kelimesi · #" + (gunNo + 1) : "Serbest oyun: sınırsız yeni kelime";
    w.appendChild(msgE);
    tablo = el("div", "tablo"); tablo.setAttribute("aria-label", "Tahmin tablosu");
    for (let r = 0; r < 6; r++) { const s = el("div", "sat"); for (let c = 0; c < 5; c++) s.appendChild(el("div", "hc")); tablo.appendChild(s); }
    w.appendChild(tablo);
    const kv = el("div", "klv"); tus = {};
    KLAVYE.forEach(sat => { const d = el("div"); sat.forEach(h => { const b = el("button", h.length > 1 || h === "⏎" || h === "⌫" ? "genis" : null, h === "⏎" ? "Gir" : h === "⌫" ? "Sil" : h); b.type = "button"; if (h === "⌫") b.setAttribute("aria-label", "Harf sil"); if (h === "⏎") b.setAttribute("aria-label", "Tahmini gönder"); b.onclick = () => bas(h); d.appendChild(b); tus[h] = b; }); kv.appendChild(d); });
    w.appendChild(kv);
    kok.appendChild(w);
    tahmin.forEach((t, i) => satirBoya(i, t, false));
    satirYaz();
  }
  function satirYaz() {
    const r = tahmin.length; if (r >= 6) return;
    const hc = tablo.children[r].children; const h = [...yazilan];
    for (let c = 0; c < 5; c++) { hc[c].textContent = h[c] || ""; hc[c].classList.toggle("dolu", !!h[c]); }
  }
  const SIRA = { g: 1, s: 2, y: 3 };
  function satirBoya(i, t, anim) {
    const p = puanla(t, cevap), hc = tablo.children[i].children, h = [...t];
    for (let c = 0; c < 5; c++) {
      const k = hc[c]; k.textContent = h[c];
      const f = () => { k.className = "hc h" + p[c]; const b = tus[h[c]]; if (b) { const o = b.dataset.d; if (!o || SIRA[p[c]] > SIRA[o]) { b.dataset.d = p[c]; b.className = (b.classList.contains("genis") ? "genis " : "") + "h" + p[c]; } } };
      if (anim) { k.style.animationDelay = (c * 0.18) + "s"; setTimeout(f, c * 180); } else f();
    }
  }
  function bas(h) {
    if (bitti) return;
    if (h === "⌫") { yazilan = [...yazilan].slice(0, -1).join(""); satirYaz(); return; }
    if (h === "⏎") { gonder(); return; }
    if ([...yazilan].length >= 5) return;
    yazilan += h; SES.dokun(); satirYaz();
  }
  function salla(m) { const s = tablo.children[tahmin.length]; s.classList.remove("sallan"); void s.offsetWidth; s.classList.add("sallan"); toast(m); SES.yanlis(); titre(60); }
  function gonder() {
    if ([...yazilan].length < 5) { salla("Kelime 5 harf olmalı."); return; }
    if (!GEC.has(yazilan)) { salla("Bu kelime listemizde yok."); return; }
    tahmin.push(yazilan); const i = tahmin.length - 1; satirBoya(i, yazilan, true); const t = yazilan; yazilan = "";
    const kaz = t === cevap; if (kaz || tahmin.length >= 6) bitti = true;
    if (mod === "gun") gunKaydet(kaz);
    if (bitti) setTimeout(() => sonuc(kaz), 1300); else { SES.tik(); }
  }
  function gunKaydet(kaz) {
    const k = oku(); const ilkBitis = bitti && !(k.gun && k.gun.tarih === tarih && k.gun.bitti);
    k.gun = { tarih, t: tahmin.slice(), bitti, kaz };
    if (ilkBitis) {
      const s = k.ist || { oyn: 0, kaz: 0, seri: 0, en: 0, son: -9, d: [0, 0, 0, 0, 0, 0] };
      s.oyn++; if (kaz) { s.kaz++; s.seri = s.son === gunNo - 1 ? s.seri + 1 : 1; s.son = gunNo; s.en = Math.max(s.en, s.seri); s.d[tahmin.length - 1]++; } else { s.seri = 0; s.son = -9; }
      k.ist = s;
    }
    kaydet(k);
  }
  function sonuc(kaz) {
    if (kaz) SES.kazan(); else SES.bitti();
    const s = oku().ist;
    const st = el("div", "skor");
    if (mod === "gun" && s) [["Oynanan", s.oyn], ["Kazanma", s.oyn ? Math.round(100 * s.kaz / s.oyn) + "%" : "0%"], ["Seri", s.seri], ["En iyi", s.en]].forEach(([a, b]) => { const d = el("div"); d.appendChild(el("small", null, a)); d.appendChild(el("b", null, String(b))); st.appendChild(d); });
    const dug = [];
    if (mod === "gun") dug.push(["Sonucu kopyala", paylas, "ghost"]);
    dug.push([mod === "gun" ? "Serbest oyna" : "Yeni kelime", () => basla("serbest")]);
    const e = ekran(kok, kaz ? (tahmin.length === 1 ? "İnanılmaz!" : tahmin.length <= 3 ? "Harika!" : "Bildin!") : "Bu sefer olmadı", "Kelime: " + cevap + (kaz ? " · " + tahmin.length + ". denemede" : ""), dug, mod === "gun" && s ? st : null);
    if (mod === "gun") e.appendChild(el("p", "note", "Yeni kelime yarın sabah. Geri dönmek için yukarıdan Günün kelimesi'ne dokun."));
    const geri = btn("Tabloya dön", "ghost block", ciz); geri.style.marginTop = "6px"; e.appendChild(geri);
  }
  async function paylas() {
    const r = tahmin.map(t => puanla(t, cevap).map(x => x === "y" ? "🟩" : x === "s" ? "🟨" : "⬛").join("")).join("\n");
    const m = "TapGame Günün Kelimesi #" + (gunNo + 1) + " " + (tahmin[tahmin.length - 1] === cevap ? tahmin.length : "X") + "/6\n" + r;
    try { await navigator.clipboard.writeText(m); toast("Sonuç kopyalandı."); } catch (e) { toast("Kopyalanamadı."); }
  }
  basla("gun");
}
