// Hesap Kimde? Parmaklar ekrana, biri secilir. Tek telefon, internetsiz.
import { el, svg, btn, ses, titre, rnd } from "../ui.js";

const RENK = ["#E5484D", "#3D8BFD", "#F2B705", "#EFE6D2", "#2FBF71", "#A970FF", "#FF8A3D", "#22C3D6", "#F25CA2", "#9BD13B"];
const ACIK = ["#EFE6D2", "#F2B705", "#9BD13B", "#22C3D6"];

export default function (ctx) {
  ctx.tamEkran(true);
  let mod = "hesap", renkSira = 0, durum = "bekle", tmr = 0, t0 = 0, raf = 0, sonTik = -1;
  const P = new Map();
  const hk = el("div", "hk"); hk.setAttribute("aria-label", "Parmak alanı");
  const seg = el("div", "seg hseg");
  [["hesap", "Hesap kimde?"], ["basla", "Kim başlar?"], ["takim", "İki takım"]].forEach(([k, a]) => {
    const b = el("button", null, a); b.type = "button"; b.dataset.k = k;
    b.onclick = e => { e.stopPropagation(); if (durum === "bitti") sifirla(); mod = k; seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.k === mod))); yaz(); };
    seg.appendChild(b);
  });
  seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.k === mod)));
  const msg = el("div", "msg"); msg.setAttribute("aria-live", "polite"); const mb = el("b"), ms = el("span"); msg.appendChild(mb); msg.appendChild(ms);
  const fare = !matchMedia("(pointer:coarse)").matches;
  const ip = el("div", "ipucu", fare ? "Bilgisayarda: tıklayarak parmak ekle, halkaya tıklayıp kaldır." : "En fazla 10 parmak. Telefonu masaya düz koyun.");
  const son = el("div", "son");
  hk.appendChild(seg); hk.appendChild(msg); hk.appendChild(ip); hk.appendChild(son);
  ctx.kok.appendChild(hk);

  function yaz() {
    if (durum === "bitti") return;
    const n = P.size; msg.style.opacity = "1";
    if (n === 0) { mb.textContent = mod === "hesap" ? "Hesap kimde?" : mod === "basla" ? "Kim başlıyor?" : "Takımları kur"; ms.textContent = "Herkes bir parmağını ekrana koysun."; }
    else if (n === 1) { mb.textContent = "Bir kişi daha"; ms.textContent = mod === "takim" ? "Takım için en az iki parmak gerekli." : "En az iki parmak gerekli."; }
    else { mb.textContent = ""; ms.textContent = ""; }
  }
  function ekle(id, x, y) {
    if (durum === "bitti" || P.size >= 10) return;
    const c = RENK[renkSira++ % RENK.length];
    const d = el("div", "dot"); d.style.setProperty("--c", c); d.style.left = x + "px"; d.style.top = y + "px";
    const s = svg(128, 128, [["circle", { cx: 64, cy: 64, r: 60, "stroke-dasharray": "377", "stroke-dashoffset": "377" }]]); d.appendChild(s);
    hk.appendChild(d); P.set(id, { x, y, c, d, ring: s.firstChild });
    ses(520 + P.size * 60, .09, "triangle", .08); titre(12); degisti();
  }
  function tasi(id, x, y) { const p = P.get(id); if (!p || durum === "bitti") return; p.x = x; p.y = y; p.d.style.left = x + "px"; p.d.style.top = y + "px"; }
  function sil(id) { const p = P.get(id); if (!p || durum === "bitti") return; p.d.remove(); P.delete(id); degisti(); }
  function degisti() {
    msg.classList.remove("ust"); clearTimeout(tmr); cancelAnimationFrame(raf); durum = "bekle";
    P.forEach(p => p.ring.setAttribute("stroke-dashoffset", "377")); yaz();
    if (P.size >= 2) tmr = setTimeout(() => { durum = "say"; t0 = performance.now(); sonTik = -1; dongu(); }, 700);
  }
  function dongu() {
    const e = (performance.now() - t0) / 3000, k = Math.min(1, e);
    P.forEach(p => p.ring.setAttribute("stroke-dashoffset", String(377 * (1 - k))));
    const tik = Math.floor(e * 3);
    if (tik !== sonTik && tik < 3) { sonTik = tik; ses(660 + tik * 110, .12, "sine", .13); titre(25); mb.textContent = String(3 - tik); ms.textContent = "Kimse parmağını kaldırmasın"; msg.classList.add("ust"); }
    if (k >= 1) { sec(); return; }
    raf = requestAnimationFrame(dongu);
  }
  function sec() {
    durum = "bitti"; msg.style.opacity = "0"; const arr = [...P.values()];
    if (mod === "takim") {
      const idx = arr.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = rnd(i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      idx.forEach((ix, i) => { const p = arr[ix]; p.d.style.setProperty("--c", i % 2 === 0 ? "#D2A84E" : "#C2353D"); p.d.classList.add("win"); });
      ses(440, .25, "triangle"); setTimeout(() => ses(660, .35, "triangle"), 180); titre([40, 60, 40]);
      sonuc("Takımlar hazır", "Sarı takım " + Math.ceil(arr.length / 2) + " kişi, kırmızı takım " + Math.floor(arr.length / 2) + " kişi.");
      return;
    }
    const w = arr[rnd(arr.length)];
    arr.forEach(p => { if (p !== w) p.d.classList.add("out"); }); w.d.classList.add("win");
    const r = hk.getBoundingClientRect();
    const f = el("div", "fill"); const R2 = Math.hypot(Math.max(w.x, r.width - w.x), Math.max(w.y, r.height - w.y)) * 2.1;
    f.style.width = f.style.height = R2 + "px"; f.style.left = (w.x - R2 / 2) + "px"; f.style.top = (w.y - R2 / 2) + "px"; f.style.background = w.c; f.style.opacity = ".92";
    hk.appendChild(f); requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = "scale(1)"; }));
    ses(392, .18, "triangle"); setTimeout(() => ses(523, .18, "triangle"), 150); setTimeout(() => ses(784, .5, "triangle"), 300); titre([60, 40, 120]);
    const koyu = ACIK.includes(w.c);
    setTimeout(() => sonuc(mod === "hesap" ? "Hesap sende!" : "Sen başlıyorsun!", mod === "hesap" ? "Afiyet olsun, masa sana teşekkür ediyor." : "İyi oyunlar.", koyu), 650);
  }
  function sonuc(b, s, koyu) {
    msg.classList.remove("ust"); msg.style.opacity = "1"; mb.textContent = b; ms.textContent = s; msg.style.zIndex = "6";
    msg.style.color = koyu ? "#1F1C17" : ""; ms.style.color = koyu ? "rgba(31,28,23,.72)" : "";
    ip.hidden = true; son.textContent = "";
    son.appendChild(btn("Tekrar", "", e => { e.stopPropagation(); sifirla(); }));
  }
  function sifirla() {
    P.forEach(p => p.d.remove()); P.clear(); hk.querySelectorAll(".fill").forEach(f => f.remove());
    renkSira = 0; durum = "bekle"; msg.style.zIndex = ""; msg.style.color = ""; ms.style.color = ""; ip.hidden = false; son.textContent = ""; yaz();
  }
  const ustte = e => e.target.closest && (e.target.closest(".hseg") || e.target.closest(".son"));
  const yer = e => { const r = hk.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  hk.addEventListener("pointerdown", e => {
    if (ustte(e)) return;
    const [x, y] = yer(e);
    if (e.pointerType === "mouse") {
      if (durum === "bitti") return;
      const hit = [...P.entries()].find(([, p]) => Math.hypot(p.x - x, p.y - y) < 52);
      if (hit) { sil(hit[0]); return; }
      ekle("m" + performance.now(), x, y); return;
    }
    e.preventDefault(); ekle(e.pointerId, x, y);
  });
  hk.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") { const [x, y] = yer(e); tasi(e.pointerId, x, y); } });
  const kalkti = e => { if (e.pointerType !== "mouse") sil(e.pointerId); };
  hk.addEventListener("pointerup", kalkti); hk.addEventListener("pointercancel", kalkti);
  hk.addEventListener("contextmenu", e => e.preventDefault());
  ctx.temizle(() => { clearTimeout(tmr); cancelAnimationFrame(raf); });
  yaz();
}
