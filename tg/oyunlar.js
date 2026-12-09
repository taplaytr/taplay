// TapGame oyun listesi. hazir:false olanlar "Yakında" gorunur (2. ve 3. asama).
// renk: tas uzerindeki okey rengi (k kirmizi, m mavi, s sari, y siyah). tip: "h" herkes kendi telefonundan, "1" tek telefon.
export const KAT = { klasik: "Kahvehane klasikleri", grup: "Masada birlikte", ikili: "İki kişilik", tek: "Beklerken", kafe: "Kafe keyfi" };
export const KATP = {
  klasik: "Herkes kendi telefonundan oynar ya da bota karşı.",
  grup: "Parti oyunları. Bazıları tek telefonla, bazıları herkesin telefonuyla.",
  ikili: "Karşılıklı iki kişi.",
  tek: "Sipariş gelene kadar.",
  kafe: "Masaya keyif katan küçük şeyler."
};
const O = (id, ad, renk, kat, kisi, tip, hazir, yeni, adim) => ({ id, ad, renk, kat, kisi, tip, hazir, yeni: !!yeni, adim: adim || [] });
export const OYUNLAR = [
  O("okey", "Okey", "k", "klasik", "2–4", "h", false),
  O("okey101", "101 Okey", "m", "klasik", "2–4", "h", false),
  O("tavla", "Tavla", "y", "klasik", "2", "h", false),
  O("pisti", "Pişti", "k", "klasik", "2–4", "h", false),
  O("batak", "Batak", "m", "klasik", "4", "h", false),
  O("king", "King", "s", "klasik", "4", "h", false, true),
  O("dama", "Türk Daması", "y", "klasik", "2", "h", false),
  O("satranc", "Satranç", "m", "klasik", "2", "h", false, true),

  O("hesap", "Hesap Kimde?", "s", "grup", "2–10", "1", true, true, [
    "Herkes bir parmağını ekrana koyar; her parmağın altında ayrı renkte bir halka çıkar.",
    "Parmaklar sabitlenince 3 saniye geri sayılır. Biri parmağını kaldırır ya da eklerse sayım baştan başlar.",
    "Halkalar söner, bir tek seçilen kalır. İstersen kim başlar ya da iki takıma böl seç."]),
  O("impostor", "İmposter", "k", "grup", "3–20", "h", false),
  O("vampir", "Vampir Köylü", "y", "grup", "5–16", "h", false),
  O("tabu", "Yasak Kelime", "k", "grup", "4+", "1", true, false, [
    "İki takım olun. Sırası gelen takımdan biri telefonu alır ve anlatır.",
    "Kartın üstündeki kelimeyi anlat, ama altındaki yasak kelimeleri ve kelimenin kendisini söyleme.",
    "Takımın bilirse Doğru, yasak kelime söylersen Yasak, geçmek istersen Pas. Süre bitince sıra öbür takıma geçer."]),
  O("pantomim", "Sessiz Sinema", "m", "grup", "4+", "1", true, false, [
    "İki takım olun. Anlatacak kişi telefona bakar, başkasına göstermez.",
    "Hiç konuşmadan, sadece hareketlerle anlat. Ses çıkarmak ve bir şeyi göstermek yasak.",
    "Takımın bilirse Bildi'ye bas. Süre bitince sıra öbür takıma geçer."]),
  O("kimbu", "Alnındaki Ne?", "s", "grup", "2–16", "1", true, false, [
    "Bir kategori seç. Telefonu ekranı dışarı bakacak şekilde alnına koy.",
    "Arkadaşların ekrandakini anlatır; sen tahmin et.",
    "Bildiysen telefonu öne eğ ya da ekranın sağına dokun; geçmek için geriye eğ ya da soluna dokun."]),
  O("ish", "İsim Şehir Hayvan", "m", "grup", "2–12", "h", false),
  O("bilgi", "Bilgi Yarışması", "k", "grup", "2–12", "h", false),
  O("ciz", "Çiz Bil", "s", "grup", "3–10", "h", false, true),
  O("bomba", "Bomba", "k", "grup", "3+", "1", true, false, [
    "Ekranda bir görev çıkar: bir meyve söyle ya da içinde AR geçen bir kelime söyle gibi.",
    "Telefon elindeyken bir cevap söyle ve telefonu yanındakine ver.",
    "Bomba ne zaman patlayacağı belli olmadan patlar. Patladığında telefon kimdeyse o kaybeder."]),
  O("kimdaha", "Kim Daha?", "y", "grup", "3+", "h", false),
  O("ikidogru", "İki Doğru Bir Yalan", "m", "grup", "3–12", "h", false),
  O("kaclira", "Kaç Lira?", "s", "grup", "2–12", "h", false, true),
  O("yuzde", "Yüzde Kaç?", "k", "grup", "2–12", "h", false, true),
  O("ortak", "Ortak Akıl", "m", "grup", "3–12", "h", false, true),
  O("kimyazdi", "Kim Yazdı?", "y", "grup", "3–12", "h", false, true),
  O("kelimeavi", "Kelime Avı", "s", "grup", "2–8", "h", false, true),
  O("ayar", "Ayar", "k", "grup", "3–12", "h", false, true),
  O("emoji", "Emojiden Bil", "m", "grup", "2+", "1", true, true, [
    "Ekranda emojiler çıkar: bir film, dizi, atasözü ya da yer.",
    "Cevabı ilk bilen bağırsın. Telefonu tutan Cevabı göster'e basar.",
    "Doğru bilen kişiye dokunup puanını ver. En çok bilen kazanır."]),

  O("amiral", "Amiral Battı", "m", "ikili", "2", "h", false, true),
  O("dortbagla", "Dörtle", "k", "ikili", "1–2", "1", true, false, [
    "Sırayla bir sütuna taş bırakın; taş en alta düşer.",
    "Yan yana, alt alta ya da çapraz dört taşı ilk dizen kazanır.",
    "Tek başınaysan bota karşı oyna: kolay, orta ya da zor."]),
  O("hizliparmak", "Hızlı Parmak", "s", "ikili", "2–4", "1", true, false, [
    "Telefonu masanın ortasına koyun; herkes kendi köşesine bir parmak hazırlasın.",
    "Ekran renk değiştirip BAS yazınca kendi köşene ilk dokunan puanı alır.",
    "Erken dokunan puan kaybeder. 5 puana ilk ulaşan kazanır."]),

  O("kelimle", "Günün Kelimesi", "y", "tek", "1", "1", true, false, [
    "5 harfli gizli kelimeyi 6 denemede bul.",
    "Yeşil: harf doğru yerde. Sarı: harf kelimede var ama başka yerde. Gri: harf kelimede yok.",
    "Günün kelimesi herkes için aynıdır. İstersen serbest oyunda sınırsız oyna."]),
  O("2048", "2048", "s", "tek", "1", "1", true, false, [
    "Parmağını kaydırarak bütün taşları o yöne it.",
    "Aynı sayılı iki taş çarpışınca birleşir ve toplamları olur.",
    "2048 taşına ulaşmaya çalış. Hamle yeri kalmazsa oyun biter."]),

  O("fal", "Kahve Falı", "k", "kafe", "1+", "1", true, true, [
    "Kahveni bitir, fincanı tabağa kapat ve soğumasını bekle.",
    "Telefonda fincanı aç; fal sana göre okunur.",
    "Tamamen eğlence için. Her açışta başka bir fal çıkar."])
];
