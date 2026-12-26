// Penulisan matematika dan gambar soal
// <a|b> pecahan, √{..} akar, ³√{..} akar pangkat tiga, ^{..} pangkat, _{..} indeks
function mk(s){
  let o='',i=0;
  const isi=j=>{let d=1,k=j;while(d&&k<s.length){if(s[k]=='{')d++;if(s[k]=='}')d--;k++}return[s.slice(j,k-1),k]};
  while(i<s.length){
    let m,x;
    if(s.startsWith('³√{',i)||s.startsWith('√{',i)){const a=s[i]=='³';[x,i]=isi(i+(a?3:2));o+=(a?'<span class="a3">3</span>':'')+'<span class="ak"><svg viewBox="0 0 20 30" preserveAspectRatio="none" aria-hidden="true"><path d="M1 18L5 16L10 28.5L18.6 1.2H20.5" fill="none" stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>'+mk(x)+'</span>'}
    else if(s.startsWith('^{',i)){[x,i]=isi(i+2);o+='<sup>'+mk(x)+'</sup>'}
    else if(s.startsWith('_{',i)){[x,i]=isi(i+2);o+='<sub>'+mk(x)+'</sub>'}
    else if(s[i]=='<'&&(m=/^<([^<>|]+)\|([^<>|]+)>/.exec(s.slice(i)))){o+='<span class="pc"><i>'+mk(m[1])+'</i><i>'+mk(m[2])+'</i></span>';i+=m[0].length}
    else o+=s[i++];
  }
  return o.replace(/(\d) (cm|m|km|kg|g|jam|menit|liter|hari|°C)(?![a-z])/g,'$1\u00a0$2').replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g,x=>'<sup>'+[...x].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)<0?'−':'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')+'</sup>');
}
const GB={
  T:(x,y,t,a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`,
  L:(d,c='g1')=>`<path class="${c}" d="${d}"/>`,
  sumbu(D,max,st,X,min=0){let o='';for(let v=min;v<=max;v+=st){const y=170-(v-min)/(max-min)*150;o+=this.L(`M46 ${y}H440`,'g2')+this.T(40,y+4,String(v),'end')}D.forEach((d,i)=>o+=this.T(X(i),190,d[0]));return o+this.L('M46 14V170H440')},
  batang(D,max,st){const w=394/D.length,X=i=>46+w*(i+.5);return['0 0 450 200',this.sumbu(D,max,st,X)+D.map((d,i)=>{const h=d[1]/max*150;return`<rect class="g4" x="${X(i)-w*.28}" y="${170-h}" width="${w*.56}" height="${h}"/>`+this.T(X(i),170-h-6,d[1])}).join('')]},
  garis(D,max,st,suhu){const w=394/D.length,X=i=>46+w*(i+.5),Y=v=>170-v/max*150;return['0 0 450 200',this.sumbu(D,max,st,X)+this.L('M'+D.map((d,i)=>X(i)+' '+Y(d[1])).join('L'),'g5')+D.map((d,i)=>`<circle class="g3" cx="${X(i)}" cy="${Y(d[1])}" r="5"/>`+this.T(X(i),Y(d[1])-10,d[1])).join('')]},
  lingkar(D){const n=D.reduce((a,d)=>a+d[1],0);let t=0,o='';const C=['#8FB4FF','#FFD666','#9ADBB4','#F7B0A6'];D.forEach((d,i)=>{const f=v=>{const a=v/n*2*Math.PI-Math.PI/2;return[120+92*Math.cos(a),100+92*Math.sin(a)]},a=f(t),b=f(t+d[1]);t+=d[1];o+=`<path d="M120 100L${a}A92 92 0 ${d[1]>n/2?1:0} 1 ${b}Z" fill="${C[i]}" stroke="#14213F" stroke-width="2"/><rect x="240" y="${36+i*34}" width="20" height="20" rx="4" fill="${C[i]}" stroke="#14213F"/>`+this.T(270,51+i*34,d[0],'start')});return['0 0 450 200',o]},
  tabel(R){return'<table>'+R.map(r=>'<tr>'+r.map((c,j)=>j?`<td>${c}</td>`:`<th scope="row">${c}</th>`).join('')+'</tr>').join('')+'</table>'},
  titik(P){let x=16,o='';P.forEach((B,n)=>{const m=Math.max(...B);B.forEach((k,i)=>{for(let j=0;j<k;j++)o+=`<circle class="g3" cx="${x+j*22+8}" cy="${128-(B.length-1-i)*22}" r="7"/>`});o+=this.T(x+m*11-3,162,'ke-'+(n+1));x+=m*22+44});return[`0 0 ${x-20} 172`,o]},
  korek(n){let x=14,o='';for(let k=1;k<=n;k++){o+=this.L(`M${x} 30V74M${x} 30H${x+44*k}M${x} 74H${x+44*k}`+[...Array(k)].map((_,i)=>`M${x+44*(i+1)} 30V74`).join(''))+this.T(x+22*k,102,'ke-'+k);x+=44*k+36}return[`0 0 ${x-20} 112`,o]},
  meja(){let x=30,o='';for(let k=1;k<=3;k++){for(let i=0;i<k;i++)o+=`<rect class="g4" x="${x+i*44}" y="34" width="44" height="40"/><circle class="g3" cx="${x+i*44+22}" cy="20" r="8"/><circle class="g3" cx="${x+i*44+22}" cy="88" r="8"/>`;o+=`<circle class="g3" cx="${x-13}" cy="54" r="8"/><circle class="g3" cx="${x+k*44+13}" cy="54" r="8"/>`+this.T(x+22*k,120,k+' meja');x+=44*k+64}return[`0 0 ${x-28} 130`,o]},
  sejajar(){return['0 0 320 180',this.L('M20 55H290M20 128H290M283 50l8 5l-8 5M283 123l8 5l-8 5')+this.L('M94 12L222 172','g5')+[[104,46,1],[152,46,2],[116,76,3],[164,76,4],[164,119,5],[210,119,6],[176,149,7],[222,149,8]].map(q=>this.T(...q)).join('')]},
  potong([a,b]){return['0 0 340 150',this.L('M30 20L310 130M30 130L310 20')+this.T(78,80,'('+a+')°')+this.T(262,80,'('+b+')°')]},
  par(l){return['0 0 330 190',`<path class="g4" d="M150 18L34 162H282Z"/>`+this.L('M72.7 114H238','g5')+this.T(150,13,'A')+this.T(22,172,'B')+this.T(294,172,'C')+this.T(60,116,'D')+this.T(250,116,'E')+this.T(98,64,l[0])+this.T(40,140,l[1])+this.T(156,106,l[2])+this.T(158,182,l[3])]},
  siku(){return['0 0 340 180',`<path class="g4" d="M126 22L30 150H296Z"/>`+this.L('M126 22V150M126 138h12v12','g5')+this.T(126,16,'A')+this.T(18,160,'B')+this.T(308,160,'C')+this.T(126,170,'D')+this.T(78,144,'9')+this.T(212,144,'16')]},
  taman(p,l){return['0 0 360 180',`<path class="g4" d="M60 26H220A62 62 0 0 1 220 150H60Z"/>`+this.L('M220 30V146','g2')+this.T(140,18,p)+this.T(34,92,l)]},
  dalam(){return['0 0 200 180','<rect class="g4" x="20" y="10" width="160" height="160"/><circle cx="100" cy="90" r="80" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.2"/>']},
  cincin(){return['0 0 260 190','<circle class="g4" cx="110" cy="95" r="87"/><circle cx="110" cy="95" r="58" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.2"/>'+this.L('M110 95H168M197 95H168','g5')+this.T(138,88,'7 m')+this.T(228,99,'3,5 m')]},
  lintas(){return['0 0 360 170','<path class="g4" d="M95 22H265A60 60 0 0 1 265 142H95A60 60 0 0 1 95 22Z"/>'+this.L('M95 26V138M265 26V138','g2')+this.T(180,16,'50 m')+this.T(124,88,'28 m')]},
  kord(P,garis){const u=26,X=x=>60+x*u,Y=y=>180-y*u;let o='';for(let i=-1;i<7;i++)o+=this.L(`M${X(i)} ${Y(-1)}V${Y(6)}M${X(-1)} ${Y(i>5?6:i+0)}H${X(6)}`,'g2');for(let i=1;i<6;i++)o+=this.T(X(i),196,i)+this.T(52,Y(i)+4,i,'end');o+=this.L(`M${X(-1)} ${Y(0)}H${X(6.4)}M${X(0)} ${Y(-1)}V${Y(6.4)}`);if(garis){const[[a,b],[c,d]]=P,m=(d-b)/(c-a);o+=this.L(`M${X(-1)} ${Y(b-m*(a+1))}L${X(2.5)} ${Y(b+m*(2.5-a))}`,'g5')}return['0 0 260 212',o+P.map(p=>`<circle class="g3" cx="${X(p[0])}" cy="${Y(p[1])}" r="5"/>`+this.T(X(p[0])+9,Y(p[1])+4,`(${p})`.replace(',',', '),'start')).join('')]}
};
const ALT={batang:'Diagram batang',garis:'Diagram garis',lingkar:'Diagram lingkaran',titik:'Pola susunan titik',korek:'Pola batang korek',meja:'Pola meja dan kursi',sejajar:'Dua garis sejajar dipotong satu garis, sudut bernomor 1 sampai 8',potong:'Dua garis berpotongan',par:'Segitiga ABC dengan DE sejajar BC',siku:'Segitiga siku-siku ABC dengan garis tinggi AD',taman:'Persegi panjang dan setengah lingkaran',dalam:'Lingkaran di dalam persegi',cincin:'Kolam bundar dikelilingi jalan',lintas:'Lintasan lari',kord:'Garis pada bidang koordinat'};
function gambar(f){
  if(!f)return'';const r=GB[f[0]](...f.slice(1));
  if(typeof r=='string')return`<div class="gb">${r}</div>`;
  const D=['batang','garis','lingkar'].includes(f[0])?': '+f[1].map(d=>d[0]+(f[0]=='lingkar'?'':' '+d[1])).join(', '):'';
  return`<div class="gb"${+r[0].split(' ')[2]<300?' style="max-width:290px"':''}><svg viewBox="${r[0]}" role="img" aria-label="${ALT[f[0]]}${D}">${r[1]}</svg></div>`;
}
