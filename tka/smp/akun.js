// TKA Bisa!: simpan progres di akun (login pilihan). Server: worker/tka.js
const AKUN=(()=>{
  const KS='rumatika:tka:sesi',KU='rumatika:tka:umum',API='/api/kelas/tka/';
  const baca=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},tulis=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const kosong=()=>({h:0,m:{},p:{},u:null});
  const adaIsi=d=>!!(d&&(d.u||Object.keys(d.p||{}).length||Object.values(d.m||{}).some(x=>x.l!=null)));
  // Gabungkan dua progres: latihan terbaik, hasil paket terbaru, ujian berjalan yang terakhir disentuh
  function gabung(a,b){
    if((a.h||0)!=(b.h||0))return(a.h||0)>(b.h||0)?a:b; // salah satunya sudah dihapus dengan sengaja
    const o={h:a.h||0,m:{},p:{},u:null};
    for(const d of[a,b]){
      for(const t in d.m){const x=o.m[t]=o.m[t]||{},l=d.m[t].l;if(l!=null)x.l=Math.max(x.l||0,l)}
      for(const i in d.p){const x=o.p[i],y=d.p[i];o.p[i]=x?{...((y.t||0)>(x.t||0)?y:x),b:Math.max(x.b,y.b)}:y}
    }
    o.u=[a.u,b.u].filter(u=>u&&!(u.i&&o.p[u.p]&&(o.p[u.p].i||0)>=u.i)).sort((x,y)=>(y.t||0)-(x.t||0))[0]||null;
    return o;
  }
  let S=baca(KS),ambil,pasang,tunda=0,jalan=null,status='',lapor=()=>{};
  const cap=d=>JSON.stringify([d.h||0,d.m,d.p,d.u&&[d.u.p,d.u.i,d.u.q,d.u.r,d.u.a]]);
  const set=s=>{status=s;lapor()};
  async function api(metode,jalur,isi,token,ekstra){
    let r;try{r=await fetch(API+jalur,{method:metode,cache:'no-store',headers:{...(isi?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},body:isi?JSON.stringify(isi):undefined,...ekstra})}catch(e){throw Object.assign(new Error('Tidak ada sambungan internet. Coba lagi.'),{status:0})}
    const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.pesan||'Terjadi kendala. Coba lagi.'),{status:r.status});return d;
  }
  function gagal(e){if(e.status==401){S=null;tulis(KS,null);set('habis')}else set('tunda')}
  async function kirim(ekstra){
    for(let n=0;n<4&&S;n++){
      const s=S,d=ambil(),c=cap(d);if(s.cap===c){set('');return true}
      const r=await api('PUT','progres',{versi:s.versi,data:d},s.token,ekstra);if(S!==s)return false;
      s.versi=r.versi;if(r.ok)s.cap=c;else pasang(gabung(ambil(),r.data||kosong()));tulis(KS,s);
    }
    return false;
  }
  // satu pengiriman pada satu waktu
  const sinkron=ekstra=>{clearTimeout(tunda);tunda=0;if(!S)return Promise.resolve(true);return jalan||(jalan=kirim(ekstra).catch(e=>{gagal(e);return false}).finally(()=>{jalan=null}))};
  function berubah(jeda=8000){if(!S||(tunda&&jeda>=8000)||S.cap===cap(ambil()))return;clearTimeout(tunda);tunda=setTimeout(()=>sinkron(),jeda)}
  function terima(r,gabungkan){
    const tamu=ambil();S={token:r.token,siapa:r.siapa,versi:r.versi,cap:null};
    const milik=r.data||kosong();S.cap=r.data?cap(milik):null;
    if(gabungkan){tulis(KU,null);pasang(gabung({...tamu,h:milik.h||0},milik))}else{tulis(KU,adaIsi(tamu)?tamu:null);pasang(milik)}
    tulis(KS,S);status='';return sinkron();
  }
  return{
    init(a,p,l){ambil=a;pasang=p;lapor=l;
      if(S)api('GET','progres',null,S.token).then(r=>{if(!S)return;S.versi=r.versi;S.siapa=r.siapa;S.cap=r.data?cap(r.data):null;tulis(KS,S);pasang(gabung(ambil(),r.data||kosong()));return sinkron()}).catch(gagal);
      addEventListener('online',()=>sinkron());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)sinkron({keepalive:true})});
    },
    get siapa(){return S&&S.siapa},get status(){return status},adaIsi,berubah,sinkron,terima,
    get kelas(){const k=baca('rumatika:kelas');return k&&k.token&&k.nomor<=60?k:null}, // sudah masuk di Mode Kelas, bukan kelompok
    daftar:pin=>api('POST','daftar',{pin}),
    masuk:(kode,nomor,pin)=>api('POST','masuk',{kode,nomor,pin}),
    sambung:()=>api('POST','sambung',{},AKUN.kelas.token),
    async keluar(hapus){if(!S)return;const t=S.token;
      if(hapus)await api('DELETE','akun',null,t);else api('POST','keluar',{},t).catch(()=>{});
      S=null;clearTimeout(tunda);tunda=0;tulis(KS,null);const u=baca(KU);tulis(KU,null);status='';pasang(u||kosong())}
  };
})();
