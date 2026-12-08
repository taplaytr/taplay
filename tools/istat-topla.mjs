// TaPlay gece istatistik gorevi: her kartin gunluk okutma sayilarini istat/ klasorune SIFRELI dosya olarak yazar.
// - Yeni sayilar: sayac projesi (taplay-sayac) gun/{kod}_{gun} belgeleri. Herkese acik "get" kuraliyla okunur; anahtar gerekmez.
// - Eski sayilar: ana projedeki cards/{kod}/gun (ilk calismada hepsi bir kez tasinir; gecis doneminde birkac gun daha okunur).
// - Dosya adi ve sifre kart kodundan turetilir (kart dosyalariyla ayni yontem): kodu bilmeyen dosyayi acamaz.
// - istat/_durum.json herkese acik: kod icermez; yalniz dosya adlari, toplamlar ve son islenen gun.
// Bu betik Firestore'a YAZMAZ.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";
import {anahtar, sifrele, coz} from "./kart-yayin.mjs";

export const SAYAC = {proje: "taplay-sayac", apiKey: "AIzaSyCS3UXr8rJW6FIQqm-Z-LGia4FdgHXHPUA"};
// Gun dizisi sirasi: n, ios, android, diger, en, h00..h23 (29 sayi)
export const ALAN = ["n", "ios", "android", "diger", "en", ...Array.from({length: 24}, (_, h) => "h" + String(h).padStart(2, "0"))];
const KOD = /^[a-z0-9]{2,40}$/, GUN = /^\d{4}-\d{2}-\d{2}$/;
const SAKLA_GUN = 800, ESKI_EK_GUN = 7, EN_FAZLA_GERI = 10;

const sayi = v => (typeof v === "number" && Number.isFinite(v) && v >= 0) ? Math.floor(v) : 0;
export const dizi = d => ALAN.map(k => sayi(d && d[k]));
const bos = a => !a || !a[0];
export function istGun(ms) { // Istanbul takvim gunu
  const p = {}; new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"}).formatToParts(new Date(ms)).forEach(x => p[x.type] = x.value);
  return p.year + "-" + p.month + "-" + p.day;
}
const gEkle = (g, n) => new Date(Date.UTC(+g.slice(0, 4), +g.slice(5, 7) - 1, +g.slice(8, 10)) + n * 864e5).toISOString().slice(0, 10);
const ozet = (key, txt) => crypto.createHmac("sha256", key).update(txt).digest("hex").slice(0, 24);

// db: { kodlar() -> [kod], eskiHepsi(kod) -> [{d, v}], eskiGunler(kod, gunler) -> [{d, v}] }
// sayac(kodGunler: [[kod, gun]]) -> Map("kod_gun" -> veri)
export async function calistir({db, sayac, kok = ".", simdi = Date.now(), log = console.log}) {
  const dir = path.join(kok, "istat"), dpath = path.join(dir, "_durum.json");
  await fs.mkdir(dir, {recursive: true});
  let durum = {v: 1, son: "", ilk: false, sIlk: "", t: {}, h: {}};
  try { durum = Object.assign(durum, JSON.parse(await fs.readFile(dpath, "utf8"))); } catch (e) {}
  const dun = gEkle(istGun(simdi), -1);
  // Islenecek gunler: son islenen gunden sonrasi (en fazla 10 gun geriye), dun dahil
  let bas = durum.son && GUN.test(durum.son) ? gEkle(durum.son, 1) : gEkle(dun, -2);
  if (bas < gEkle(dun, -(EN_FAZLA_GERI - 1))) bas = gEkle(dun, -(EN_FAZLA_GERI - 1));
  const gunler = []; for (let g = bas; g <= dun; g = gEkle(g, 1)) gunler.push(g);
  const eskiOku = !durum.ilk || !durum.sIlk || dun <= gEkle(durum.sIlk, ESKI_EK_GUN);

  const kodlar = (await db.kodlar()).filter(k => KOD.test(k));
  // Sayac projesinden yeni gunler (tek seferde toplu okuma)
  const S = gunler.length ? await sayac(kodlar.flatMap(k => gunler.map(g => [k, g]))) : new Map();
  let yaz = 0, sil = 0, okunan = 0, sIlk = durum.sIlk;
  const yeniT = {}, yeniH = {};
  for (const kod of kodlar) {
    const {id, key} = anahtar(kod);
    let o = {v: 1, e: {}, s: {}};
    try { const x = JSON.parse(coz(key, await fs.readFile(path.join(dir, id + ".json"), "utf8")).toString()); if (x && x.v === 1) o = {v: 1, e: x.e || {}, s: x.s || {}}; } catch (e) {}
    // Eski sistem (ana proje): ilk calismada hepsi, sonra gecis doneminde yalniz islenen gunler
    if (eskiOku) {
      const eski = !durum.ilk ? await db.eskiHepsi(kod) : (gunler.length ? await db.eskiGunler(kod, gunler) : []);
      for (const {d, v} of eski) { if (!GUN.test(d)) continue; const a = dizi(v); if (bos(a)) delete o.e[d]; else o.e[d] = a; okunan++; }
    }
    for (const g of gunler) {
      const v = S.get(kod + "_" + g), a = dizi(v);
      if (bos(a)) delete o.s[g]; else { o.s[g] = a; if (!sIlk || g < sIlk) sIlk = g; }
    }
    // Cok eski gunleri at
    const kes = gEkle(dun, -SAKLA_GUN);
    for (const m of [o.e, o.s]) for (const g of Object.keys(m)) if (!GUN.test(g) || g < kes) delete m[g];
    const t = Object.values(o.s).reduce((a, x) => a + sayi(x[0]), 0);
    if (t) yeniT[id] = t;
    const ic = JSON.stringify({v: 1, e: o.e, s: o.s}), h = ozet(key, ic);
    if (Object.keys(o.e).length || Object.keys(o.s).length) {
      if (durum.h[id] !== h) { await fs.writeFile(path.join(dir, id + ".json"), sifrele(key, Buffer.from(ic))); yaz++; }
      yeniH[id] = h;
    } else if (durum.h[id]) { await fs.rm(path.join(dir, id + ".json"), {force: true}); sil++; }
  }
  // Artik olmayan kartlarin dosyalari
  for (const id of Object.keys(durum.h)) if (!yeniH[id] && /^[0-9a-f]{32}$/.test(id)) { await fs.rm(path.join(dir, id + ".json"), {force: true}); sil++; }
  const yeni = {v: 1, son: gunler.length ? dun : durum.son, ilk: true, sIlk: sIlk || "", t: yeniT, h: yeniH};
  await fs.writeFile(dpath, JSON.stringify(yeni));
  log(`İstatistik: ${gunler.length ? gunler[0] + " – " + dun : "yeni gün yok"} · ${kodlar.length} kart · ${yaz} dosya yazıldı, ${sil} silindi · ${S.size} sayaç kaydı${eskiOku ? " · eski kayıt " + okunan : ""}.`);
  return {gunler, yaz, sil, sayacKayit: S.size};
}

// Sayac projesi: REST batchGet (anahtarsiz; kurallar "get" izni veriyor). Bulunanlar Map olarak doner.
export async function sayacOku(kodGunler, {fetchFn = fetch} = {}) {
  const out = new Map(), kok = `projects/${SAYAC.proje}/databases/(default)/documents/gun/`;
  const url = `https://firestore.googleapis.com/v1/projects/${SAYAC.proje}/databases/(default)/documents:batchGet?key=${SAYAC.apiKey}`;
  for (let i = 0; i < kodGunler.length; i += 100) {
    const parca = kodGunler.slice(i, i + 100);
    const r = await fetchFn(url, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({documents: parca.map(([k, g]) => kok + k + "_" + g)})});
    if (!r.ok) throw new Error("Sayaç projesi okunamadı: HTTP " + r.status);
    for (const x of await r.json()) {
      if (!x.found) continue;
      const ad = x.found.name.split("/").pop(), f = x.found.fields || {}, v = {};
      for (const k of ALAN) { const z = f[k]; if (z && z.integerValue !== undefined) v[k] = Number(z.integerValue); }
      out.set(ad, v);
    }
  }
  return out;
}

// --- GitHub Actions'ta calisinca ---
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {initializeApp, cert} = await import("firebase-admin/app");
  const {getFirestore, FieldPath} = await import("firebase-admin/firestore");
  if (!process.env.FIREBASE_SA) { console.error("FIREBASE_SA bulunamadı (GitHub Secrets)."); process.exit(1); }
  initializeApp({credential: cert(JSON.parse(process.env.FIREBASE_SA))});
  const fdb = getFirestore();
  const db = {
    kodlar: async () => (await fdb.collection("cards").select().get()).docs.map(d => d.id),
    eskiHepsi: async kod => (await fdb.collection("cards").doc(kod).collection("gun").get()).docs.map(d => ({d: d.id, v: d.data()})),
    eskiGunler: async (kod, gunler) => {
      const s = await fdb.collection("cards").doc(kod).collection("gun").where(FieldPath.documentId(), "in", gunler.slice(0, 10)).get();
      return s.docs.map(d => ({d: d.id, v: d.data()}));
    }
  };
  try { await calistir({db, sayac: sayacOku, kok: process.env.KOK || "."}); }
  catch (e) { console.error("İstatistik görevi başarısız:", e && e.message); process.exit(1); }
}
