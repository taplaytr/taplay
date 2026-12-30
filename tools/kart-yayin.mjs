// TaPlay kart yayini: Firestore'daki kartlari sifreli dosyalar olarak kart/ klasorune yazar.
// Musteri karta dokundugunda k.html bu dosyayi okur; Firebase'e okutma basina okuma gitmez.
// Dosya adi ve sifre anahtari kart kodundan PBKDF2 ile turetilir: kodu bilmeyen dosyayi acamaz.
// Bu betik yalniz OKUR (Firestore'a yazmaz). Hizmet hesabi anahtari GitHub Secrets'ta: FIREBASE_SA.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

export const TUZ = "taplay-kart-v1", TUR = 100000, SURUM = 2;
// k.html'in kullandigi alanlar. Sahip e-postalari (sh, sahipler), sayaclar ve zamanlar ASLA dosyaya girmez.
// IBAN, alici adi (ad) ve banka da girmez: kod kirma ile toplu sizinti olmasin diye k.html bunlari Firebase'den okur.
// Kartta IBAN varsa dosyaya yalniz "ib": true isareti konur.
export const ALAN = ["aktif","tur","git","isletme","slogan","insta","tiktok","whatsapp","randevu","wakanal","tel",
  "google","harita","web","menu","trip","hotels","trendyol","pdfn","vcard","tema","light","logo",
  "hascover","hasfoto","hidetp","hideig","nofoot","unvan","firma","eposta","tel2","tel3","linkedin","xhesap",
  "youtube","adres","kvtema","sp"];
const KOD = /^[a-z0-9]{2,40}$/;
const RESIM = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export function anahtar(kod) {
  const b = crypto.pbkdf2Sync(kod, TUZ, TUR, 48, "sha256");
  return {id: b.subarray(0, 16).toString("hex"), key: Buffer.from(b.subarray(16, 48))};
}
export function sifrele(key, buf) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const d = Buffer.concat([c.update(buf), c.final(), c.getAuthTag()]);
  return JSON.stringify({v: 1, iv: iv.toString("base64"), d: d.toString("base64")});
}
export function coz(key, txt) { // test ve dogrulama icin
  const o = JSON.parse(txt), iv = Buffer.from(o.iv, "base64"), d = Buffer.from(o.d, "base64");
  const c = crypto.createDecipheriv("aes-256-gcm", key, iv); c.setAuthTag(d.subarray(d.length - 16));
  return Buffer.concat([c.update(d.subarray(0, d.length - 16)), c.final()]);
}
const ozet = (key, ...parca) => { const h = crypto.createHmac("sha256", key); parca.forEach(p => h.update(p)); return h.digest("hex").slice(0, 24); };
const ms = t => (t && typeof t.toMillis === "function") ? t.toMillis() : 0;

// TapGame (tur "oyun") kartlarinin oyun sayfasinin kullandigi alanlar: tapgame.html Firebase'e hic gitmez.
export const OYUN_ALAN = ["mekanAd","masa","saatAc","saatKapa","konum","lat","lng","mekanDur","masaPasif"];
function alanlar(d) {
  const o = {};
  const ekle = k => {
    const v = d[k];
    if (typeof v === "string") { if (v !== "") o[k] = v.slice(0, 300000); }
    else if (typeof v === "boolean") o[k] = v;
    else if (typeof v === "number" && Number.isFinite(v)) o[k] = v;
  };
  ALAN.forEach(ekle);
  if (d.tur === "oyun") {
    OYUN_ALAN.forEach(ekle);
    ["mekanAd","masa","saatAc","saatKapa","konum"].forEach(k => { if (typeof o[k] === "string") o[k] = o[k].slice(0, 80); });
    if (Array.isArray(d.oyunkapali)) o.oyunkapali = d.oyunkapali.filter(x => typeof x === "string" && /^[a-z0-9]{1,20}$/.test(x)).slice(0, 60);
  }
  if (typeof d.iban === "string" && d.iban.trim() !== "") o.ib = true;
  return o;
}
async function dosyaU(db, fid) {
  try { const s = await db.collection("files").doc(fid).get(); const u = s.exists ? s.data().u : ""; return typeof u === "string" && RESIM.test(u) ? u : ""; }
  catch (e) { return ""; }
}
async function paket(db, kod, d) {
  if (d.aktif === false) return {o: {aktif: false}, pdf: null};
  const o = alanlar(d);
  if (typeof o.logo === "string" && o.logo[0] === "@") { const u = await dosyaU(db, (o.logo.slice(1) || kod) + "_logo"); if (u) o.logo = u; else delete o.logo; }
  else if (typeof o.logo === "string" && !RESIM.test(o.logo)) delete o.logo;
  if (d.hascover) { const u = await dosyaU(db, kod + "_cover"); if (u) o._cover = u; }
  if (d.hasfoto) { const u = await dosyaU(db, kod + "_foto"); if (u) o._foto = u; }
  let pdf = null;
  const n = Number.isInteger(d.pdfn) ? Math.min(Math.max(d.pdfn, 0), 10) : 0;
  if (n > 0) {
    const ps = await Promise.all(Array.from({length: n}, (_, i) => db.collection("files").doc(kod + "_" + i).get()));
    const parts = [];
    for (const p of ps) { const b = p.exists ? p.data().b : null; if (!b) { parts.length = 0; break; } parts.push(Buffer.from(typeof b.toUint8Array === "function" ? b.toUint8Array() : b)); }
    if (parts.length === n) pdf = Buffer.concat(parts); else o.pdfn = 0; // eksik parca: PDF dugmesi gizlenir, Firebase'e geri donulmez
  }
  return {o, pdf};
}

export async function calistir(db, {kok = ".", test = [], simdi = Date.now(), log = console.log} = {}) {
  const dir = path.join(kok, "kart"), dpath = path.join(dir, "_durum.json");
  await fs.mkdir(dir, {recursive: true});
  let durum = {son: 0, sonS: 0, tam: 0, k: {}};
  try { durum = Object.assign(durum, JSON.parse(await fs.readFile(dpath, "utf8"))); } catch (e) {}
  const hepsi = !test.length || test.includes("hepsi");
  const izinli = kod => KOD.test(kod) && (hepsi || test.includes(kod));
  // SURUM degisince (dosyaya yeni alan eklenince) bir kez tum kartlar bastan yazilir.
  const tam = !durum.tam || simdi - durum.tam > 23 * 3600e3 || durum.v !== SURUM;
  let yaz = 0, sil = 0, okuma = 0, degisti = false;
  const yeniK = tam ? {} : Object.assign({}, durum.k);
  const yazDosya = async (ad, icerik) => { await fs.writeFile(path.join(dir, ad), icerik); };
  const silDosya = async ad => { try { await fs.unlink(path.join(dir, ad)); } catch (e) {} };

  // 1) Silinen kartlar (artimli calismada): dosyasini kaldir
  let sonS = durum.sonS || 0;
  if (!tam) {
    const q = await db.collection("silinen").where("t", ">", {__ms: durum.sonS || 0}).get(); okuma += Math.max(1, q.docs.length);
    for (const s of q.docs) {
      sonS = Math.max(sonS, ms(s.data().t)); const kod = s.id;
      if (!KOD.test(kod)) continue;
      const {id} = anahtar(kod);
      if (yeniK[id]) { await silDosya(id + ".json"); await silDosya(id + ".pdf.json"); delete yeniK[id]; sil++; degisti = true; }
    }
  }
  // 2) Kartlar: tam calismada hepsi, artimlida yalniz "guncel" alani son calismadan yeni olanlar
  const q = tam ? await db.collection("cards").get() : await db.collection("cards").where("guncel", ">", {__ms: durum.son}).get();
  okuma += Math.max(1, q.docs.length);
  let son = durum.son || 0;
  for (const s of q.docs) {
    const kod = s.id, d = s.data(); son = Math.max(son, ms(d.guncel));
    if (!izinli(kod)) continue;
    const {id, key} = anahtar(kod);
    const dOz = ozet(key, JSON.stringify(alanlar(d)), String(ms(d.guncel)));
    const eski = durum.k[id];
    if (tam && eski && eski.d === dOz && durum.v === SURUM) { yeniK[id] = eski; continue; } // degismemis: dosyalari yeniden okuma
    const {o, pdf} = await paket(db, kod, d);
    const ic = Buffer.from(JSON.stringify(o)), oz = ozet(key, ic, pdf || "");
    if (!eski || eski.h !== oz) {
      await yazDosya(id + ".json", sifrele(key, ic));
      if (pdf) await yazDosya(id + ".pdf.json", sifrele(key, pdf)); else await silDosya(id + ".pdf.json");
      yaz++; degisti = true;
    }
    yeniK[id] = {d: dOz, h: oz};
  }
  // 3) Tam calismada: artik olmayan / izin listesinden cikan kartlarin dosyalarini sil
  if (tam) {
    for (const id of Object.keys(durum.k)) if (!yeniK[id]) { await silDosya(id + ".json"); await silDosya(id + ".pdf.json"); sil++; degisti = true; }
    const t = await db.collection("silinen").get().catch(() => ({docs: []})); okuma += Math.max(1, t.docs.length);
    for (const x of t.docs) sonS = Math.max(sonS, ms(x.data().t));
  }
  // Herkese acik isaret: tum kartlar yayinda mi? (k.html olmayan kodlar icin Firebase'e sormaz)
  const hz = JSON.stringify({tam: hepsi}), hp = path.join(dir, "hazir.json");
  let hzEski = ""; try { hzEski = await fs.readFile(hp, "utf8"); } catch (e) {}
  if (hzEski !== hz) { await fs.writeFile(hp, hz); degisti = true; }
  const yeniDurum = {v: SURUM, son, sonS, tam: tam ? simdi : durum.tam, k: yeniK};
  if (degisti || tam || son !== durum.son || sonS !== durum.sonS || durum.v !== SURUM) await fs.writeFile(dpath, JSON.stringify(yeniDurum));
  log(`${tam ? "Tam" : "Artımlı"} eşitleme: ${yaz} kart yazıldı, ${sil} kart silindi, yaklaşık ${okuma} okuma.`);
  return {tam, yaz, sil, okuma};
}

// --- GitHub Actions'ta calisinca ---
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {initializeApp, cert} = await import("firebase-admin/app");
  const {getFirestore, Timestamp} = await import("firebase-admin/firestore");
  if (!process.env.FIREBASE_SA) { console.error("FIREBASE_SA bulunamadı (GitHub Secrets)."); process.exit(1); }
  initializeApp({credential: cert(JSON.parse(process.env.FIREBASE_SA))});
  const fdb = getFirestore();
  // {__ms} isaretini gercek Timestamp'e ceviren ince sarmalayici
  const db = {collection: ad => {
    const c = fdb.collection(ad);
    return {get: () => c.get(), doc: id => c.doc(id),
      where: (f, op, v) => c.where(f, op, v && v.__ms !== undefined ? Timestamp.fromMillis(v.__ms) : v)};
  }};
  const test = (process.env.KART_TEST || "").toLowerCase().split(/[\s,;]+/).map(s => s.replace(/[^a-z0-9]/g, "")).filter(Boolean);
  try { await calistir(db, {kok: process.env.KOK || ".", test}); }
  catch (e) { console.error("Eşitleme başarısız:", e && e.message); process.exit(1); }
}
