// TapGame masa temizligi: 30 dakikadir "buradayiz" sinyali gelmeyen masalari (masa/{kartKodu}_{kod}) siler.
// Uygulama acikken 5 dakikada bir sinyal yazilir; boylece masadan kalkmayi unutanlarin adlari da en gec ~40 dakikada gider.
// Hizmet hesabi anahtari GitHub Secrets'ta: FIREBASE_SA. Kart kodlari ve adlar kayda (log) yazilmaz.
const OMUR = 30 * 60 * 1000;
const ms = t => (t && typeof t.toMillis === "function") ? t.toMillis() : 0;

export function eskiMi(d, simdi) {
  const s = ms(d && d.s);
  return !s || simdi - s > OMUR;
}

async function calis() {
  const {initializeApp, cert} = await import("firebase-admin/app");
  const {getFirestore} = await import("firebase-admin/firestore");
  let app;
  if (process.env.FIREBASE_SA) app = initializeApp({credential: cert(JSON.parse(process.env.FIREBASE_SA))}, "masa-temizle");
  else if (process.env.FIRESTORE_EMULATOR_HOST) app = initializeApp({projectId: "taplay-c75bf"}, "masa-temizle"); // yalniz yerel deneme
  else { console.error("FIREBASE_SA bulunamadı (GitHub Secrets)."); process.exit(1); }
  const db = getFirestore(app);
  const simdi = Date.now();
  const snap = await db.collection("masa").get();
  let silinen = 0;
  for (const d of snap.docs) {
    if (!eskiMi(d.data(), simdi)) continue;
    try { await d.ref.delete(); silinen++; } catch (e) { console.error("Bir masa silinemedi."); }
  }
  console.log("Masa: " + snap.size + " kayıt, " + silinen + " eski masa silindi.");
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) calis().catch(e => { console.error("Masa temizliği başarısız:", e.message); process.exit(1); });
