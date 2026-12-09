// TaPlay QR menü yayini: Firestore'daki menuleri menu/<adres>/ klasorlerine sabit dosya olarak yazar.
// Musteri menuyu actiginda Firebase'e hic gidilmez; menu.js yalniz m.json ve f/ fotograflarini okur.
// Bu betik yalniz OKUR (Firestore'a yazmaz). Hizmet hesabi anahtari GitHub Secrets'ta: FIREBASE_SA.
// Her yazi kisaltilir ve turu kontrol edilir; fotograflar gercekten resim mi diye bakilir; uygunsuz olan atlanir.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

export const ADRES = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const MID = /^[a-z0-9]{8,24}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const RESIM = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;
const FOTO_U = /^u[a-z0-9]{7}$/, FOTO_L = /^l[a-z0-9]{7}$/, FOTO_K = /^k[a-z0-9]{7}$/;
const ETK = ["yeni","sef","aci","vej","vegan"];
const ALJ = ["gluten","sut","yumurta","findik","yerfistigi","susam","soya","balik","kabuklu","hardal","kereviz","sulfit"];
const UZ = {png: "png", jpeg: "jpg", webp: "webp"};
const SINIR = {kat: 40, urun: 100, toplam: 600, sec: 6, foto: 450000};

const ms = t => (t && typeof t.toMillis === "function") ? t.toMillis() : 0;
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, n) : "";
const fiyat = v => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e6) ? Math.round(v * 100) / 100 : null;
const kisa = s => crypto.createHash("sha256").update(s).digest("hex").slice(0, 20);
const kacis = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

// Firestore kaydini musteriye gidecek temiz nesneye cevirir; fotograf kimliklerini ayrica dondurur
export function temizle(d) {
  const fotolar = new Set();
  const R = d.renk || {};
  const o = {v: 1, ad: str(d.ad, 80) || "Menü", alt: str(d.alt, 80), altEn: str(d.altEn, 80),
    renk: {bg: HEX.test(R.bg) ? R.bg : "#15130F", ac: HEX.test(R.ac) ? R.ac : "#F2B53A", tx: HEX.test(R.tx) ? R.tx : "#F6EFE3"},
    logo: "", kapak: "", kat: []};
  if (typeof d.logo === "string" && FOTO_L.test(d.logo)) { o.logo = d.logo; fotolar.add(d.logo); }
  if (typeof d.kapak === "string" && FOTO_K.test(d.kapak)) { o.kapak = d.kapak; fotolar.add(d.kapak); }
  let toplam = 0;
  for (const k of (Array.isArray(d.kat) ? d.kat : []).slice(0, SINIR.kat)) {
    if (!k || typeof k !== "object") continue;
    const ad = str(k.ad, 40); if (!ad) continue;
    const kk = {ad, en: str(k.en, 40), u: []};
    for (const u of (Array.isArray(k.u) ? k.u : []).slice(0, SINIR.urun)) {
      if (!u || typeof u !== "object" || toplam >= SINIR.toplam) continue;
      const uad = str(u.ad, 80); if (!uad) continue;
      const x = {ad: uad};
      const en = str(u.en, 80), ds = str(u.ds, 240), dsEn = str(u.dsEn, 240);
      if (en) x.en = en; if (ds) x.ds = ds; if (dsEn) x.dsEn = dsEn;
      const sec = (Array.isArray(u.sec) ? u.sec : []).slice(0, SINIR.sec)
        .map(s => s && typeof s === "object" ? {a: str(s.a, 30), e: str(s.e, 30), f: fiyat(s.f)} : null)
        .filter(s => s && s.a && s.f !== null).map(s => s.e ? s : {a: s.a, f: s.f});
      if (sec.length >= 2) x.sec = sec;
      else { const f = fiyat(u.f); if (f === null) continue; x.f = f; }
      const etk = [...new Set((Array.isArray(u.etk) ? u.etk : []).filter(e => ETK.includes(e)))]; if (etk.length) x.etk = etk;
      const alj = [...new Set((Array.isArray(u.alj) ? u.alj : []).filter(e => ALJ.includes(e)))]; if (alj.length) x.alj = alj;
      if (Number.isInteger(u.kcal) && u.kcal > 0 && u.kcal <= 20000) x.kcal = u.kcal;
      if (u.yok === true) x.yok = true;
      if (typeof u.foto === "string" && FOTO_U.test(u.foto)) { x.foto = u.foto; fotolar.add(u.foto); }
      kk.u.push(x); toplam++;
    }
    if (kk.u.length) o.kat.push(kk);
  }
  return {o, fotolar: [...fotolar]};
}

// Fotograf gercekten PNG / JPEG / WEBP mi? (veri basligina degil dosyanin ilk baytlarina bakilir)
export function resimCoz(u) {
  if (typeof u !== "string" || u.length > SINIR.foto) return null;
  const m = RESIM.exec(u); if (!m) return null;
  const b = Buffer.from(m[2], "base64");
  const png = b.length > 8 && b.readUInt32BE(0) === 0x89504E47;
  const jpg = b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;
  const webp = b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  const tur = png ? "png" : jpg ? "jpeg" : webp ? "webp" : null;
  if (!tur || tur !== m[1]) return null;
  return {b, uz: UZ[tur]};
}

export function sayfa(o) {
  const ad = kacis(o.ad);
  return `<!DOCTYPE html>
<html lang="tr" class="mnp">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="${o.renk.bg}">
<title>${ad} · Menü</title>
<meta name="description" content="${ad} menüsü">
<link rel="stylesheet" href="/menu/menu.css">
</head>
<body data-tpmenu>
<div id="menu"></div>
<script src="/menu/menu.js"></script>
</body>
</html>
`;
}

export async function calistir(db, {kok = ".", simdi = Date.now(), log = console.log} = {}) {
  const dir = path.join(kok, "menu"), dpath = path.join(dir, "_durum.json");
  await fs.mkdir(dir, {recursive: true});
  let durum = {son: 0, sonS: 0, tam: 0, m: {}};
  try { durum = Object.assign(durum, JSON.parse(await fs.readFile(dpath, "utf8"))); } catch (e) {}
  const tam = !durum.tam || simdi - durum.tam > 23 * 3600e3;
  const M = JSON.parse(JSON.stringify(durum.m || {}));
  let yaz = 0, sil = 0, okuma = 0, foto = 0, degisti = false;
  const klasor = s => path.join(dir, s);
  const kaldir = async mid => { const e = M[mid]; if (e && ADRES.test(e.s)) await fs.rm(klasor(e.s), {recursive: true, force: true}); delete M[mid]; sil++; degisti = true; };

  // 1) Silinen menuler
  let sonS = durum.sonS || 0;
  const sq = tam ? await db.collection("menusil").get() : await db.collection("menusil").where("t", ">", {__ms: sonS}).get();
  okuma += Math.max(1, sq.docs.length);
  for (const s of sq.docs) { sonS = Math.max(sonS, ms(s.data().t)); if (M[s.id]) await kaldir(s.id); }

  // 2) Menuler: tam calismada hepsi, artimlida yalniz "guncel" alani yeni olanlar
  const q = tam ? await db.collection("menu").get() : await db.collection("menu").where("guncel", ">", {__ms: durum.son || 0}).get();
  okuma += Math.max(1, q.docs.length);
  let son = durum.son || 0;
  const gorulen = new Set();
  for (const s of q.docs) {
    const mid = s.id, d = s.data(); son = Math.max(son, ms(d.guncel)); gorulen.add(mid);
    if (!MID.test(mid)) continue;
    const adres = typeof d.adres === "string" ? d.adres : "";
    if (!ADRES.test(adres)) { log(`Atlandı: ${mid} (adres geçersiz)`); continue; }
    const sahibi = Object.keys(M).find(k => k !== mid && M[k].s === adres);
    if (sahibi) { log(`Atlandı: ${mid} (adres başka menüde kullanılıyor)`); continue; }
    const eski = M[mid];
    if (eski && eski.s !== adres) { await fs.rm(klasor(eski.s), {recursive: true, force: true}); delete M[mid]; degisti = true; }
    const {o, fotolar} = temizle(d);
    const kd = klasor(adres), fd = path.join(kd, "f");
    await fs.mkdir(fd, {recursive: true});
    const F = Object.assign({}, (M[mid] && M[mid].f) || {}), yeniF = {};
    const kotuE = new Set((M[mid] && M[mid].x) || []), kotu = []; // resim olmadigi anlasilan fotograflar tekrar okunmaz (yeni yukleme yeni kimlik alir)
    for (const fid of fotolar) {
      if (kotuE.has(fid)) { kotu.push(fid); continue; }
      if (F[fid]) { try { await fs.access(path.join(fd, F[fid])); yeniF[fid] = F[fid]; continue; } catch (e) {} }
      let u = ""; try { const fs2 = await db.collection("menufoto").doc(mid + "_" + fid).get(); okuma++; u = fs2.exists ? fs2.data().u : ""; } catch (e) {}
      const r = resimCoz(u); if (!r) { if (u) kotu.push(fid); continue; }
      const ad = fid + "." + r.uz; await fs.writeFile(path.join(fd, ad), r.b); yeniF[fid] = ad; foto++; degisti = true;
    }
    for (const ad of Object.values(F)) if (!Object.values(yeniF).includes(ad)) { await fs.rm(path.join(fd, ad), {force: true}); degisti = true; }
    const yol = fid => yeniF[fid] ? "f/" + yeniF[fid] : "";
    o.logo = yol(o.logo); o.kapak = yol(o.kapak);
    for (const k of o.kat) for (const u of k.u) { if (u.foto) { const y = yol(u.foto); if (y) u.foto = y; else delete u.foto; } }
    const ic = JSON.stringify(o), h = kisa(ic + "|" + sayfa(o));
    if (!M[mid] || M[mid].h !== h) {
      await fs.writeFile(path.join(kd, "m.json"), ic);
      await fs.writeFile(path.join(kd, "index.html"), sayfa(o));
      yaz++; degisti = true;
    }
    M[mid] = {s: adres, h, f: yeniF}; if (kotu.length) M[mid].x = kotu;
  }
  // 3) Tam calismada: artik Firestore'da olmayan menulerin klasorleri kaldirilir
  if (tam) for (const mid of Object.keys(M)) if (!gorulen.has(mid)) await kaldir(mid);

  const yeni = {son, sonS, tam: tam ? simdi : durum.tam, m: M};
  if (degisti || tam || son !== durum.son || sonS !== durum.sonS) await fs.writeFile(dpath, JSON.stringify(yeni));
  log(`${tam ? "Tam" : "Artımlı"} menü eşitleme: ${yaz} menü yazıldı, ${foto} fotoğraf, ${sil} menü kaldırıldı, yaklaşık ${okuma} okuma.`);
  return {tam, yaz, sil, foto, okuma};
}

// --- GitHub Actions'ta calisinca ---
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {initializeApp, cert} = await import("firebase-admin/app");
  const {getFirestore, Timestamp} = await import("firebase-admin/firestore");
  if (!process.env.FIREBASE_SA) { console.error("FIREBASE_SA bulunamadı (GitHub Secrets)."); process.exit(1); }
  initializeApp({credential: cert(JSON.parse(process.env.FIREBASE_SA))});
  const fdb = getFirestore();
  const db = {collection: ad => {
    const c = fdb.collection(ad);
    return {get: () => c.get(), doc: id => c.doc(id),
      where: (f, op, v) => c.where(f, op, v && v.__ms !== undefined ? Timestamp.fromMillis(v.__ms) : v)};
  }};
  try { await calistir(db, {kok: process.env.KOK || "."}); }
  catch (e) { console.error("Menü eşitleme başarısız:", e && e.message); process.exit(1); }
}
