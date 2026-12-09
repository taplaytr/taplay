// TapGame Firebase baglantisi. Firebase'e dokunan tek dosya.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, onSnapshot, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const app = initializeApp({ apiKey: "AIzaSyBBv49ONX6jrE2Q98VuAGWoQmrJ0748Z9Y", authDomain: "taplay-c75bf.firebaseapp.com", projectId: "taplay-c75bf", appId: "1:53700546921:web:9f7eac1035557387a26df8" }, "tapgame");
const db = getFirestore(app);
const ms = t => (t && typeof t.toMillis === "function") ? t.toMillis() : 0;

export async function kartAl(c) { const s = await getDoc(doc(db, "cards", c)); return s.exists() ? s.data() : null; }
export async function logoAl(fid) { try { const s = await getDoc(doc(db, "files", fid)); return s.exists() ? s.data().u : ""; } catch (e) { return ""; } }

// Masa: masa/{kartKodu}_{6 haneli kod} = { o: "pid:Ad|pid:Ad", s: son hareket, b: kurulus }
const duz = d => d ? { o: d.o, s: ms(d.s), b: ms(d.b) } : null;
export async function masaAl(id) { const s = await getDoc(doc(db, "masa", id)); return s.exists() ? duz(s.data()) : null; }
export function masaDinle(id, cb, hata) {
  return onSnapshot(doc(db, "masa", id), s => cb(s.exists() ? duz(s.data()) : null), e => { if (hata) hata(e); });
}
// fn(mevcut|null) -> {o,yeni} yaz | null sil | undefined dokunma. Sonucu (fn donusu) verir.
export async function masaYaz(id, fn) {
  const ref = doc(db, "masa", id);
  return runTransaction(db, async tx => {
    const s = await tx.get(ref); const ham = s.exists() ? s.data() : null;
    const r = fn(duz(ham));
    if (r === undefined) return r;
    if (r === null) { if (ham) tx.delete(ref); return r; }
    tx.set(ref, { o: r.o, s: serverTimestamp(), b: ham ? ham.b : serverTimestamp() });
    return r;
  });
}
