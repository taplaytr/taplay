// TaPlay QR menü: müşteri sayfası. Firebase'e hiç bağlanmaz; yalnız aynı klasördeki m.json ve f/ fotoğraflarını okur.
// Panel de önizleme için aynı çizimi kullanır (window.TPMenu.render). Tüm yazılar textContent ile basılır.
(function(){
"use strict";
const ETK={yeni:["Yeni","New"],sef:["Şefin önerisi","Chef's pick"],aci:["Acı","Spicy"],vej:["Vejetaryen","Vegetarian"],vegan:["Vegan","Vegan"]};
const ALJ={gluten:["Gluten","Gluten"],sut:["Süt","Milk"],yumurta:["Yumurta","Egg"],findik:["Kabuklu yemiş","Tree nuts"],yerfistigi:["Yer fıstığı","Peanut"],susam:["Susam","Sesame"],soya:["Soya","Soy"],balik:["Balık","Fish"],kabuklu:["Kabuklu deniz ürünü","Shellfish"],hardal:["Hardal","Mustard"],kereviz:["Kereviz","Celery"],sulfit:["Sülfit","Sulphites"]};
const T={tr:{ara:"Menüde ara",yok:"Bugün yok",bos:"Aradığın ürün bulunamadı.",al:"Alerjenler",kcal:"kcal",kdv:"Fiyatlara KDV dahildir.",tp:"TaPlay ile hazırlandı",den:"’den",from:"",kapat:"Kapat",kat:"Kategoriler",dil:"Dil"},
 en:{ara:"Search the menu",yok:"Not available today",bos:"No matching items.",al:"Allergens",kcal:"kcal",kdv:"Prices include VAT.",tp:"Made with TaPlay",den:"",from:"from",kapat:"Close",kat:"Categories",dil:"Language"}};
const HEX=/^#[0-9a-fA-F]{6}$/;
const DATA_IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const REL_IMG=/^f\/[a-z0-9]{8}\.(webp|jpg|png)$/;
const str=(v,n)=>typeof v==="string"?v.slice(0,n||300):"";
const num=v=>typeof v==="number"&&isFinite(v)&&v>=0?v:null;
function el(t,cls,txt){const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function fmt(n){return new Intl.NumberFormat("tr-TR",{maximumFractionDigits:2}).format(n)+" ₺"}
function lum(h){const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
function defSrc(ref){return typeof ref==="string"&&(REL_IMG.test(ref)||DATA_IMG.test(ref))?ref:""}

function render(root,M,opt){
 opt=opt||{};const src=opt.src||defSrc;root.textContent="";
 let lang=opt.lang||"tr";
 const m=el("div","tpm"+(opt.inPhone?" inph":""));
 const R=M&&M.renk||{};const bg=HEX.test(R.bg)?R.bg:"#15130F",ac=HEX.test(R.ac)?R.ac:"#F2B53A",tx=HEX.test(R.tx)?R.tx:"#F6EFE3";
 m.style.setProperty("--m-bg",bg);m.style.setProperty("--m-ac",ac);m.style.setProperty("--m-tx",tx);m.style.setProperty("--m-on",lum(ac)>.45?"#111111":"#FFFFFF");
 if(opt.page){document.documentElement.style.background=bg;document.body.style.background=bg}
 root.appendChild(m);
 const scroller=opt.scroller||window;
 function img(ref,alt){const s=src(ref);if(!s)return null;const i=document.createElement("img");i.src=s;i.alt=alt||"";i.loading="lazy";i.decoding="async";return i}
 function draw(){
  m.textContent="";const t=T[lang];const L=(a,b)=>lang==="en"&&b?b:a;
  const kat=Array.isArray(M.kat)?M.kat:[];
  const kimg=img(M.kapak,"");const cv=el("div","cv"+(kimg?"":" yok"));if(kimg)cv.appendChild(kimg);m.appendChild(cv);
  const hasEn=kat.some(k=>str(k.en)||(Array.isArray(k.u)&&k.u.some(u=>str(u.en))));
  if(hasEn){const lg=el("div","lg");lg.setAttribute("role","group");lg.setAttribute("aria-label",t.dil);[["tr","TR"],["en","EN"]].forEach(([k,x])=>{const b=el("button",null,x);b.type="button";b.lang=k;b.setAttribute("aria-pressed",String(lang===k));b.onclick=()=>{lang=k;if(opt.onLang)opt.onLang(k);draw()};lg.appendChild(b)});m.appendChild(lg)}
  const hd=el("div","tpmhd");const li=img(M.logo,str(M.ad,80));if(li){const lo=el("div","lo");lo.appendChild(li);hd.appendChild(lo)}
  const ht=el("div");ht.appendChild(el("h1",null,str(M.ad,80)));const alt=L(str(M.alt,80),str(M.altEn,80));if(alt)ht.appendChild(el("p",null,alt));hd.appendChild(ht);m.appendChild(hd);
  const sr=el("label","sr");const sv=document.createElementNS("http://www.w3.org/2000/svg","svg");sv.setAttribute("viewBox","0 0 24 24");sv.setAttribute("fill","none");sv.setAttribute("stroke","currentColor");sv.setAttribute("stroke-width","2");sv.setAttribute("stroke-linecap","round");sv.setAttribute("aria-hidden","true");
  const c1=document.createElementNS("http://www.w3.org/2000/svg","circle");c1.setAttribute("cx","11");c1.setAttribute("cy","11");c1.setAttribute("r","7");const p1=document.createElementNS("http://www.w3.org/2000/svg","path");p1.setAttribute("d","m20 20-3.5-3.5");sv.appendChild(c1);sv.appendChild(p1);sr.appendChild(sv);
  const si=el("input");si.type="search";si.placeholder=t.ara;si.setAttribute("aria-label",t.ara);si.autocomplete="off";sr.appendChild(si);m.appendChild(sr);
  const ct=el("nav","tpmcat");ct.setAttribute("aria-label",t.kat);const cw=el("div");ct.appendChild(cw);m.appendChild(ct);
  const body=el("div");m.appendChild(body);
  const ft=el("div","ft");ft.appendChild(el("div",null,t.kdv));const fd=el("div");fd.style.marginTop="4px";fd.appendChild(el("b",null,t.tp));ft.appendChild(fd);m.appendChild(ft);
  const sh=el("div","sh");sh.setAttribute("role","dialog");sh.setAttribute("aria-modal","true");m.appendChild(sh);
  const kapat=()=>{sh.classList.remove("on")};sh.onclick=e=>{if(e.target===sh)kapat()};
  sh.addEventListener("keydown",e=>{if(e.key==="Escape")kapat()});
  function price(u){const p=el("span","pv");const sec=Array.isArray(u.sec)?u.sec.filter(s=>s&&num(s.f)!=null):[];
   if(sec.length){const mn=Math.min(...sec.map(s=>s.f));if(t.from)p.appendChild(el("small",null,t.from));p.appendChild(document.createTextNode(fmt(mn)+t.den))}
   else if(num(u.f)!=null)p.textContent=fmt(u.f);return p}
  function detail(u){sh.textContent="";const pn=el("div","pn");const nm=L(str(u.ad,80),str(u.en,80));
   const x=el("button","x","×");x.type="button";x.setAttribute("aria-label",t.kapat);x.onclick=kapat;
   const fi=img(u.foto,nm);if(fi){const bi=el("div","bi");bi.appendChild(fi);bi.appendChild(x);pn.appendChild(bi)}else{x.className="x nb";pn.appendChild(x)}
   const bd=el("div","bd");bd.appendChild(el("h3",null,nm));const d=L(str(u.ds,240),str(u.dsEn,240));if(d)bd.appendChild(el("p","ds",d));
   const tg=el("div","tgs");if(u.yok)tg.appendChild(el("span","ys",t.yok));(Array.isArray(u.etk)?u.etk:[]).forEach(e=>{if(ETK[e])tg.appendChild(el("span","tg",L(ETK[e][0],ETK[e][1])))});if(num(u.kcal))tg.appendChild(el("span","tg k",u.kcal+" "+t.kcal));if(tg.children.length)bd.appendChild(tg);
   const sec=Array.isArray(u.sec)?u.sec.filter(s=>s&&num(s.f)!=null):[];
   if(sec.length){const op=el("div","op");sec.forEach(s=>{const r=el("div");r.appendChild(el("span",null,L(str(s.a,30),str(s.e,30))));r.appendChild(el("span","pv",fmt(s.f)));op.appendChild(r)});bd.appendChild(op)}
   else{const p=el("div","one");p.appendChild(price(u));bd.appendChild(p)}
   const alj=(Array.isArray(u.alj)?u.alj:[]).filter(a=>ALJ[a]);if(alj.length){bd.appendChild(el("div","lb",t.al));const al=el("div","al");alj.forEach(a=>al.appendChild(el("span","tg k",L(ALJ[a][0],ALJ[a][1]))));bd.appendChild(al)}
   pn.appendChild(bd);sh.appendChild(pn);requestAnimationFrame(()=>{sh.classList.add("on");x.focus({preventScroll:true})})}
  function list(q){body.textContent="";cw.textContent="";const secs=[];q=(q||"").trim().toLocaleLowerCase("tr");
   kat.forEach((k,ki)=>{const us=(Array.isArray(k.u)?k.u:[]).filter(u=>u&&str(u.ad));const items=us.filter(u=>!q||[u.ad,u.en,u.ds,u.dsEn].map(x=>str(x,240)).join(" ").toLocaleLowerCase("tr").includes(q));if(!items.length)return;
    const s=el("section");const h=el("h2",null,L(str(k.ad,40),str(k.en,40)));h.appendChild(el("span",null,String(items.length)));s.appendChild(h);
    items.forEach(u=>{const nm=L(str(u.ad,80),str(u.en,80));const b=el("button","tpmit"+(u.yok?" yok":""));b.type="button";const tx=el("div","tx");tx.appendChild(el("h3",null,nm));const d=L(str(u.ds,240),str(u.dsEn,240));if(d)tx.appendChild(el("p","ds",d));
     const pr=el("div","pr");pr.appendChild(price(u));if(u.yok)pr.appendChild(el("span","ys",t.yok));(Array.isArray(u.etk)?u.etk:[]).forEach(e=>{if(ETK[e])pr.appendChild(el("span","tg",L(ETK[e][0],ETK[e][1])))});if(num(u.kcal))pr.appendChild(el("span","tg k",u.kcal+" "+t.kcal));tx.appendChild(pr);b.appendChild(tx);
     const fi=img(u.foto,nm);if(fi){const ph=el("div","ph");ph.appendChild(fi);b.appendChild(ph)}
     b.onclick=()=>detail(u);s.appendChild(b)});
    body.appendChild(s);secs.push(s);
    const c=el("button",null,L(str(k.ad,40),str(k.en,40)));c.type="button";c.onclick=()=>{const top=opt.inPhone?s.offsetTop-52:s.getBoundingClientRect().top+window.scrollY-52;scroller.scrollTo({top:top,behavior:"smooth"})};cw.appendChild(c)});
   if(!secs.length)body.appendChild(el("div","bos",t.bos));
   const chips=[...cw.children];let son=-1;
   const upd=()=>{let a=0;secs.forEach((s,i)=>{const top=opt.inPhone?s.offsetTop-scroller.scrollTop:s.getBoundingClientRect().top;if(top<120)a=i});if(a===son)return;son=a;chips.forEach((c,i)=>c.setAttribute("aria-current",String(i===a)));const c=chips[a];if(c)cw.scrollTo({left:c.offsetLeft-18,behavior:"smooth"})};
   if(scroller===window)window.onscroll=upd;else scroller.onscroll=upd;upd()}
  si.oninput=()=>list(si.value);list("")}
 draw();return m}

window.TPMenu={render:render,ETK:ETK,ALJ:ALJ};

// Müşteri sayfası: <body data-tpmenu> varsa m.json okunur
const b=document.body;
if(b&&b.hasAttribute("data-tpmenu")){
 const tr=(navigator.languages&&navigator.languages[0]||navigator.language||"tr").toLowerCase().startsWith("tr");
 let lang=tr?"tr":"en";try{const s=sessionStorage.getItem("tpm-dil");if(s==="tr"||s==="en")lang=s}catch(e){}
 const root=document.getElementById("menu")||b;
 fetch("m.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(M=>{
  if(typeof M.ad==="string"&&M.ad)document.title=M.ad.slice(0,80)+" · Menü";
  render(root,M,{lang:lang,page:true,onLang:k=>{try{sessionStorage.setItem("tpm-dil",k)}catch(e){}document.documentElement.lang=k}});document.documentElement.lang=lang;
 }).catch(()=>{root.textContent="";const d=el("div","tpm");const y=el("div","yk",lang==="tr"?"Menü şu an açılamadı. Biraz sonra tekrar dene.":"The menu could not be loaded. Please try again shortly.");d.appendChild(y);root.appendChild(d)});
}
})();
