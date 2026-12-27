// TKA Bisa! Matematika SMP/MTs
{
const KUNCI='rumatika-tka-smp-v1',WAKTU=75*60,$=(s,e=document)=>e.querySelector(s),app=$('#app'),dl=$('#dl');
let D={m:{},p:{},u:null};
try{D=Object.assign(D,JSON.parse(localStorage.getItem(KUNCI)||'{}'))}catch(e){}
const simpan=j=>{try{localStorage.setItem(KUNCI,JSON.stringify(D))}catch(e){}AKUN.berubah(j)};
// Pencatat pemakaian: hanya jumlah, tanpa jawaban atau tanda pengenal (worker/tka.js). Perangkat Founder tidak dihitung.
const sekali=k=>{try{if(sessionStorage.getItem(k))return false;sessionStorage.setItem(k,'1');return true}catch(e){return false}};
const catat=(jenis,d)=>{try{if(localStorage.getItem('rumatika:founder'))return;fetch('/api/kelas/tka/catat',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({jenis,...d,...(jenis=='buka'?{}:{pertama:sekali('rumatika:tka:c:'+jenis)})})}).catch(()=>{})}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const TP=Object.keys(MATERI),rp=n=>n.toFixed(2).replace('.',',').replace(/,?0+$/,''),jam=s=>{s=Math.max(0,Math.ceil(s));const a=Math.floor(s/3600),b=Math.floor(s%3600/60),c=s%60;return(a?a+':':'')+String(b).padStart(2,'0')+':'+String(c).padStart(2,'0')};
const JENIS={P:'Pilih satu jawaban',M:'Pilih semua jawaban yang benar',K:'Tentukan Benar atau Salah'};
const kosong=(s,a)=>s.j=='P'?a==null:s.j=='M'?!a||!a.length:!a||s.o.every((_,i)=>a[i]==null);
const lengkap=(s,a)=>s.j=='K'?!!a&&s.o.every((_,i)=>a[i]!=null):!kosong(s,a);
const benar=(s,a)=>{if(!lengkap(s,a))return false;if(s.j=='P')return a===s.k[0];if(s.j=='M')return a.length==s.k.length&&s.k.every(x=>a.includes(x));return s.k.every((x,i)=>x==a[i])};
// Ambang kategori mengikuti yang diumumkan bersama hasil TKA SD/SMP 2026
const kat=n=>n>=95?'Istimewa':n>=76.66?'Baik':n>=50?'Memadai':'Kurang';
let jam_=null,jw=null; // pewaktu dan jawaban latihan

// Waktu ujian berjalan terus sejak Mulai (D.u.d = batas akhir), juga saat halaman ditutup. Saat habis, jawaban yang ada langsung dinilai.
const sisa=u=>{if(!u.d)u.d=Date.now()+u.s*1000;return u.s=Math.min(WAKTU,Math.max(0,(u.d-Date.now())/1000))}; // tanpa d: ujian dari versi lama, lanjut dengan sisa waktunya
const nilaiUjian=()=>{const U=D.u,S=PAKET[U.p],s=sisa(U),b=S.filter((x,i)=>benar(x,U.a[i])).length,n=b/30*100,h=D.p[U.p];D.p[U.p]={n,b:Math.max(n,h?h.b:0),a:U.a,w:WAKTU-s,i:U.i||0,t:Date.now(),e:[...new Set(S.filter((x,i)=>!benar(x,U.a[i])).map(x=>x.t))]};D.u=null;simpan(300);if(S.some((x,i)=>!kosong(x,U.a[i])))catat('selesai',{paket:U.p,benar:b});return U.p};
// Dijalankan tiap detik di luar halaman ujian
function cekWaktu(){
  const U=D.u;if(!U||document.body.classList.contains('uj'))return;
  if(sisa(U)>0){const e=$('#sisa');if(e)e.textContent=jam(U.s);return}
  if(dl.open)return;
  const ada=PAKET[U.p].some((x,i)=>!kosong(x,U.a[i])),p=U.p;
  if(ada)nilaiUjian();else{D.u=null;simpan(300)} // belum menjawab apa pun: tidak direkam sebagai nilai 0
  if(/^(#(beranda|simulasi)?)?$/.test(location.hash))rute();
  if(ada)tanya(`Waktu Paket ${p+1} habis`,`Jawabanmu dinilai otomatis. Nilaimu <b>${rp(D.p[p].n)}</b>.`,'Lihat hasil',()=>{location.hash='hasil-'+(p+1)},'Tutup');
  else tanya(`Waktu Paket ${p+1} habis`,'Belum ada soal yang dijawab, jadi tidak ada nilai yang direkam.','Ke simulasi',()=>{location.hash='simulasi'},'Tutup');
}

function soal(s,a,kunci){ // kunci=true: tampilkan hasil
  const m=kunci?'disabled':'';let o;
  if(s.j=='K')o=`<table class="ks"><tr><th scope="col">Pernyataan</th><th scope="col">Benar</th><th scope="col">Salah</th></tr>${s.o.map((t,i)=>`<tr role="radiogroup" aria-label="Pernyataan ${i+1}"><td>${mk(t)}</td>${[1,0].map(v=>{const p=a&&a[i]===v,c=kunci?(s.k[i]==v?'be':p?'sa':''):'';return`<td><button id="o${i}${v}" data-i="${i}" data-v="${v}" role="radio" aria-checked="${!!p}" aria-label="${v?'Benar':'Salah'}" class="${c}" ${m}>${p?(kunci?(s.k[i]==v?'✓':'✗'):'✓'):v?'B':'S'}</button></td>`}).join('')}</tr>`).join('')}</table>`;
  else o=`<div class="op ${s.j}" role="${s.j=='P'?'radiogroup':'group'}" aria-label="Pilihan jawaban">${s.o.map((t,i)=>{const p=s.j=='P'?a===i:!!a&&a.includes(i),c=kunci?(s.k.includes(i)?'be':p?'sa':''):'';return`<button id="o${i}" data-i="${i}" role="${s.j=='P'?'radio':'checkbox'}" aria-checked="${p}" class="${c}" ${m}><i>${s.j=='P'?'ABCD'[i]:p?'✓':''}</i><span>${mk(t)}</span></button>`}).join('')}</div>`;
  return`${s.g?`<div class="st"><b>Bacaan untuk 3 soal</b>${mk(s.g)}</div>`:''}<div class="sq">${mk(s.q)}</div>${gambar(s.f)}${/Benar atau Salah/.test(s.q)||/ilih semua/.test(s.q)?"":`<div class="m">${JENIS[s.j]}</div>`}${o}`;
}
function pilih(s,a,b){const i=+b.dataset.i;if(s.j=='P')return i;if(s.j=='M'){a=a?[...a]:[];return a.includes(i)?a.filter(x=>x!=i):[...a,i].sort()}a=a?[...a]:s.o.map(()=>null);a[i]=+b.dataset.v;return a}
const bahas=(s,a)=>{const y=benar(s,a),k=kosong(s,a);return`<div class="pe ${y?'y':''}"><b>${y?'Benar.':k?'Tidak dijawab.':'Belum tepat.'}</b><p>${mk(s.b)}</p></div>`};
const fokus=()=>{const h=$('h1',app);if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};

const V={
beranda(){
  const n=TP.filter(t=>D.m[t]&&D.m[t].l!=null).length,p=Object.keys(D.p).length,h=Math.ceil((new Date(2027,2,29)-new Date())/864e5);
  const L=[1,3,0,2];
  app.innerHTML=`<section class="hr"><div class="w"><div><h1>TKA Bisa!<b>Matematika SMP/MTs</b></h1><p>Pelajari 18 topik, kuasai triknya, lalu uji dirimu dengan 5 paket simulasi 30 soal.</p><div class="br"><a class="t k" href="#${D.u?'ujian':'simulasi'}">${D.u?'Lanjutkan Paket '+(D.u.p+1):'Mulai simulasi'}</a>${h>0?`<span>TKA SMP 29 Maret 2027, <strong>${h} hari lagi</strong></span>`:''}</div></div>
  <svg viewBox="0 0 420 300" role="img" aria-label="Lembar jawaban dengan bulatan terisi dan sebuah pensil"><g transform="rotate(-5 200 150)"><rect x="50" y="14" width="290" height="272" rx="16" fill="#fff"/><rect x="50" y="14" width="290" height="46" rx="16" fill="#FFC629"/><rect x="50" y="44" width="290" height="16" fill="#FFC629"/><rect x="74" y="31" width="120" height="12" rx="6" fill="#14213F"/>${L.map((b,r)=>`<text x="88" y="${104+r*50}" font-family="Lexend" font-weight="600" font-size="20" fill="#14213F" text-anchor="middle">${r+1}</text>`+[0,1,2,3].map(c=>`<circle cx="${140+c*50}" cy="${97+r*50}" r="18" fill="${c==b?'#2554D6':'#fff'}" stroke="#2554D6" stroke-width="3"/><text x="${140+c*50}" y="${103+r*50}" font-family="Lexend" font-weight="600" font-size="16" text-anchor="middle" fill="${c==b?'#fff':'#2554D6'}">${'ABCD'[c]}</text>`).join('')).join('')}</g><g transform="translate(262 236) rotate(-42)"><path d="M0 0L30 -13V13Z" fill="#F6D7A8" stroke="#14213F" stroke-width="3" stroke-linejoin="round"/><path d="M0 0L11 -5V5Z" fill="#14213F"/><rect x="30" y="-13" width="130" height="26" fill="#FFC629" stroke="#14213F" stroke-width="3"/><path d="M30 0H160" stroke="#14213F" stroke-width="2"/><rect x="160" y="-13" width="24" height="26" rx="5" fill="#F7A6A0" stroke="#14213F" stroke-width="3"/></g></svg></div></section>
  <div class="w"><div class="pn"><a href="#materi"><h2>Materi</h2><p>18 topik: inti materi, tips dan trik, latihan berpembahasan.</p><div class="bar" aria-hidden="true"><i style="width:${n/18*100}%"></i></div><p class="m" style="margin:6px 0 0">${n} dari 18 topik sudah dilatih</p></a><a href="#simulasi"><h2>Simulasi</h2><p>5 paket, 30 soal, 75 menit. Susunan soalnya mengikuti simulasi resmi.</p><strong>${p?p+' dari 5 paket selesai':'Belum ada paket yang dikerjakan'}</strong></a></div>${AKUN.siapa?'':'<p class="m" style="margin-top:18px">Mau melanjutkan di HP lain? <a href="#akun">Simpan progresmu</a>. Tanpa masuk pun semua materi dan simulasi tetap terbuka.</p>'}</div>`;
},
materi(){
  app.innerHTML=`<div class="w" style="padding-top:28px"><h1>Materi</h1><p class="m">Pilih topik. Angka di kanan adalah nilai latihan terbaikmu.</p>${Object.entries(ELEMEN).map(([e,n])=>`<h2>${n}</h2><ul class="df">${TP.filter(t=>t[0]==e).map(t=>`<li><a href="#materi-${t}"><b>${MATERI[t].t}</b><i>${D.m[t]&&D.m[t].l!=null?D.m[t].l+'/5':''}</i><span>${D.m[t]?'Sudah dibuka':'Belum dibuka'}</span></a></li>`).join('')}</ul>`).join('')}</div>`;
},
topik(t){
  const M=MATERI[t],n=TP.indexOf(t);D.m[t]=D.m[t]||{};simpan();if(sekali('rumatika:tka:t:'+t))catat('materi',{topik:t});let tab='m';jw=LATIHAN[t].map(()=>({a:undefined,ok:false}));let q=0;
  app.innerHTML=`<div class="w s" style="padding-top:22px"><a href="#materi">Semua topik</a><h1 style="margin-top:8px">${M.t}</h1><p class="m" style="margin-top:8px">${M.u}</p><div class="tb" role="tablist">${[['m','Materi'],['s','Tips dan trik'],['l','Latihan']].map(x=>`<button role="tab" id="tb-${x[0]}" data-t="${x[0]}">${x[1]}</button>`).join('')}</div><div id="is" role="tabpanel"></div></div>`;
  const is=$('#is');
  const isi=()=>{
    app.querySelectorAll('.tb button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==tab));
    if(tab=='m')is.innerHTML=M.m.map(x=>`<section class="bg"><h3>${x[0]}</h3><div>${mk(x[1])}</div>${gambar(x[2])}</section>`).join('')+'<button class="t u" data-t="s">Lanjut ke tips dan trik</button>';
    if(tab=='s')is.innerHTML=M.s.map(x=>`<section class="tp"><h3>${mk(x[0])}</h3><dl><dd>${mk(x[1])}</dd><dt>Mengapa berhasil?</dt><dd>${mk(x[2])}</dd><dt>Kapan tidak berlaku?</dt><dd>${mk(x[3])}</dd></dl></section>`).join('')+`<h2>Awas, jebakan!</h2><table class="jb"><tr><th scope="col">Keliru</th><th scope="col">Yang benar</th></tr>${M.j.map(x=>`<tr><td>${mk(x[0])}</td><td>${mk(x[1])}</td></tr>`).join('')}</table><p></p><button class="t u" data-t="l">Kerjakan latihan</button>`;
    if(tab=='l'){
      const S=LATIHAN[t],s=S[q];
      if(q>=S.length){const b=S.filter((s,i)=>benar(s,jw[i].a)).length;(D.m[t]=D.m[t]||{}).l=Math.max(D.m[t].l||0,b);simpan(300);if(!jw.dicatat){jw.dicatat=true;catat('latihan',{topik:t,benar:b})}
        is.innerHTML=`<h2 style="margin-top:0">${b} dari 5 benar</h2><p>${b==5?'Topik ini sudah kamu kuasai.':b>=3?'Baik. Baca lagi pembahasan soal yang keliru.':'Baca lagi materinya, lalu coba sekali lagi.'}</p><div class="br"><button class="t" data-u>Ulangi latihan</button>${TP[n+1]?`<a class="t u" href="#materi-${TP[n+1]}">Topik berikutnya</a>`:'<a class="t u" href="#simulasi">Coba simulasi</a>'}</div>`;return}
      const j=jw[q];is.innerHTML=`<p class="m">Soal ${q+1} dari 5</p>${soal(s,j.a,j.ok)}${j.ok?bahas(s,j.a):''}<div class="br"><button class="t u" ${j.ok?'data-n':'data-c'} ${lengkap(s,j.a)?'':'disabled'}>${j.ok?(q<4?'Soal berikutnya':'Lihat hasil'):'Periksa jawaban'}</button></div>`}
  };
  app.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.t){tab=b.dataset.t;isi();if(!b.closest('.tb')){scrollTo(0,0);$('#tb-'+tab).focus({preventScroll:true})}}
    else if('i'in b.dataset){jw[q].a=pilih(LATIHAN[t][q],jw[q].a,b);const id=b.id;isi();$('#'+id).focus({preventScroll:true})}
    else if('c'in b.dataset){jw[q].ok=true;isi();const p=$('.pe',is);p.tabIndex=-1;p.focus({preventScroll:true});p.scrollIntoView({block:'nearest'})}
    else if('n'in b.dataset){q++;isi();$('.tb',app).scrollIntoView()}
    else if('u'in b.dataset){q=0;jw=LATIHAN[t].map(()=>({a:undefined,ok:false}));isi()}};
  isi();
},
simulasi(){
  app.innerHTML=`<div class="w s" style="padding-top:28px"><h1>Simulasi</h1><p style="margin-top:12px">Setiap paket berisi 30 soal untuk 75 menit: 16 pilihan ganda, 7 soal dengan jawaban lebih dari satu, dan 7 soal Benar atau Salah. Susunan topiknya mengikuti simulasi resmi Pusmendik 2026. Soalnya baru, bukan salinan.</p><div class="pk">${PAKET.map((p,i)=>{const h=D.p[i],r=D.u&&D.u.p==i;return`<div><div><h2>Paket ${i+1}</h2><p class="m">${r?'Sedang dikerjakan, sisa <b id="sisa">'+jam(sisa(D.u))+'</b>':h?`Nilai terakhir ${rp(h.n)}, terbaik ${rp(h.b)}`:'Belum dikerjakan'}</p></div><div class="br">${h&&!r?`<a class="t" href="#hasil-${i+1}">Pembahasan</a>`:''}<button class="t u" data-p="${i}">${r?'Lanjutkan':h?'Ulangi':'Mulai'}</button></div></div>`}).join('')}</div><p class="m" style="margin-top:18px">Waktu berjalan terus sejak kamu menekan Mulai, juga saat kamu keluar dari halaman ujian. Saat waktu habis, jawabanmu dinilai otomatis dan nilainya tersimpan.</p></div>`;
  app.onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;const i=+b.dataset.p;
    if(D.u&&D.u.p==i)return location.hash='ujian';
    const mulai=()=>{D.u={p:i,a:Array(30).fill(null),r:[],q:0,s:WAKTU,d:Date.now()+WAKTU*1000,i:Date.now(),t:Date.now()};simpan(300);catat('mulai',{paket:i});location.hash='ujian'};
    const a='Waktunya 75 menit dan berjalan terus, juga saat kamu keluar dari halaman ini. Saat waktu habis, jawabanmu dinilai otomatis.';
    if(D.u)tanya(`Paket ${D.u.p+1} belum selesai`,`Memulai Paket ${i+1} akan menghapus jawaban Paket ${D.u.p+1}. ${a}`,`Mulai Paket ${i+1}`,mulai);else tanya(`Mulai Paket ${i+1}?`,a,'Mulai',mulai)};
},
ujian(){
  if(!D.u)return location.replace('#simulasi');
  const U=D.u,S=PAKET[U.p];if(sisa(U)<=0)return location.replace('#simulasi'); // dinilai oleh cekWaktu
  document.body.classList.add('uj');let t5=0;
  app.innerHTML=`<div class="ub"><div class="w"><button data-x>Keluar</button><strong>Paket ${U.p+1}</strong><time id="wk" role="timer"></time><button class="ds" data-d>Nomor</button></div></div><div class="w uk"><section><h1 id="no" style="font-size:22px;margin-bottom:12px"></h1><div id="so"></div><div class="nv"><button class="t" data-g="-1">Sebelumnya</button><button class="t" data-r></button><button class="t u" data-g="1"></button></div></section><aside><h2 style="margin:0;font-size:20px">Nomor soal</h2><div id="pe"></div></aside></div>`;
  const peta=()=>`<div class="pt">${S.map((s,i)=>`<button data-k="${i}" class="${U.r.includes(i)?'r':kosong(s,U.a[i])?'':'i'}" ${i==U.q?'aria-current="true"':''} aria-label="Soal ${i+1}${U.r.includes(i)?', ragu-ragu':kosong(s,U.a[i])?', belum dijawab':', sudah dijawab'}">${i+1}</button>`).join('')}</div><p class="m">Biru sudah dijawab, kuning ragu-ragu.</p><button class="t u" data-f style="width:100%">Selesai ujian</button>`;
  const isi=()=>{const s=S[U.q];$('#no').textContent=`Soal ${U.q+1} dari 30`;$('#so').innerHTML=soal(s,U.a[U.q]);$('#pe').innerHTML=peta();$('[data-g="-1"]').disabled=!U.q;$('[data-g="1"]').textContent=U.q<29?'Berikutnya':'Selesai';const r=$('[data-r]'),y=U.r.includes(U.q);r.textContent=y?'Hapus ragu':'Ragu-ragu';r.classList.toggle('k',y);U.t=Date.now();simpan()};
  const ke=i=>{U.q=i;isi();scrollTo(0,0);fokus()};
  const akhir=()=>{clearInterval(jam_);if(D.u!==U)return;const p=nilaiUjian();if(dl.open)dl.close();location.replace('#hasil-'+(p+1))};
  const selesai=()=>{const k=S.filter((s,i)=>!lengkap(s,U.a[i])).length;tanya('Selesaikan ujian?',k?`Masih ada ${k} soal yang belum dijawab lengkap.`:'Semua soal sudah dijawab.','Selesai',akhir)};
  const klik=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(sisa(U)<=0)return akhir();const d=b.dataset;
    if('i'in d){U.a[U.q]=pilih(S[U.q],U.a[U.q],b);if(Array.isArray(U.a[U.q])&&!U.a[U.q].length)U.a[U.q]=null;const id=b.id;isi();$('#'+id).focus({preventScroll:true})}
    else if('g'in d){const i=U.q+ +d.g;i>29?selesai():ke(i)}
    else if('r'in d){U.r=U.r.includes(U.q)?U.r.filter(x=>x!=U.q):[...U.r,U.q];isi()}
    else if('k'in d){if(dl.open)dl.close();ke(+d.k)}
    else if('f'in d){if(dl.open)dl.close();selesai()}
    else if('x'in d)location.hash='simulasi';
    else if('d'in d){dl.innerHTML='<h2 style="margin:0">Nomor soal</h2>'+peta()+'<button class="t" data-tutup style="width:100%;margin-top:8px">Tutup</button>';dl.onclick=klik;dl.showModal()}
    else if('tutup'in d)dl.close()};
  app.onclick=klik;
  const detik=()=>{sisa(U);const w=$('#wk');if(!w)return;w.textContent=jam(U.s);w.classList.toggle('h',U.s<300);if(++t5%5==0){U.t=Date.now();simpan()}if(U.s<=0)akhir()};
  isi();detik();jam_=setInterval(detik,1000);
},
hasil(i){
  const h=D.p[i];if(!h)return location.replace('#simulasi');const S=PAKET[i],B=S.map((s,q)=>benar(s,h.a[q])),b=B.filter(Boolean).length;let q=null;
  const E=Object.entries(ELEMEN).map(([e,n])=>{const x=S.map((s,k)=>s.t[0]==e?B[k]:null).filter(v=>v!==null);return[n,x.filter(Boolean).length,x.length]});
  const U=[...new Set(S.filter((s,k)=>!B[k]).map(s=>s.t))];
  app.innerHTML=`<section class="ha"><div class="w"><strong>${rp(h.n)}</strong><div><h1>Hasil Paket ${i+1}: ${kat(h.n)}</h1><p>${h.w>=WAKTU?'Waktu habis, jawabanmu dinilai otomatis. ':''}${b} dari 30 soal benar dalam ${jam(h.w)}. Rerata nasional Matematika SMP 2026: 40,34.</p></div></div></section><div class="w s"><h2>Hasil tiap elemen</h2>${E.map(x=>`<div class="el"><span>${x[0]}</span><div class="bar" aria-hidden="true"><i style="width:${x[1]/x[2]*100}%"></i></div><b>${x[1]}/${x[2]}</b></div>`).join('')}${U.length?`<h2>Topik yang perlu diulang</h2><div class="br">${U.map(t=>`<a class="t" href="#materi-${t}">${MATERI[t].t}</a>`).join('')}</div>`:''}<h2>Pembahasan</h2><p class="m">Pilih nomor. Hijau benar, merah belum tepat.</p><div class="pt" style="grid-template-columns:repeat(auto-fill,minmax(44px,1fr))">${S.map((s,k)=>`<button data-k="${k}" class="${B[k]?'be':'sa'}" aria-label="Soal ${k+1}, ${B[k]?'benar':'belum tepat'}">${k+1}</button>`).join('')}</div><div id="ps"></div><p class="m" style="margin-top:28px">Nilai = soal benar : 30 × 100. Soal dengan jawaban lebih dari satu dan soal Benar atau Salah dihitung benar jika semua bagiannya tepat. Kategori memakai ambang yang diberitakan untuk TKA 2026: Memadai mulai 50, Baik mulai 76,67, Istimewa mulai 95. Penilaian resmi bisa berbeda.</p><a class="t" href="#simulasi">Kembali ke simulasi</a></div>`;
  const buka=k=>{q=k;app.querySelectorAll('.pt button').forEach((b,j)=>j==k?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));const s=S[k];$('#ps').innerHTML=`<h3 style="margin:20px 0 10px">Soal ${k+1} <span class="m">${MATERI[s.t].t}, Level ${s.l}</span></h3>${soal(s,h.a[k]===null?undefined:h.a[k],true)}${bahas(s,h.a[k])}<div class="br"><a class="t" href="#materi-${s.t}">Pelajari topiknya</a>${k<29?`<button class="t u" data-k="${k+1}">Soal berikutnya</button>`:''}</div>`};
  buka(Math.max(0,B.indexOf(false)));
  app.onclick=e=>{const b=e.target.closest('[data-k]');if(b){buka(+b.dataset.k);if(!b.closest('.pt'))$('#ps').scrollIntoView()}};
},
tentang(){
  app.innerHTML=`<div class="w s" style="padding-top:28px"><h1>Tentang TKA Bisa!</h1><h2>Pengembang</h2><p>Yunas Chandra Perdana, M.Pd.<br>Unit kerja: SMPIT–SMAIT Nurul Ilmi<br>yunaschandra29@gmail.com</p><p><a href="https://rumatika.id">rumatika.id</a></p><h2>Penyusunan soal</h2><p>Soal disusun khusus untuk aplikasi ini. Cakupannya mengikuti kerangka TKA Matematika SMP/MTs. Susunan topik, bentuk soal, dan banyak langkah pada tiap paket mengikuti pola 30 soal simulasi Pusmendik 2026. Aplikasi ini bukan produk resmi Kemendikdasmen.</p><h2>Arti level</h2><p>Level 1: pengetahuan dan pemahaman. Level 2: aplikasi. Level 3: penalaran.</p><h2>Data</h2><p>Tanpa masuk, jawaban dan nilai hanya tersimpan di perangkat ini. Jika kamu masuk, progres juga disimpan di Rumatika supaya bisa dilanjutkan di perangkat lain. Nama, email, dan nomor HP tidak diminta. <a href="/privasi/">Kebijakan Privasi</a></p><button class="t" data-h>Hapus semua progres</button></div>`;
  app.onclick=e=>{if(e.target.closest('[data-h]'))tanya('Hapus semua progres?',AKUN.siapa?'Nilai latihan dan simulasi di akunmu akan hilang di semua perangkat.':'Nilai latihan dan simulasi di perangkat ini akan hilang.','Hapus',()=>{D={h:Date.now(),m:{},p:{},u:null};simpan(300);location.hash='beranda'})};
},
akun(baru){
  const s=AKUN.siapa,kepala=(j,t)=>`<h1>${j}</h1><p style="margin-top:12px">${t}</p>`;
  const kerja=(f,fn)=>{f.onsubmit=async e=>{e.preventDefault();const g=$('.gl',f),b=$('button.u',f);g.hidden=true;b.disabled=true;try{await fn()}catch(x){g.textContent=x.message;g.hidden=false}b.disabled=false}};
  if(s){
    const p=s.jenis=='pribadi';
    app.innerHTML=`<div class="w s" style="padding-top:28px">${baru?kepala('Simpan kode ini','Catat kode dan PIN-mu, atau tangkap layarnya. Kalau lupa, keduanya tidak bisa dipulihkan.'):kepala(p?'Kode pribadimu':`Nomor absen ${s.nomor}, ${esc(s.kelas)}`,p?'Masukkan kode ini dan PIN-mu di perangkat lain untuk melanjutkan.':'Gurumu bisa melihat nilai paket, nilai latihan, dan topik yang masih keliru.')}
    ${p?`<div class="kd">${esc(s.kode)}</div><div class="br" style="margin-bottom:22px"><button class="t" data-salin>Salin kode</button></div>`:''}<p id="st" class="m" role="status"></p><div class="br"><a class="t u" href="#beranda">Lanjut belajar</a><button class="t" data-keluar>Keluar</button></div><p class="m" style="margin-top:22px">Kalau memakai perangkat bersama, tekan Keluar setelah selesai.</p>${p?'<button class="t" data-hapus style="margin-top:10px">Hapus kode dan progres</button>':''}</div>`;
    kabarAkun();
    app.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if('salin'in d){try{await navigator.clipboard.writeText(s.kode);b.textContent='Kode disalin'}catch(x){b.textContent='Tekan lama kodenya untuk menyalin'}}
      if('keluar'in d){b.disabled=true;const ok=await AKUN.sinkron();b.disabled=false;const f=()=>AKUN.keluar();
        ok?f():tanya('Progres terakhir belum terkirim','Kalau keluar sekarang, pengerjaan terakhir di perangkat ini akan hilang.','Tetap keluar',f)}
      if('hapus'in d)tanya('Hapus kode dan progres?',`Kode ${s.kode} beserta semua nilainya akan dihapus dan tidak bisa dikembalikan.`,'Hapus',()=>AKUN.keluar(true).catch(x=>{$('#st').textContent=x.message}))};
    return}
  const K=AKUN.kelas;
  app.innerHTML=`<div class="w s" style="padding-top:28px">${kepala('Simpan progresmu','Masuk supaya belajarmu bisa dilanjutkan di perangkat lain. Nama dan email tidak diminta.')}${AKUN.status=='habis'?'<p class="gl">Tanda masukmu sudah tidak berlaku. Silakan masuk lagi.</p>':''}
  ${K?`<div class="kt"><h2>Kamu sudah masuk di Mode Kelas</h2><p class="gl" role="alert" hidden></p><button class="t u" data-sambung>Lanjut sebagai nomor ${+K.nomor}, ${esc(K.kelas)}</button></div>`:''}
  <form class="kt" id="fm"><h2>Masuk</h2><label for="ko">Kode kelas atau kode pribadi</label><input id="ko" autocomplete="off" autocapitalize="characters" spellcheck="false" required><div id="no-w" hidden><label for="na">Nomor absen</label><input id="na" inputmode="numeric" maxlength="2" autocomplete="off"></div><label for="pi">PIN 4 angka</label><input id="pi" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" title="4 angka" autocomplete="off" required><p class="m" id="ke">Kode kelas didapat dari gurumu, misalnya TENDA-123.</p><p class="gl" role="alert" hidden></p><button class="t u">Masuk</button></form>
  <form class="kt" id="fd"><h2>Belum punya kode?</h2><p>Buat kode pribadi. Progres yang ada di perangkat ini ikut tersimpan.</p><label for="pb">Buat PIN 4 angka</label><input id="pb" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" title="4 angka" autocomplete="off" required><p class="m">Jangan pakai tanggal lahir. Beri tahu orang tuamu bahwa progresmu disimpan di Rumatika. <a href="/privasi/">Kebijakan Privasi</a></p><p class="gl" role="alert" hidden></p><button class="t u">Buat kode pribadi</button></form></div>`;
  const masuk=r=>{const f=g=>{AKUN.terima(r,g);location.hash=='#beranda'?rute():location.hash='beranda'};
    AKUN.adaIsi(D)?tanya('Gabungkan progres di perangkat ini?','Di perangkat ini ada progres yang belum punya pemilik. Gabungkan hanya jika itu milikmu.','Ya, itu milikku',()=>f(true),'Bukan milikku',()=>f(false)):f(false)};
  const kelas=()=>/^\s*[a-z]+[\s-]*\d{3}\s*$/i.test($('#ko').value);
  $('#ko').oninput=()=>{const y=kelas();$('#no-w').hidden=!y;$('#na').required=y;$('#ke').textContent=y?'Baru pertama masuk ke kelas ini? Buat PIN sendiri dan ingat baik-baik.':'Kode kelas didapat dari gurumu, misalnya TENDA-123.'};
  kerja($('#fm'),async()=>{const v=$('#ko').value.trim().replace(/([a-z])\s*(\d)/i,'$1-$2');masuk(await AKUN.masuk(v,kelas()?$('#na').value.trim():undefined,$('#pi').value))});
  kerja($('#fd'),async()=>{const r=await AKUN.daftar($('#pb').value);AKUN.terima(r,true);V.akun(true);scrollTo(0,0);fokus()});
  app.onclick=async e=>{const b=e.target.closest('[data-sambung]');if(!b)return;b.disabled=true;try{masuk(await AKUN.sambung())}catch(x){const g=$('.kt .gl');g.textContent=x.status==401?'Tanda masuk Mode Kelas sudah tidak berlaku. Isi kodenya di bawah.':x.message;g.hidden=false}b.disabled=false};
}};
function kabarAkun(){
  const s=AKUN.siapa,n=$('#nav-akun');n.textContent=s?(s.jenis=='kelas'?'No. '+s.nomor:'Akunku'):'Masuk';
  $('#kaki').textContent=s?'Progres tersimpan di akunmu.':'Progres tersimpan di perangkat ini.';
  const e=$('#st');if(e)e.textContent=AKUN.status=='tunda'?'Belum terkirim. Progres aman di perangkat ini dan dikirim lagi saat ada internet.':'Progresmu tersimpan.';
}
function tanya(j,t,y,f,z='Batal',g){dl.innerHTML=`<h2 style="margin:0 0 8px">${j}</h2><p>${t}</p><div class="br"><button class="t u" data-y>${y}</button><button class="t" data-b>${z}</button></div>`;dl.onclick=e=>{const b=e.target.closest('button');if(!b)return;dl.close();'y'in b.dataset?f():g&&g()};dl.oncancel=()=>{g&&g()};dl.showModal()}
function rute(){
  clearInterval(jam_);simpan();if(dl.open)dl.close();dl.oncancel=null;app.onclick=null;document.body.classList.remove('uj');
  const h=location.hash.slice(1),t=/^materi-(\w+)$/.exec(h),r=/^hasil-([1-5])$/.exec(h),v=h.split('-')[0];
  document.querySelectorAll('.at nav a').forEach(a=>{const m=a.hash.slice(1);(m==v||m=='simulasi'&&v=='hasil')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  scrollTo(0,0);kabarAkun();
  if(t&&MATERI[t[1]])V.topik(t[1]);else if(r)V.hasil(r[1]-1);else if(['materi','simulasi','ujian','tentang','akun'].includes(h))V[h]();else V.beranda();
  if(h)fokus();
}
// Progres dari akun dipasang tanpa mengganggu soal yang sedang dikerjakan
function pasang(d){
  const uj=document.body.classList.contains('uj');
  if(uj)d.u=D.u;D=Object.assign({m:{},p:{},u:null},d);try{localStorage.setItem(KUNCI,JSON.stringify(D))}catch(e){}
  if(!uj&&!/^#materi-/.test(location.hash)&&!dl.open&&!$('.kt',app))rute();
}
addEventListener('hashchange',rute);addEventListener('pagehide',()=>simpan());
if(sekali('rumatika:tka:buka')){let baru=false;try{baru=!localStorage.getItem('rumatika:tka:pernah');localStorage.setItem('rumatika:tka:pernah','1')}catch(e){}catat('buka',{baru})}
AKUN.init(()=>D,pasang,kabarAkun);rute();cekWaktu();setInterval(cekWaktu,1000);
}
