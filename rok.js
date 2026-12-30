// Animowane podsumowania lat: wybór motywów, pikselowe scenerie, plansze i muzyka tworzona na żywo w przeglądarce.
const ROK=(()=>{
'use strict';
// nazwa, nagłówek planszy, zdanie, typ gracza, nastrój muzyki
const M={
kryminal:['Kryminał i zagadki','Kto to zrobił?','Deszcz, neon nad barem i ktoś, kto kłamie.','Śledczy','noir'],
gangsterzy:['Gangsterzy i półświatek','Propozycja nie do odrzucenia','Szybkie auta, brudne pieniądze, żadnych świadków.','Szef półświatka','noir'],
cyberpunk:['Cyberpunk i dystopie','Neon i chrom','Przyszłość przyszła szybciej, niż ktokolwiek chciał.','Netrunner','synth'],
kosmos:['Kosmos i obcy','Daleko od domu','Cisza, gwiazdy i coś, co nie powinno tu być.','Astronauta','space'],
horror:['Horror','Nie gaś światła','Skrzypnęła podłoga. To na pewno nic takiego.','Łowca duchów','spooky'],
zombie:['Zombie i koniec świata','Ostatni gasi światło','Świat się skończył, a zadania poboczne nie.','Ocalały','spooky'],
fantasy:['Magia i miecze','Dawno, dawno temu','Smoki, zaklęcia i karczma, w której zawsze ktoś ma zlecenie.','Bohater z gildii','epic'],
wojna:['Wojna','Na linii frontu','Rozkaz był prosty. Wykonanie już mniej.','Weteran','march'],
superbohater:['Superbohaterowie','Peleryna w górę','Ktoś musi pilnować miasta po zmroku.','Obrońca miasta','epic'],
morze:['Morze i wyspy','Cała naprzód','Wiatr w żaglach i podejrzanie dużo skarbów.','Kapitan','tropic'],
sport:['Sport','Gol!','Jeszcze tylko jeden mecz przed snem.','Kapitan drużyny','chip'],
wyscigi:['Wyścigi','Gaz do dechy','Hamulec jest dla tych, którzy się poddają.','Kierowca','synth'],
retro:['Skakanie i zręczność','Jeszcze jedno życie','Skok, moneta, skok, dziura. Od nowa.','Mistrz padów','chip'],
strategia:['Strategia','Jeszcze jedna tura','Miała być jedna. Za oknem już świta.','Strateg','march'],
zima:['Zima','Minus dwadzieścia','Śnieg skrzypi, a do schroniska daleko.','Polarnik','cozy'],
pustynia:['Pustynia i Dziki Zachód','W samo południe','Piasek, słońce i długi cień.','Rewolwerowiec','desert'],
japonia:['Japonia','Kwitnąca wiśnia','Jedno cięcie i cisza.','Samuraj','east'],
odkrywcy:['Wyprawy po skarby','X oznacza miejsce','Stara mapa, starsza pułapka.','Łowca skarbów','tropic'],
zagadki:['Łamigłówki','Myśl portalami','Rozwiązanie było na wierzchu. Zawsze jest.','Mózg operacji','space'],
historie:['Opowieści','Dobra historia','Mniej strzelania, więcej wzruszeń.','Słuchacz opowieści','cozy'],
roboty:['Roboty i sztuczna inteligencja','Bip bip','Maszyny też mają swoje zdanie.','Mechanik','synth'],
kreskowka:['Kolorowe przygody','Śniadanie i kreskówka','Bez krwi, za to z humorem.','Fan kreskówek','chip']};
const NAZWY=Object.fromEntries(Object.entries(M).map(([k,v])=>[k,v[0]]));

const rng=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const pick=(r,a)=>a[r()*a.length|0];

// ---- silnik motywów: co wyróżnia ten rok na tle wszystkich lat ----
const W=[1,.6,.35];
const sorted=r=>Object.entries(r.mo||{}).filter(x=>M[x[0]]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
const share=L=>{const o={},s=new Set;let n=0;for(const r of L){if(s.has(r.k))continue;s.add(r.k);n++;sorted(r).forEach((m,i)=>o[m]=(o[m]||0)+(W[i]||.12))}for(const m in o)o[m]/=n||1;return o};
let base=null,baseOf=null;
function motywy(c){
  if(baseOf!==c.D){base=share(c.D);baseOf=c.D}
  const s=share(c.L),u=uniq(c.L);
  const A=Object.keys(s).map(m=>({m,v:s[m]*Math.sqrt(s[m]/(base[m]||.01)),g:u.filter(r=>r.mo[m]).sort((a,b)=>sorted(a).indexOf(m)-sorted(b).indexOf(m)||b.mo[m]-a.mo[m]||(c.mcOf(b)||0)-(c.mcOf(a)||0))})).sort((a,b)=>b.v-a.v);
  const min=u.length>8?2:1,B=A.filter(x=>x.g.length>=min);return B.length?B:A.length?A:[{m:'retro',v:0,g:[]}];
}
const uniq=L=>[...new Map(L.map(r=>[r.k,r])).values()];
const klimat=c=>motywy(c).slice(0,2).map(x=>M[x.m][0]).join(', ');

// ---- pikselowe scenerie ----
const COL={o:'#f6f2ff',x:'#150d28',r:'#e2473f',y:'#ffd23f',b:'#3987e5',g:'#3fae5a',w:'#ffffff',p:'#e87bb0',n:'#8a5a33',s:'#e8b58c',d:'#4a3d70',c:'#5fd7e8',a:'#9aa3b5'};
const SPR={
kryminal:['...nnnn...','..nnnnnn..','.nnnnnnnn.','...ssss...','...sxss...','..nnnnnn..','.nnnrnnnn.','.nnnnnnnn.','.snnnnnns.','..nnnnnn..','..xx..xx..'],
gangsterzy:['....rrrrrr....','...rccrccrr...','..rrccrccrrr..','rrrrrrrrrrrrrr','yrrrrrrrrrrrrn','rraarrrrrraarr','..aa......aa..'],
cyberpunk:['....cccccc....','..pccccccccp..','pppppppppppppp','rppppppppppppy','.cc..cccc..cc.'],
kosmos:['w.......','ww......','.wwb....','rwwwbww.','ywwwwwww','rwwwbww.','.wwb....','ww......','w.......'],
horror:['...wwww...','..wwwwww..','.wwwwwwww.','.wxxwwxxw.','.wxxwwxxw.','.wwwwwwww.','.wwwxxwww.','.wwwwwwww.','.wwwwwwww.','.ww.ww.ww.'],
zombie:['..gggg..','..gxgr..','..gggg..','...gg...','ggbbbb..','..bbbb..','ggbbbb..','..dddd..','..d..d..','..d..d..','.xx.xx..'],
fantasy:['r.........rr....','rr......rrrr....','.rrr..rrrrr..yr.','..rrrrrrrr..rrrr','...rrrrrrrrrrr..','..rr.rrrrr......','.r....rr........','.......r........'],
wojna:['.....ggggg......','.....ggggggggggg','....ggggggg.....','.gggggggggggggg.','gggggggggggggggg','xaxxaxxaxxaxxax.','.xxxxxxxxxxxxx..'],
superbohater:['rr.........','rrrr...bs..','.rrrrbbbsss','rrrrbbbbbs.','.rrbbbb.s..','..bb.......'],
morze:['......x.....','.....wx.....','...wwwxww...','..wwwwxwww..','.wwwwwxwwww.','......x.....','nnnnnnnnnnnn','.nnnnnnnnnn.','..nnnnnnnn..'],
sport:['..wwww..','.wwxxww.','wwxxxxww','wxwxxwxw','wwwwwwww','xwwxxwwx','.wwwwww.','..wwww..'],
wyscigi:['....rrrrrr....','...rccccccr...','..rrccccccrr..','.rrrrrrrrrrrr.','rryyrrrrrryyrr','rrrrrwwwwrrrrr','xxxrrrrrrrrxxx','xxx........xxx'],
retro:['.p....p.','.pppppp.','.pwxwxp.','.pppppp.','..cccc..','pccyyccp','..cccc..','..p..p..','.pp..pp.'],
strategia:['x.rrrr..','xrrrrrr.','x.rrrr..','x.......','x.......','x.aaaa..','.aaaaaa.','.aaaaaa.','.aa..aa.'],
zima:['....rr..','...rss..','..bbb...','.bbbb.s.','..bbbs..','...bbb..','....bb..','yyyyyyyy'],
pustynia:['..nnnn..','nnnnnnnn','..ssss..','..sxsx..','..rrrr..','.nnnnnn.','s.nnnn.s','..bbbb..','..b..b..','.nn..nn.'],
japonia:['...xxxx....a','..rxxxxr..a.','...ssss..a..','...sxsx.a...','..rrrrrs....','.rrrrrr.....','.rryyrr.....','..rrrr......','..r..r......','..x..x......'],
odkrywcy:['..nnnn...','.nnnnnn..','..ssss...','..sxsx...','..nnnn..y','.wwwwwwsy','.swwww..y','..nnnn...','..n..n...','.xx..xx..'],
zagadki:['ppp...','ppp...','pppppp','pppppp','...ppp','...ppp'],
historie:['..rr....','.rrrr...','.rrrr...','..rr....','...x....','....x...','.nn..x..','.ss...x.','.yyyyyys','.yy.....','.bb.....','.bb.....'],
roboty:['....yy....','....aa....','.aaaaaaaa.','.accaacca.','.aaaaaaaa.','.axxxxxxa.','...aaaa...','aaaaaaaaaa','a.aararr.a','a.aaaaaa.a','..aa..aa..','..xx..xx..'],
kreskowka:['..........nn..','.........nnnn.','n........nxnnx','nn.nnnnnnnnnn.','.nnnwwnnnnrn..','..nnwwnnnn....','..nn....nn....','..nn....nn....']};
// niebo, tło, plan pierwszy, podłoże, efekty, ruch postaci
const SC={
kryminal:{sky:['#0e1230','#27244f','#5a3a62'],moon:['#f3e6b0',.78,.2,9],far:['city','#1c1c42',0],near:['city','#0f0f28',1],gr:'#090918',fx:['rain','lamp'],mv:'walk'},
gangsterzy:{sky:['#3b1a56','#c0415c','#f59a4a'],moon:['#ffd98a',.3,.5,15],far:['city','#5c2352',1],near:['palms','#220f30'],gr:'#1a0b26',fx:['birds'],mv:'drive'},
cyberpunk:{sky:['#0a0a2a','#3a1160','#c02a86'],far:['neon','#2a1152',1],near:['neon','#100a2c',1],gr:'#0a0720',fx:['rain','beams'],mv:'fly'},
kosmos:{sky:['#05060f','#0d1130','#23164a'],moon:['#c97b4a',.74,.3,20,1],fx:['stars','meteor'],mv:'fly'},
horror:{sky:['#070d12','#14302c','#38584a'],moon:['#dfe8c8',.7,.22,11],far:['dead','#10231f'],near:['dead','#060d0d'],gr:'#050a0a',fx:['fog','eyes','bolt'],mv:'float'},
zombie:{sky:['#33190f','#8a3d1d','#d98a3b'],moon:['#ffcf80',.24,.42,12],far:['ruins','#57301f'],near:['ruins','#241410'],gr:'#1a0e0b',fx:['embers','fog'],mv:'walk'},
fantasy:{sky:['#1a1450','#4a2f8f','#b565b0'],moon:['#fff2c4',.22,.22,10],far:['peaks','#3c2a78'],near:['castle','#170f3c'],gr:'#110b2c',fx:['stars','sparks'],mv:'fly'},
wojna:{sky:['#1b2222','#4a5340','#9a7f4e'],far:['hills','#363d2c'],near:['ruins','#171a14'],gr:'#10120e',fx:['search','embers','tracer'],mv:'drive'},
superbohater:{sky:['#0b1238','#24317c','#5b5fb0'],moon:['#ffe58a',.72,.24,14],far:['city','#18225a',1],near:['city','#0a0f30',1],gr:'#080b22',fx:['stars','search'],mv:'fly'},
morze:{sky:['#17516e','#3fa3a0','#ffd08a'],moon:['#fff0b8',.66,.42,13],far:['isle','#1d5f66'],fx:['birds','sea'],mv:'sail'},
sport:{sky:['#0c1c3e','#1c3f70','#3b6fa0'],far:['stands','#152a50'],gr:'#2c8a45',grh:.3,fx:['flood','confetti'],mv:'bounce'},
wyscigi:{sky:['#1a0b3a','#6a1a76','#ff6a5a'],moon:['#ffd24a',.5,.42,24,2],far:['peaks','#3a1258'],fx:['road'],mv:'race'},
retro:{sky:['#3a8fe0','#69b4f0','#b4def8'],far:['hills','#58b86a'],near:['blocks','#2e7f45'],gr:'#8a5a33',fx:['clouds','coins'],mv:'jump'},
strategia:{sky:['#12303a','#1e4a50','#2d6a5f'],fx:['hex'],mv:'march'},
zima:{sky:['#16264e','#3c6296','#a8c8e4'],moon:['#ffffff',.76,.2,8],far:['snowy','#5f83ad'],near:['pines','#1c3558'],gr:'#e6f0fa',fx:['snow'],mv:'ski'},
pustynia:{sky:['#a83a24','#ec8038','#ffd37a'],moon:['#fff3c0',.7,.34,15],far:['pyr','#c0622e'],near:['cacti','#6a2a1c'],gr:'#5a2318',fx:['dust','birds'],mv:'walk'},
japonia:{sky:['#f2d7c6','#eab0a2','#d97a78'],moon:['#d8323a',.5,.38,24],far:['peaks','#a65a68'],near:['pagoda','#3a1c34'],gr:'#2c1428',fx:['petals','birds'],mv:'walk'},
odkrywcy:{sky:['#0f3b34','#2b7a55','#c8d27a'],moon:['#fff0a8',.3,.26,11],far:['temple','#1f5a44'],near:['jungle','#0a241e'],gr:'#081a16',fx:['fog','sparks','birds'],mv:'walk'},
zagadki:{sky:['#161238','#2c2468','#4a3aa0'],fx:['tetro','portal'],mv:'spin'},
historie:{sky:['#35285e','#a85a7c','#ffb98a'],moon:['#fff0cc',.26,.4,12],far:['hills','#6a3d68'],near:['trees','#281a3c'],gr:'#201430',fx:['sparks','clouds'],mv:'float'},
roboty:{sky:['#0c2230','#1c4a58','#4f8a8a'],far:['factory','#163842'],near:['factory','#0a1c24',1],gr:'#07141a',fx:['beams','embers'],mv:'walk'},
kreskowka:{sky:['#4fb4e8','#9adcf0','#ffe3b8'],moon:['#ffe36a',.78,.2,12],far:['hills','#7ac46e'],near:['hills','#4a9e58'],gr:'#3a8248',fx:['clouds','confetti'],mv:'jump'},
siatka:{sky:['#120a2a','#2a1858','#5b2f90'],fx:['stars','road'],mv:''},
czas:{sky:['#07060f','#160f38','#2c1b5c'],fx:['warp'],mv:''}};
const mix=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=h(a),B=h(b);return`rgb(${A.map((v,i)=>v+(B[i]-v)*t|0).join()})`};

function layer(kind,col,lit,w,h,r){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),R=(x,y,a,b)=>g.fillRect(x|0,y|0,Math.ceil(a),Math.ceil(b)),F=x=>g.fillStyle=x;F(col);
  const u=Math.max(1,h/150),ridge=(f)=>{for(let x=0;x<w;x++){const y=f(x);R(x,h-y,1,y)}},per=n=>x=>Math.sin(x/w*Math.PI*2*n);
  const p1=per(1+(r()*2|0)),p2=per(3+(r()*3|0)),p3=per(7+(r()*4|0)),ph=r()*w;
  const step=(a,b,fn)=>{let x=0;while(x<w-2){const s=Math.min(w-x,a+r()*(b-a)|0);fn(x,s);x+=s}};
  const NE=['#ff4fa3','#4fe3ff','#ffd23f','#9a6bff'];
  if(kind==='city'||kind==='neon')step(10*u,24*u,(x,s)=>{const b=h*(.18+r()*.38);F(col);R(x,h-b,s-1,b);if(r()<.4)R(x+s/2,h-b-6*u,1,6*u);if(lit){for(let y=h-b+3;y<h-3;y+=4)for(let q=x+2;q<x+s-3;q+=3)if(r()<.22){F(kind==='neon'?pick(r,NE):'#ffcf6b');R(q,y,1,2)}if(kind==='neon'&&r()<.5){F(pick(r,NE));R(x+1,h-b+4,2,Math.min(b*.4,16*u))}}});
  else if(kind==='ruins')step(8*u,20*u,(x,s)=>{const b=h*(.1+r()*.32);F(col);for(let q=0;q<s-1;q++)R(x+q,h-b+r()*7*u,1,b);if(r()<.5)g.clearRect(x+3|0,h-b*.6|0,Math.max(2,s/3|0),b*.2|0)});
  else if(kind==='hills')ridge(x=>h*(.24+.07*p1(x+ph)+.03*p2(x)));
  else if(kind==='peaks'||kind==='snowy'){const P=[];step(22*u,46*u,(x,s)=>P.push([x+s/2,h*(.25+r()*.3),s*.9]));ridge(x=>Math.max(h*.12,...P.map(([a,b,s])=>b-Math.min(Math.abs(x-a),w-Math.abs(x-a))*b/s)));if(kind==='snowy'){F('#f4f9ff');for(const[a,b,s]of P)for(let q=0;q<b*.32;q++){const hw=q*s/b;R(a-hw,h-b+q,hw*2+1,1+(q>b*.24?r()*3:0))}}}
  else if(kind==='castle'){ridge(x=>h*(.1+.04*p1(x+ph)));const x=w*.3,b=h*.42;R(x,h-b*.7,34*u,b);for(const[a,z,s]of[[-6,1,10],[12,1.25,12],[32,.9,10]]){R(x+a*u,h-b*z,s*u,b*z);for(let q=0;q<s*u/2+2;q++)R(x+a*u-1+q,h-b*z-q*1.6,s*u+2-2*q,2)}F('#ffd98a');for(let i=0;i<9;i++)R(x+(r()*36-2)*u,h-b*(.2+r()*.8),1,2)}
  else if(kind==='dead'||kind==='trees'||kind==='pines'||kind==='palms'||kind==='jungle'){ridge(x=>h*(.07+.02*p1(x+ph)));step(kind==='jungle'?8:16*u,kind==='jungle'?18:40*u,(x,s)=>{const b=h*(.2+r()*.3),a=x+s/2|0;
    if(kind==='pines')for(let q=0;q<b;q++){const z=(q%(8*u))*.55+q*.09;R(a-z,h-b+q,z*2+1,1)}
    else if(kind==='palms'){for(let q=0;q<b;q++)R(a+Math.sin(q/b*1.6)*5*u,h-q,2,1);const X=a+5*u,Y=h-b;for(let k=0;k<6;k++)for(let q=0;q<13*u;q++){const d=k<3?-1:1,e=(k%3)*.35;R(X+d*q,Y-q*(.5-e)+q*q/(16*u),2,2)}}
    else if(kind==='dead'){const br=(X,Y,l,A,z)=>{if(l<3)return;for(let q=0;q<l;q++)R(X+Math.cos(A)*q,Y-Math.sin(A)*q,z,1);const x2=X+Math.cos(A)*l,y2=Y-Math.sin(A)*l;br(x2,y2,l*.62,A+.35+r()*.4,1);br(x2,y2,l*.62,A-.35-r()*.4,1)};br(a,h,b*.5,Math.PI/2,2)}
    else{R(a,h-b*.7,2,b*.7);const z=(kind==='jungle'?11:9)*u*(.7+r()*.6);for(let y=-z;y<z;y++){const q=Math.sqrt(z*z-y*y);R(a-q,h-b*.75+y,q*2+(r()*2|0),1)}if(kind==='jungle'&&r()<.6)R(a+z*.6,h-b*.7,1,b*.4)}})}
  else if(kind==='pyr'){ridge(x=>h*(.12+.03*p1(x+ph)));for(const[a,b]of[[.2,.34],[.42,.24],[.8,.3]])for(let q=0;q<h*b;q++)R(w*a-q*1.15,h-h*b+q-h*.05,q*2.3+1,1)}
  else if(kind==='cacti'){ridge(x=>h*(.08+.03*p1(x+ph)));step(26*u,60*u,(x,s)=>{const b=h*(.16+r()*.12),a=x+s/2;R(a,h-b,3,b);R(a-5,h-b*.75,2,b*.25);R(a-5,h-b*.52,6,2);R(a+6,h-b*.85,2,b*.3);R(a+2,h-b*.6,6,2)})}
  else if(kind==='pagoda'){ridge(x=>h*(.08+.02*p1(x+ph)));const x=w*.68;for(let k=0;k<4;k++){const z=(20-k*4)*u,y=h*.1+k*11*u;R(x-z*.6,h-y-11*u,z*1.2,11*u);for(let q=0;q<4*u;q++)R(x-z-3+q,h-y-10*u-q,(z+3-q)*2,1)}R(x,h-h*.1-56*u,1,12*u)}
  else if(kind==='temple'){ridge(x=>h*(.14+.03*p1(x+ph)));for(let k=0;k<6;k++)R(w*.55-(34-k*5)*u,h*.86-(k+1)*8*u,(34-k*5)*2*u,8*u+h*.2);F('#0a241e');R(w*.55-3*u,h*.86-46*u,6*u,9*u)}
  else if(kind==='isle'){R(0,h*.985,w,h);for(const[a,z]of[[.18,26],[.7,16]])for(let q=0;q<z*u;q++)R(w*a-q*1.7,h-z*u*.6+q*.6,q*3.4,2)}
  else if(kind==='stands'){R(0,h*.42,w,h);F('#ffffff');for(let y=h*.45;y<h*.72;y+=3)for(let x=0;x<w;x+=2)if(r()<.45){F(pick(r,['#e8b58c','#e2473f','#f6f2ff','#ffd23f','#3987e5','#23386a','#23386a']));R(x,y,1,1)}}
  else if(kind==='blocks'){step(12,12.1,(x,s)=>{const b=(1+(r()*3|0))*8;F(col);R(x,h-b,12,b);F('#8fdc78');R(x,h-b,12,2)})}
  else if(kind==='factory')step(16*u,34*u,(x,s)=>{const b=h*(.14+r()*.2);F(col);R(x,h-b,s-1,b);if(r()<.6)R(x+3,h-b-16*u,4*u,16*u);if(lit)for(let q=x+3;q<x+s-4;q+=5){F('#5fd7e8');R(q,h-b+4,3,2)}});
  return c;
}
const LIM=(v,a,b)=>Math.max(a,Math.min(b,v));
function scena(m,w,h,seed){
  const s=SC[m]||SC.siatka,r=rng(m+seed),hz=s.fx.includes('road')?.58:s.fx.includes('sea')?.68:s.gr?1-(s.grh||.1):1,H=h*hz|0;
  const sky=document.createElement('canvas');sky.width=w;sky.height=h;const g=sky.getContext('2d');
  // niebo w pasach z ditheringiem, jak na starych konsolach
  const N=14;for(let y=0;y<H;y++)for(let x=0;x<w;x++){const f=y/H*N,b=Math.min(N,Math.floor(f)+((f%1)>((x+y)%2?.75:.35)?1:0))/N;g.fillStyle=b<.5?mix(s.sky[0],s.sky[1],b*2):mix(s.sky[1],s.sky[2],b*2-1);g.fillRect(x,y,1,1)}
  if(s.gr){g.fillStyle=s.gr;g.fillRect(0,H,w,h)}
  if(s.moon){const[c,mx,my,R,k]=s.moon,u=Math.max(.8,Math.min(w,h)/150),q=R*u,X=mx*w,Y=my*h;for(let y=-q;y<q;y++){const z=Math.sqrt(q*q-y*y);if(k===2&&y>0&&(y|0)%5<2)continue;g.fillStyle=k===1?((y+99|0)%7<3?c:mix(c,'#3a1c40',.35)):c;g.fillRect(X-z|0,Y+y|0,z*2|0,1)}if(k===1){g.fillStyle='#f0d0a0';for(let a=0;a<6.3;a+=.03){const y=Math.sin(a)*q*.35;if(y>-1||Math.abs(Math.cos(a)*q*1.7)>q)g.fillRect(X+Math.cos(a)*q*1.7|0,Y+y+Math.cos(a)*4|0,2,1)}}}
  const L=[];if(s.far)L.push([layer(s.far[0],s.far[1],s.far[2],w*1.5|0,H,r),2]);if(s.near)L.push([layer(s.near[0],s.near[1],s.near[2],w*2|0,H,r),6]);
  const P=n=>Array.from({length:n},()=>({x:r(),y:r(),z:.3+r()*.7,a:r()*6.28,c:r()})),dens=LIM(w*h/36000,.5,1.6);
  const FX=s.fx.map(f=>[f,P(Math.round(({rain:90,stars:80,snow:90,fog:7,eyes:5,embers:36,sparks:26,confetti:46,petals:36,birds:5,clouds:5,coins:6,dust:40,warp:110,tetro:9,search:2,beams:3,tracer:3,meteor:2,sea:1,road:1,hex:1,portal:1,lamp:1,flood:1,bolt:1})[f]*(['rain','stars','snow','warp','dust'].includes(f)?dens:1)))]);
  const sp=SPR[m],SC2=Math.max(1,Math.round(Math.min(w,h)/85));
  const spr=(G,X,Y,k,flip,F=sp)=>{for(let y=0;y<F.length;y++)for(let x=0;x<F[y].length;x++){const c=COL[F[y][flip?F[y].length-1-x:x]];if(c){G.fillStyle=c;G.fillRect(X+x*k|0,Y+y*k|0,k,k)}}};
  return(G,t,hit=0)=>{
    G.drawImage(sky,0,0);
    const R=(c,x,y,a,b)=>{G.fillStyle=c;G.fillRect(x|0,y|0,a,b)},wr=(v,n)=>((v%n)+n)%n;
    const back=new Set(['stars','meteor','clouds','search','flood','bolt','beams','birds','warp','sun']);
    const fx=(f,P)=>{
      if(f==='rain')for(const p of P){const y=wr(p.y*h+t*150*p.z,h);R(`rgba(190,210,255,${.25+p.z*.35})`,wr(p.x*w-t*22,w),y,1,4*p.z+1)}
      else if(f==='stars')for(const p of P){const b=.35+.65*Math.abs(Math.sin(t*p.z*1.6+p.a));R(`rgba(255,255,255,${b*p.z})`,wr(p.x*w-t*p.z*2,w),p.y*H*.85,p.z>.85?2:1,p.z>.85?2:1)}
      else if(f==='warp')for(const p of P){const d=wr(p.y+t*.35*p.z,1),e=d*d*Math.max(w,h)*.75,X=w/2+Math.cos(p.a)*e,Y=h/2+Math.sin(p.a)*e;R(p.c<.2?'#ffd23f':p.c<.4?'#7fe3ff':'#fff',X,Y,1+d*3|0,1+d*3|0)}
      else if(f==='snow')for(const p of P)R('#fff',wr(p.x*w+Math.sin(t+p.a)*5-t*6*p.z,w),wr(p.y*h+t*20*p.z,h),p.z>.7?2:1,p.z>.7?2:1);
      else if(f==='embers')for(const p of P)R(p.c<.5?'#ff9a3c':'#ffd98a',wr(p.x*w+Math.sin(t*1.4+p.a)*6,w),h-wr(p.y*h+t*18*p.z,h),1,1);
      else if(f==='sparks')for(const p of P){const b=Math.sin(t*2*p.z+p.a);if(b>0)R(`rgba(255,240,150,${b})`,wr(p.x*w+Math.sin(t*.6+p.a)*9,w),h*.3+p.y*h*.6+Math.cos(t*.5+p.a)*6,b>.7?2:1,b>.7?2:1)}
      else if(f==='dust')for(const p of P)R('rgba(255,225,170,.6)',wr(p.x*w+t*40*p.z,w),h*.55+p.y*h*.45,2,1);
      else if(f==='fog')for(const p of P){const y=h*(.62+p.y*.3),l=w*(.4+p.z*.5),x=wr(p.x*w*2+t*7*p.z,w*2)-l;G.fillStyle='rgba(210,225,215,.09)';for(let k=0;k<4;k++)G.fillRect(x+k*7|0,y+k*3|0,l-k*14,3)}
      else if(f==='confetti'||f==='petals')for(const p of P)R(f==='petals'?(p.c<.5?'#ffd3de':'#f08aa6'):['#ffd23f','#e2473f','#3987e5','#3fae5a','#e87bb0'][p.c*5|0],wr(p.x*w+Math.sin(t*1.7+p.a)*8+(f==='petals'?t*14:0),w),wr(p.y*h+t*22*p.z,h),2,Math.sin(t*5+p.a)>0?2:1);
      else if(f==='birds')for(const p of P){const x=wr(p.x*w+t*9*p.z,w+20)-10,y=H*(.12+p.y*.3)+Math.sin(t+p.a)*3,q=Math.sin(t*7+p.a)>0?-1:1;R('rgba(20,12,35,.8)',x,y,1,1);R('rgba(20,12,35,.8)',x-2,y+q,2,1);R('rgba(20,12,35,.8)',x+1,y+q,2,1)}
      else if(f==='clouds')for(const p of P){const z=10+p.z*16,x=wr(p.x*w*1.4+t*4*p.z,w*1.4)-z*1.5,y=H*(.06+p.y*.38);G.fillStyle='rgba(255,255,255,.75)';G.fillRect(x|0,y|0,z*2|0,z*.35|0);G.fillRect(x+z*.4|0,y-z*.25|0,z|0,z*.3|0);}
      else if(f==='coins')for(const p of P){const x=wr(p.x*w-t*14,w),y=H*.42+p.y*H*.2,q=Math.abs(Math.sin(t*3+p.a))*5;R('#ffd23f',x-q/2,y,Math.max(1,q),6);R('#d9a400',x,y+1,1,4)}
      else if(f==='meteor')for(const p of P){const q=wr(t*.16+p.a,1);if(q<.25)for(let k=0;k<12;k++)R(`rgba(255,255,255,${1-k/12})`,p.x*w+q*4*w*.6-k*2,p.y*h*.4+q*4*h*.3-k,2,1)}
      else if(f==='eyes')P.forEach(p=>{if(Math.sin(t*.8+p.a)>.2&&Math.sin(t*5+p.a*9)>-.96){const x=p.x*w,y=H*(.7+p.y*.24);R('#ffe14a',x,y,2,1);R('#ffe14a',x+4,y,2,1)}});
      else if(f==='bolt'){const q=wr(t,7.3);if(q<.12||q>.2&&q<.26)R('rgba(220,240,255,.35)',0,0,w,h)}
      else if(f==='search'||f==='flood'||f==='beams')P.concat(f==='flood'?[{x:.1,a:1},{x:.9,a:3}]:[]).forEach((p,i)=>{const X=f==='flood'?(i%2?w*.93:w*.07):p.x*w,A=f==='flood'?(i%2?2.2:.95):Math.PI/2+Math.sin(t*.5+p.a)*.6,up=f==='flood'?1:-1,Y=f==='flood'?h*.12:H;G.fillStyle=f==='beams'?['rgba(255,79,163,.13)','rgba(79,227,255,.13)','rgba(154,107,255,.15)'][i%3]:'rgba(255,245,200,.13)';G.beginPath();G.moveTo(X,Y);G.lineTo(X+Math.cos(A-.09)*h*1.3,Y+up*Math.sin(A-.09)*h*1.3);G.lineTo(X+Math.cos(A+.09)*h*1.3,Y+up*Math.sin(A+.09)*h*1.3);G.fill();if(f==='flood')R('#fff',X-5,Y-3,10,4)});
      else if(f==='tracer')for(const p of P){const q=wr(t*.7+p.a,1.6);if(q<1)R('#ffe58a',q*w,H*(.35+p.y*.3)-q*12,7,1)}
      else if(f==='lamp'){const x=wr(w*.22-t*6*0,w);G.fillStyle='rgba(255,220,130,.16)';G.beginPath();G.moveTo(x+6,H*.58);G.lineTo(x-14,h);G.lineTo(x+32,h);G.fill();R('#05050f',x-6,H*.56,2,h);R('#05050f',x-6,H*.56,14,2);R('#ffe7a0',x+4,H*.56+2,5,2)}
      else if(f==='sea'){for(let y=H;y<h;y++){const q=(y-H)/(h-H);G.fillStyle=mix('#2f8f98','#0b2f48',q);G.fillRect(0,y,w,1);if((y-H)%5===0)for(let x=0;x<w;x+=16){const o=Math.sin(t*1.2+y+x)*6;R(`rgba(255,240,200,${.5-q*.35})`,wr(x+o+t*8*q+(y*7%16),w),y,5+q*5,1)}}}
      else if(f==='road'){for(let y=H;y<h;y++){const q=(y-H)/(h-H),z=1/(q+.08);G.fillStyle=(z*1.6+t*3.2)%2<1?'#2a0f4a':'#34145c';G.fillRect(0,y,w,1);if(m==='wyscigi'){const rw=w*(.04+q*.42);R((z*3+t*6)%2<1?'#fff':'#e2473f',w/2-rw-2-q*3,y,2+q*4,1);R((z*3+t*6)%2<1?'#fff':'#e2473f',w/2+rw,y,2+q*4,1);G.fillStyle='#1a1030';G.fillRect(w/2-rw|0,y,rw*2|0,1);if((z*2+t*5)%2<1)R('#ffd23f',w/2-q*2,y,1+q*3,1)}}
        if(m!=='wyscigi'){G.fillStyle='rgba(232,123,176,.55)';for(let k=0;k<14;k++){const q=wr(k/14+t*.05,1);G.fillRect(0,H+q*q*(h-H)|0,w,1)}for(let k=-9;k<=9;k++)for(let y=0;y<h-H;y++)G.fillRect(w/2+k*(6+y*.55)|0,H+y,1,1)}}
      else if(f==='hex'){const z=Math.max(9,Math.min(w,h)/14),q=rng(seed);for(let j=-1;j<h/(z*1.5)+1;j++)for(let i=-1;i<w/(z*1.74)+1;i++){const v=q(),X=i*z*1.74+(j%2?z*.87:0),Y=j*z*1.5+(t*2%0||0);const c=v<.28?'#1f6f86':v<.55?'#3f8f55':v<.75?'#77a04e':v<.88?'#b59a5a':'#7d8791';G.fillStyle=c;G.beginPath();for(let k=0;k<6;k++){const A=Math.PI/3*k+Math.PI/6;G.lineTo(X+Math.cos(A)*(z-1),Y+Math.sin(A)*(z-1))}G.fill();if(v>.9){R('#fff',X-1,Y-4,3,2);R('#565f69',X-3,Y-2,7,4)}else if(v>.62&&v<.75){R('#1d5a33',X-3,Y-2,2,4);R('#1d5a33',X+2,Y-3,2,5)}else if(v>.5&&v<.55){R('#f6f2ff',X-3,Y-1,3,3);R('#e2473f',X-3,Y-3,3,2);R('#f6f2ff',X+1,Y,3,3);R('#e2473f',X+1,Y-2,3,2)}}G.fillStyle='rgba(10,20,40,.28)';const cx=wr(t*8,w*1.6)-w*.3;G.fillRect(cx|0,0,w*.3|0,h)}
      else if(f==='tetro'){const T=[['###','.#.'],['##','##'],['####'],['#..','###'],['.##','##.']];for(const p of P){const q=T[p.c*5|0],z=3+p.z*4|0,y=wr(p.y*h+t*13*p.z,h+40)-30;G.fillStyle=['#d55181','#3987e5','#ffd23f','#199e70','#c98500'][p.c*5|0];q.forEach((l,j)=>[...l].forEach((c,i)=>{if(c==='#')G.fillRect(p.x*w+i*z|0,y+j*z|0,z-1,z-1)}))}}
      else if(f==='portal')for(const[X,c]of[[.16,'#3fa9ff'],[.84,'#ff9a3c']])for(let a=0;a<6.28;a+=.06){const q=1+.08*Math.sin(a*6+t*5);R(c,w*X+Math.cos(a)*h*.05*q,h*.72+Math.sin(a)*h*.13*q,2,2)}
    };
    for(const[f,P]of FX)if(back.has(f))fx(f,P);
    for(const[c,v]of L){const x=-wr(t*v,c.width);G.drawImage(c,x|0,H-c.height);if(x+c.width<w)G.drawImage(c,(x|0)+c.width,H-c.height)}
    const k=SC2;if(sp&&s.mv){const sw=sp[0].length*k,sh=sp.length*k,tr=w+sw*2,mv=s.mv,bob=(Math.sin(t*9)>0?k:0);let X=wr(t*15,tr)-sw,Y=h-sh-h*.02;
      if(mv==='walk')for(let i=0;i<(m==='zombie'?3:1);i++)spr(G,wr(t*(12-i)+i*w*.3,tr)-sw,Y-bob*(i%2?-1:1)*.5-(i*3),k,false);
      else if(mv==='march')for(let i=0;i<4;i++)spr(G,wr(t*9+i*w*.27,tr)-sw,h*(.3+.17*i)-bob,k,false);
      else if(mv==='drive')spr(G,wr(t*30,tr)-sw,Y+(bob?1:0),k,m==='gangsterzy');
      else if(mv==='fly')spr(G,wr(t*26,tr)-sw,h*.3+Math.sin(t*1.3)*h*.05,k,false);
      else if(mv==='float')spr(G,w*(.5+.38*Math.sin(t*.32))-sw/2,h*(.6)+Math.sin(t*1.6)*h*.05,k,false);
      else if(mv==='sail'){for(const[f,P]of FX)if(f==='sea')fx(f,P);spr(G,wr(t*8,tr)-sw,H-sh+k*2+Math.sin(t*1.5)*2,k,false)}
      else if(mv==='bounce'){const q=Math.abs(Math.sin(t*2.1));for(const[f,P]of FX)if(f==='confetti')fx(f,P);R('rgba(0,0,0,.3)',X,h-3*k,sw,k);spr(G,X,h-sh-3*k-q*h*.3,k,Math.sin(t*6)>0)}
      else if(mv==='race'){for(const[f,P]of FX)if(f==='road')fx(f,P);spr(G,w/2-sw/2+Math.sin(t*.9)*w*.1,h-sh-h*.05+(bob?1:0),k,false)}
      else if(mv==='jump'){const q=wr(t*.9,1);spr(G,X,H-sh-(m==='retro'?16:0)-(q<.6?Math.sin(q/.6*Math.PI)*h*.17:0)+(m==='kreskowka'?h*.05:0),k,false)}
      else if(mv==='ski'){const q=wr(t*.16,1);spr(G,q*tr-sw,h*(.32+q*q*.45)-sh/2,k,false)}
      else if(mv==='spin')spr(G,w*(.5+.3*Math.sin(t*.5)),h*(.5+.25*Math.cos(t*.7)),k,Math.sin(t)>0)}
    for(const[f,P]of FX)if(!back.has(f)&&!(s.mv==='sail'&&f==='sea')&&!(s.mv==='race'&&f==='road'))fx(f,P);
    if(hit>0)R(`rgba(255,255,255,${hit*.12})`,0,0,w,h);
  };
}
// tło z okładki: duże piksele z grafiki samej gry, powoli płynące
function okladka(im,w,h){
  const n=26,m=Math.round(n*(im.naturalHeight||4)/(im.naturalWidth||3))||34,c=document.createElement('canvas');c.width=n;c.height=m;c.getContext('2d').drawImage(im,0,0,n,m);
  return(G,t,hit=0)=>{const z=Math.max(w/n,h/m)*1.25;G.imageSmoothingEnabled=false;G.drawImage(c,(w-n*z)/2+Math.sin(t*.21)*w*.08,(h-m*z)/2+Math.cos(t*.17)*h*.06,n*z,m*z);G.fillStyle='rgba(20,10,42,.5)';G.fillRect(0,0,w,h);for(let y=(t*6|0)%4;y<h;y+=4){G.fillStyle='rgba(0,0,0,.13)';G.fillRect(0,y,w,1)}if(hit>0){G.fillStyle=`rgba(255,255,255,${hit*.12})`;G.fillRect(0,0,w,h)}};
}
const plakat=(cv,c)=>scena(motywy(c)[0].m,cv.width,cv.height,c.y)(cv.getContext('2d'),6);

// ---- muzyka: własny syntezator, utwór układany z ziarna roku ----
const MOOD={ // tempo, skala, postępy akordów (stopnie), brzmienia, perkusja, swing
noir:{bpm:88,sc:[0,2,3,5,7,8,10],pr:[[0,3,4,0],[5,1,4,0],[0,5,1,4]],lead:'vibes',arp:'epiano',bass:'round',dr:'jazz',sw:.3,root:50},
synth:{bpm:108,sc:[0,2,3,5,7,8,10],pr:[[0,5,2,6],[0,3,5,6],[5,6,0,0]],lead:'saw',arp:'pluck',bass:'octave',dr:'four',sw:0,root:45},
space:{bpm:92,sc:[0,2,4,6,7,9,11],pr:[[0,1,0,4],[0,4,1,2],[5,1,0,0]],lead:'bell',arp:'pluck',bass:'round',dr:'half',sw:0,root:48},
spooky:{bpm:82,sc:[0,2,3,5,7,8,11],pr:[[0,5,3,4],[0,1,4,0],[0,3,5,4]],lead:'bell',arp:'music',bass:'round',dr:'slow',sw:0,root:49},
epic:{bpm:112,sc:[0,2,3,5,7,8,10],pr:[[0,5,2,6],[0,6,5,6],[5,2,3,6]],lead:'brass',arp:'pluck',bass:'drive',dr:'toms',sw:0,root:50},
march:{bpm:116,sc:[0,2,3,5,7,9,10],pr:[[0,3,0,6],[0,6,3,4],[2,6,0,4]],lead:'brass',arp:'epiano',bass:'drive',dr:'march',sw:0,root:50},
tropic:{bpm:104,sc:[0,2,4,5,7,9,11],pr:[[0,3,4,3],[0,5,3,4],[3,4,0,5]],lead:'marimba',arp:'epiano',bass:'hop',dr:'latin',sw:.08,root:48},
chip:{bpm:136,sc:[0,2,4,5,7,9,11],pr:[[0,4,5,3],[0,3,4,4],[5,3,0,4]],lead:'square',arp:'chip',bass:'octave',dr:'four',sw:0,root:48},
cozy:{bpm:80,sc:[0,2,4,5,7,9,11],pr:[[0,5,3,4],[3,4,2,5],[0,2,3,3]],lead:'epiano',arp:'music',bass:'round',dr:'lofi',sw:.24,root:53},
desert:{bpm:96,sc:[0,1,4,5,7,8,10],pr:[[0,1,0,1],[0,3,1,0],[5,1,0,0]],lead:'pluckl',arp:'pluck',bass:'hop',dr:'latin',sw:0,root:52},
east:{bpm:90,sc:[0,2,3,7,8],pr:[[0,3,0,2],[0,2,3,0],[3,2,0,0]],lead:'pluckl',arp:'music',bass:'round',dr:'toms',sw:0,root:50}};
const DR={ // 16 kroków: stopa, werbel, hi-hat
four:['x...x...x...x...','....x.......x...','..x...x...x...x.'],half:['x.........x.....','........x.......','x.x.x.x.x.x.x.x.'],slow:['x.......x.x.....','........x.......','....x.......x..x'],
jazz:['x.........x.....','....x..x....x..x','x...x.x.x...x.x.'],lofi:['x......x..x.....','....x.......x...','x.x.x.x.x.x.x.xx'],latin:['x..x....x..x....','...x..x....x..x.','x.xxx.xxx.xxx.xx'],
toms:['x..x..x.x..x..x.','....x.......x.x.','x...x...x...x...'],march:['x...x...x...x...','x.xxx.x.x.xxxxxx','..x...x...x...x.']};
function utwor(mood,seed){
  const o=MOOD[mood],r=rng('muz'+seed+mood),n=o.sc.length,root=o.root+(r()*5|0)-2,bpm=o.bpm+(r()*9|0)-4;
  const mid=d=>root+12*Math.floor(d/n)+o.sc[((d%n)+n)%n];
  const A=pick(r,o.pr),B=pick(r,o.pr.filter(x=>x!==A));
  const RY=['x..x..x.x...x...','x...x.x...x.x...','x.....x.x..x..x.','..x.x...x.x.x...','x...x...x.x.x.x.'];
  // melodia: motyw rytmiczny, dźwięki akordu na mocnych częściach, pochody między nimi; forma a a b a'
  const mel=pr=>{const r1=pick(r,RY),r2=pick(r,RY),con=[0,0,0,0].map(()=>Array.from({length:16},()=>r()));let cur=n+pr[0];const bars=[];
    for(let b=0;b<8;b++){const ch=pr[b%4],kind=b%4===2?1:0,rh=kind?r2:r1,out=[];for(let i=0;i<16;i++){if(rh[i]!=='x'||(b===7&&i>8))continue;const q=con[kind][i],tones=[0,2,4,7].map(x=>x+ch+n-(n===5?0:0));let d;if(i%8===0||b===7){d=tones.reduce((a,x)=>Math.abs(x-cur)<Math.abs(a-cur)?x:a)+(q>.8&&i?2:0)}else d=cur+(q<.35?-1:q<.7?1:q<.85?2:-2);d=LIM(d,n-1,n*2+3);cur=d;out[i]=d}bars.push(out)}
    bars[7]=[];bars[7][0]=n;bars[7][6]=n+4;return bars};
  return{o,bpm,mid,A,B,mA:mel(A),mB:mel(B),arp:pick(r,[[0,2,4,7,4,2,4,7],[0,4,2,4,7,4,2,4],[0,2,4,2,7,4,2,0],[4,2,0,2,4,7,4,2]])};
}
function syntezator(ac,out){
  const master=ac.createGain(),cmp=ac.createDynamicsCompressor(),dry=ac.createGain(),rev=ac.createConvolver(),rg=ac.createGain(),dl=ac.createDelay(1),fb=ac.createGain(),dg=ac.createGain(),duck=ac.createGain();
  master.gain.value=.8;cmp.threshold.value=-16;cmp.ratio.value=4;cmp.release.value=.2;rg.gain.value=.5;fb.gain.value=.36;dg.gain.value=.5;
  const n=ac.sampleRate*2.4|0,b=ac.createBuffer(2,n,ac.sampleRate),rr=rng('pogłos');for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=.35*((rr()*2-1)-l);d[i]=l*Math.pow(1-i/n,2.6)}}rev.buffer=b;
  duck.connect(dry);dry.connect(master);rev.connect(rg).connect(master);dl.connect(fb).connect(dl);dl.connect(dg).connect(master);dg.connect(rev);master.connect(cmp).connect(out);
  const nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rr()*2-1;
  const hz=m=>440*2**((m-69)/12);
  const env=(t,a,d,v,to=duck,wet=0,echo=0)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setTargetAtTime(0,t+a,d);g.connect(to);const s=(x,q)=>{if(x){const y=ac.createGain();y.gain.value=x;g.connect(y).connect(q)}};s(wet,rev);s(echo,dl);return g};
  const osc=(type,f,t,end,to,det=0)=>{const o=ac.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(to);o.start(t);o.stop(end);return o};
  const filt=(type,f,q,to)=>{const x=ac.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(to);return x};
  const fm=(m,t,ratio,idx,d,v,wet,echo)=>{const g=env(t,.004,d,v,dry,wet,echo),c=osc('sine',hz(m),t,t+d*6,g),mg=ac.createGain();mg.gain.setValueAtTime(hz(m)*idx,t);mg.gain.setTargetAtTime(0,t,d*.6);mg.connect(c.frequency);osc('sine',hz(m)*ratio,t,t+d*6,mg)};
  const I={
    vibes:(m,t,l,v)=>fm(m,t,4,.8,.45,v*.3,.5,.25),bell:(m,t,l,v)=>fm(m+12,t,3.5,1.1,.55,v*.2,.7,.4),epiano:(m,t,l,v)=>fm(m,t,1,1.1,.4,v*.26,.35,.12),marimba:(m,t,l,v)=>fm(m,t,3.9,.9,.13,v*.42,.3,.15),music:(m,t,l,v)=>fm(m+12,t,7,.35,.35,v*.15,.6,.35),
    pluck:(m,t,l,v)=>{const g=env(t,.003,.11,v*.17,duck,.25,.35),f=filt('lowpass',3200,3,g);f.frequency.setTargetAtTime(500,t,.08);osc('sawtooth',hz(m),t,t+.8,f,-5);osc('sawtooth',hz(m),t,t+.8,f,6)},
    pluckl:(m,t,l,v)=>{const g=env(t,.003,.28,v*.34,dry,.4,.3),f=filt('lowpass',3800,2,g);f.frequency.setTargetAtTime(700,t,.16);osc('triangle',hz(m),t,t+1.8,f);osc('sawtooth',hz(m),t,t+1.8,f,4)},
    chip:(m,t,l,v)=>{const g=env(t,.002,.07,v*.1,dry,.1,.25);osc('square',hz(m),t,t+.5,g)},
    square:(m,t,l,v)=>{const g=env(t,.006,Math.max(.1,l*.5),v*.13,dry,.2,.3),o=osc('square',hz(m),t,t+l+1.2,g),vb=ac.createGain();vb.gain.value=5;vb.connect(o.detune);osc('sine',5.6,t+.12,t+l+1.2,vb)},
    saw:(m,t,l,v)=>{const g=env(t,.012,Math.max(.14,l*.55),v*.12,dry,.35,.4),f=filt('lowpass',2600,1.5,g);osc('sawtooth',hz(m),t,t+l+1.4,f,-8);osc('sawtooth',hz(m),t,t+l+1.4,f,8);osc('square',hz(m)/2,t,t+l+1.4,f)},
    brass:(m,t,l,v)=>{const g=env(t,.04,Math.max(.18,l*.6),v*.14,dry,.5,.12),f=filt('lowpass',500,1,g);f.frequency.linearRampToValueAtTime(2400,t+.09);f.frequency.setTargetAtTime(900,t+.1,.25);osc('sawtooth',hz(m),t,t+l+1.6,f,-7);osc('sawtooth',hz(m),t,t+l+1.6,f,7);osc('sawtooth',hz(m)/2,t,t+l+1.6,f)},
    pad:(m,t,l,v)=>{const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.055,t+l*.35);g.gain.setValueAtTime(v*.055,t+l*.8);g.gain.linearRampToValueAtTime(0,t+l*1.25);g.connect(duck);const w=ac.createGain();w.gain.value=.6;g.connect(w).connect(rev);const f=filt('lowpass',900,.6,g);f.frequency.linearRampToValueAtTime(1700,t+l*.6);f.frequency.linearRampToValueAtTime(800,t+l*1.2);for(const d of[-11,0,11])osc('sawtooth',hz(m),t,t+l*1.3,f,d)},
    bass:(m,t,l,v,k)=>{const g=env(t,.006,Math.max(.08,l*.5),v*.34,duck),f=filt('lowpass',k==='round'?480:1000,2,g);if(k!=='round')f.frequency.setTargetAtTime(260,t,.1);osc(k==='round'?'triangle':'sawtooth',hz(m),t,t+l+.8,f);osc('sine',hz(m),t,t+l+.8,g)}};
  const noise=(t,d,v,type,f,q=1,wet=0)=>{const s=ac.createBufferSource();s.buffer=nb;s.connect(filt(type,f,q,env(t,.001,d,v,dry,wet)));s.start(t,(t*7.3)%.5,.6)};
  const drum={k:(t,v,s)=>{const g=env(t,.002,s?.16:.1,v*.75,dry),o=osc('sine',150,t,t+.8,g);o.frequency.setTargetAtTime(44,t,.032);duck.gain.setValueAtTime(s?.8:.6,t);duck.gain.setTargetAtTime(1,t+.02,.09)},
    s:(t,v,kind)=>{if(kind==='toms'){const g=env(t,.002,.13,v*.5,dry,.4),o=osc('sine',210,t,t+.9,g);o.frequency.setTargetAtTime(85,t,.06);return}const soft=kind==='jazz'||kind==='lofi'||kind==='latin';noise(t,soft?.05:.09,v*(soft?.16:.34),'bandpass',kind==='latin'?2600:1900,.7,soft?.15:.35);if(!soft){const g=env(t,.002,.05,v*.22,dry);osc('triangle',190,t,t+.4,g)}},
    h:(t,v,open)=>noise(t,open?.09:.025,v*.13,'highpass',7800)};
  return{I,drum,dl,master};
}
function planer(ac,out,mood,seed){
  const S=syntezator(ac,out),T=utwor(mood,seed),{o}=T,st=60/T.bpm/4,D=DR[o.dr];S.dl.delayTime.value=st*3;const hr=rng('los'+seed);
  // wejścia warstw: 4 takty wstępu, 4 z basem, potem całość z oddechem co 32 takty
  const lay=bar=>{if(bar<4)return{};if(bar<8)return{b:1,h:1};const q=(bar-8)%32;return q>=24&&q<28?{m:1}:{b:1,h:1,d:1,m:(q>>3)%2===0||q>=16||q<4}};
  const krok=(s,t)=>{const i=s%16,bar=s/16|0,sec=((bar/8|0)%3===2),pr=sec?T.B:T.A,ch=pr[bar%4],L=lay(bar),tt=t+(i%2?st*o.sw:0),hum=.86+hr()*.2,N=T.mid;
    if(i===0){const v=[0,2,4].map(x=>{let m=N(ch+x)+12;while(m>70)m-=12;while(m<56)m+=12;return m});new Set(v).forEach(m=>S.I.pad(m,t,st*16,1))}
    if(i%2===0){const a=T.arp[i/2];S.I[o.arp](N(ch+a)+12,tt,st*2,hum*(L.d?.8:1))}
    if(L.b){const B=o.bass,R=N(ch)-12-(N(ch)>54?12:0)+(N(ch)-12<34?12:0);
      if(B==='octave'){if(i%2===0)S.I.bass(R+(i%4===2?12:0),tt,st*1.6,.8)}else if(B==='drive'){if([0,3,6,8,11,14].includes(i))S.I.bass(R+(i===14?7:0),tt,st*2.2,.85)}else if(B==='hop'){if([0,3,8,11].includes(i))S.I.bass(R+(i%8===3?7:0),tt,st*3,.95)}else if([0,7,10].includes(i))S.I.bass(R+(i===7?7:i===10?12:0),tt,st*5,1,'round')}
    if(L.d){const soft=['jazz','lofi','slow','half'].includes(o.dr);if(D[0][i]==='x')S.drum.k(t,soft?.75:.95,soft);if(D[1][i]==='x')S.drum.s(tt,(i===4||i===12||o.dr==='slow'||o.dr==='half')?hum:hum*.5,o.dr);if(bar%8===7&&i>11&&!soft)S.drum.s(t,.3+(i-11)*.12,o.dr)}
    if(L.h&&D[2][i]==='x')S.drum.h(tt,hum*(i%4===2?1:.7),i===14&&bar%4===3);
    if(L.m){const x=(sec?T.mB:T.mA)[bar%8],d=x[i];if(d!==undefined){let l=1;while(i+l<16&&x[i+l]===undefined)l++;S.I[o.lead](N(d)+(o.lead==='brass'?0:12),tt,Math.min(l,6)*st,hum)}}
  };
  return{krok,st,S,T,ac};
}
function graMuzyka(mood,seed){
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const ac=new AC,vol=ac.createGain();vol.gain.value=.001;vol.connect(ac.destination);vol.gain.linearRampToValueAtTime(.75,ac.currentTime+1.2);
  const p=planer(ac,vol,mood,seed);let s=0,next=ac.currentTime+.12,off=false;ac.resume?.();
  const id=setInterval(()=>{if(ac.state!=='running')return;if(next<ac.currentTime-.4)next=ac.currentTime+.05;while(next<ac.currentTime+.3){p.krok(s++,next);next+=p.st}},60);
  return{beat:()=>{const b=p.st*4,x=((ac.currentTime-(next-s*p.st))%b+b)%b/b;return ac.state==='running'&&s>128?Math.max(0,1-x*3):0},
    cicho:q=>{off=q;vol.gain.cancelScheduledValues(ac.currentTime);vol.gain.setTargetAtTime(q?0:.75,ac.currentTime,.08)},
    pauza:q=>q?ac.suspend():ac.resume(),
    akcent:()=>{if(ac.state==='running'&&!off){const b=p.T,ch=b.A[(s/16|0)%4];[0,2,4,7].forEach((d,i)=>p.S.I.music(b.mid(ch+d+7),ac.currentTime+.02+i*.05,.2,1.3))}},
    stop:()=>{clearInterval(id);vol.gain.cancelScheduledValues(ac.currentTime);vol.gain.setTargetAtTime(0,ac.currentTime,.15);setTimeout(()=>ac.close(),900)}};
}

// ---- miejsca akcji z kategorii Wikipedii ----
const GDZIE={'London':'Londyn','England':'Anglia','the United Kingdom':'Wielka Brytania','Scotland':'Szkocja','Ireland':'Irlandia','Wales':'Walia','Paris':'Paryż','France':'Francja','Germany':'Niemcy','Berlin':'Berlin','Italy':'Włochy','Rome':'Rzym','Venice':'Wenecja','Sicily':'Sycylia','Spain':'Hiszpania','Portugal':'Portugalia','Greece':'Grecja','Switzerland':'Szwajcaria','Austria':'Austria','the Netherlands':'Holandia','Amsterdam':'Amsterdam','Poland':'Polska','Warsaw':'Warszawa','Kraków':'Kraków','the Czech Republic':'Czechy','Prague':'Praga','Romania':'Rumunia','Hungary':'Węgry','Ukraine':'Ukraina','Russia':'Rosja','Moscow':'Moskwa','the Soviet Union':'ZSRR','Siberia':'Syberia','Norway':'Norwegia','Sweden':'Szwecja','Iceland':'Islandia','Denmark':'Dania','Finland':'Finlandia','Turkey':'Turcja','Istanbul':'Stambuł','Egypt':'Egipt','ancient Egypt':'starożytny Egipt','Africa':'Afryka','Morocco':'Maroko','Libya':'Libia','Madagascar':'Madagaskar','Iraq':'Irak','Iran':'Iran','the Middle East':'Bliski Wschód','Syria':'Syria','Afghanistan':'Afganistan','India':'Indie','Nepal':'Nepal','Tibet':'Tybet','the Himalayas':'Himalaje','China':'Chiny','Hong Kong':'Hongkong','Shanghai':'Szanghaj','Japan':'Japonia','Tokyo':'Tokio','feudal Japan':'feudalna Japonia','Vietnam':'Wietnam','Thailand':'Tajlandia','Bangkok':'Bangkok','Indonesia':'Indonezja','the Philippines':'Filipiny','Singapore':'Singapur','South Korea':'Korea Południowa','North Korea':'Korea Północna','Australia':'Australia','Antarctica':'Antarktyda','the Arctic':'Arktyka','Canada':'Kanada','the United States':'Stany Zjednoczone','New York City':'Nowy Jork','New York (state)':'stan Nowy Jork','Los Angeles':'Los Angeles','San Francisco':'San Francisco','California':'Kalifornia','Chicago':'Chicago','Miami':'Miami','Florida':'Floryda','Las Vegas':'Las Vegas','Nevada':'Nevada','Texas':'Teksas','Louisiana':'Luizjana','New Orleans':'Nowy Orlean','Washington, D.C.':'Waszyngton','Washington (state)':'stan Waszyngton','Seattle':'Seattle','Boston':'Boston','Massachusetts':'Massachusetts','Maine':'Maine','Colorado':'Kolorado','Oregon':'Oregon','Wyoming':'Wyoming','Alaska':'Alaska','Detroit':'Detroit','Philadelphia':'Filadelfia','West Virginia':'Wirginia Zachodnia','Georgia (U.S. state)':'Georgia','Pennsylvania':'Pensylwania','Hawaii':'Hawaje','Mexico':'Meksyk','Mexico City':'miasto Meksyk','Cuba':'Kuba','Havana':'Hawana','the Caribbean':'Karaiby','Jamaica':'Jamajka','Brazil':'Brazylia','Rio de Janeiro':'Rio de Janeiro','Peru':'Peru','Colombia':'Kolumbia','Argentina':'Argentyna','Chile':'Chile','Panama':'Panama','South America':'Ameryka Południowa','Europe':'Europa','the Moon':'Księżyc','Mars':'Mars','outer space':'kosmos','Atlantis':'Atlantyda','hell':'piekło','the Middle Ages':'średniowiecze','the Viking Age':'epoka wikingów','Victorian England':'wiktoriańska Anglia','the Victorian era':'epoka wiktoriańska','the future':'przyszłość','castles':'zamki','forests':'lasy','hospitals':'szpitale','prisons':'więzienia','psychiatric hospitals':'szpitale psychiatryczne','amusement parks':'wesołe miasteczka','schools':'szkoły','fictional countries':'wymyślone kraje','fictional islands':'wymyślone wyspy','Roman Egypt':'rzymski Egipt','abandoned buildings and structures':'opuszczone budynki','haunted houses':'nawiedzone domy','the Wild West':'Dziki Zachód','hotels':'hotele','museums':'muzea','underground':'podziemia','space stations':'stacje kosmiczne','World War I':'I wojna światowa','World War II':'II wojna światowa','the Cold War':'zimna wojna','the Vietnam War':'wojna w Wietnamie','ships':'statki','trains':'pociągi','the Pacific Ocean':'Pacyfik','the Atlantic Ocean':'Atlantyk'};
const gdzie=s=>{const d=/^the (?:(early|mid|late)-?)?(1[89]|20)(\d)0s$/.exec(s);if(d)return`lata ${d[3]}0. ${d[2]==='19'?'XX':d[2]==='18'?'XIX':'XXI'} w.`;const c=/^the (\d+)(?:st|nd|rd|th)(?:-| )century$/.exec(s);if(c)return({15:'XV',16:'XVI',17:'XVII',18:'XVIII',19:'XIX',20:'XX',21:'XXI',22:'XXII',23:'XXIII',24:'XXIV',25:'XXV'}[c[1]]||c[1])+' wiek';return GDZIE[s]};

// ---- plansze ----
const CSS=`.rk_{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#0d0719;color:#fff;overflow:hidden;font-family:Rubik,sans-serif}
.rk_>canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}.rk_::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 75% 62% at 50% 48%,#0d07198c,#0d071926 75%,#0d071900);pointer-events:none;z-index:1}
.rk_ .pg{position:absolute;z-index:4;top:max(10px,env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:4px}.rk_ .pg i{flex:1;height:6px;background:#ffffff4d;border-radius:2px;overflow:hidden}.rk_ .pg i b{display:block;height:100%;width:0;background:#ffd23f}.rk_ .pg i.d b{width:100%}
.rk_ .ct{position:absolute;z-index:4;top:calc(max(10px,env(safe-area-inset-top)) + 14px);right:12px;display:flex;gap:6px}.rk_ .ct button{width:44px;height:44px;border:0;border-radius:10px;background:#0d0719a6;color:#fff;display:grid;place-items:center}.rk_ .ct svg{width:22px;height:22px;fill:currentColor}
.rk_ .nv{position:absolute;z-index:2;top:0;bottom:0;width:32%;border:0;background:none;padding:0;cursor:pointer}.rk_ .nv.l{left:0}.rk_ .nv.r{right:0;width:68%}.rk_ .nv:focus-visible{outline-offset:-6px}
.rk_ .sl{position:absolute;z-index:3;inset:70px 20px 34px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:clamp(8px,1.8vh,18px);pointer-events:none}.rk_ .sl button{pointer-events:auto}
.rk_ h2{font:400 clamp(46px,9.5vmin,110px)/.88 var(--px);margin:0;display:block;text-shadow:4px 4px 0 #0d0719;max-width:16ch;text-wrap:balance}.rk_ .hu{font:400 clamp(120px,30vmin,300px)/.78 var(--px);color:#ffd23f;text-shadow:6px 6px 0 #0d0719}
.rk_ p{margin:0;font-size:clamp(18px,3vmin,30px);line-height:1.4;font-weight:500;text-shadow:2px 2px 0 #0d0719;max-width:34ch;text-wrap:balance}.rk_ .ov{color:#ffd23f;font-weight:600}
.rk_ .cw{display:flex;flex-wrap:wrap;justify-content:center;gap:clamp(5px,1vmin,12px);max-width:min(var(--mw,1100px),94vw)}.rk_ .cw span{display:block;width:var(--w);aspect-ratio:3/4;border-radius:5px;overflow:hidden;background:#3b2c63;box-shadow:0 0 0 2px #0d0719,5px 5px 0 2px #0d071999;position:relative}.rk_ .cw img{width:100%;height:100%;object-fit:cover;display:block}.rk_ .cw i{position:absolute;inset:0;padding:8%;font:400 max(11px,calc(var(--w)/6.2))/1 var(--px);display:flex;align-items:flex-end;text-align:left;overflow:hidden;overflow-wrap:anywhere}
.rk_ .pod{display:flex;align-items:flex-end;justify-content:center;gap:clamp(8px,2vmin,24px)}.rk_ .pod>div{width:var(--w);display:grid;gap:8px;justify-items:center}.rk_ .pod b{font:400 clamp(34px,6vmin,64px)/.8 var(--px);color:#ffd23f}.rk_ .pod small{font-size:clamp(14px,1.9vmin,18px);font-weight:600;line-height:1.2;text-shadow:2px 2px 0 #0d0719;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rk_ .hw{display:flex;align-items:flex-end;justify-content:center;gap:clamp(8px,2vmin,26px);max-width:94vw}.rk_ .hw div{display:grid;justify-items:center;gap:6px;font-size:clamp(14px,1.9vmin,18px);font-weight:600;line-height:1.15;text-shadow:2px 2px 0 #0d0719}.rk_ .hw em{font-style:normal;width:min-content;min-width:min(100%,96px);min-height:2.3em}.rk_ .hw b{font:400 clamp(30px,5vmin,52px)/.8 var(--px);color:#ffd23f}.rk_ .hw span{display:grid;grid-template-columns:repeat(3,var(--b));gap:2px;direction:ltr;transform:scaleY(-1)}.rk_ .hw i{width:var(--b);height:var(--b);background:var(--c);box-shadow:inset 2px -2px #ffffff59,inset -2px 2px #00000040;border-radius:2px}
.rk_ .stm{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 14px;max-width:min(760px,92vw)}.rk_ .stm span{font:400 clamp(24px,4vmin,42px)/1 var(--px);padding:8px 14px;border:3px solid currentColor;border-radius:8px;background:#0d0719b3;color:var(--k);transform:rotate(var(--q))}
.rk_ .tr{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:16px 12px;width:min(640px,92vw)}.rk_ .tr div{display:grid;justify-items:center;gap:6px;font:400 clamp(20px,2.8vmin,28px)/1 var(--px);text-shadow:2px 2px 0 #0d0719}.rk_ .tr svg{width:clamp(54px,9vmin,88px);height:auto}
.rk_ .fin{display:grid;grid-template-columns:repeat(3,auto);gap:6px clamp(18px,5vmin,54px)}.rk_ .fin b{display:block;font:400 clamp(40px,8vmin,84px)/.85 var(--px);color:#ffd23f;text-shadow:4px 4px 0 #0d0719}.rk_ .fin span{font-size:clamp(14px,1.9vmin,18px);font-weight:600;text-shadow:2px 2px 0 #0d0719}
@keyframes rk_u{from{opacity:0;transform:translateY(34px)}}@keyframes rk_p{from{opacity:0;transform:scale(0) rotate(-14deg)}70%{transform:scale(1.12) rotate(2deg)}}@keyframes rk_d{from{opacity:0;transform:translateY(-70vh)}80%{transform:translateY(6px)}}@keyframes rk_s{from{opacity:0;transform:scale(2.4) rotate(var(--q))}}@keyframes rk_f{50%{transform:translateY(-7px)}}
.rk_ .sl>*{animation:rk_u .55s calc(var(--i,0)*.28s) steps(8,end) backwards}.rk_ .cw span{animation:rk_p .5s calc(.5s + var(--i)*var(--dt,.09s)) backwards,rk_f 3.4s calc(1.4s + var(--i)*.17s) ease-in-out infinite}.rk_ .hw i{animation:rk_d .5s calc(.4s + var(--i)*.03s) backwards}.rk_ .stm span{animation:rk_s .32s calc(.6s + var(--i)*.28s) backwards}.rk_ .tr div{animation:rk_p .5s calc(.6s + var(--i)*.22s) backwards}.rk_ .pod>div{animation:rk_u .6s calc(.5s + var(--i)*.6s) steps(10,end) backwards}
@media(max-width:640px){.rk_ .hw{gap:7px}.rk_ .hw div{font-size:11.5px}.rk_ .hw em{min-width:0}}@media(prefers-reduced-motion:reduce){.rk_ *{animation:none!important}}`;
const licz=(n,c)=>`${n} ${c.pl(n,'raz','razy','razy')}`;
function plansze(c){
  const{L,one,y,lab,pl,gier,esc,img}=c,U=uniq(L),n=L.length,mo=motywy(c),top=mo[0].m,S=[],E=s=>esc(s),r=rng(y);
  const okl=(a,w,dt,k)=>`<div class="cw" style="--w:${w};${k?`--mw:calc((var(--w) + 13px)*${k});`:''}--dt:${dt||.09}s;--i:2">${a.map((g,i)=>`<span style="--i:${i}">${img(g)?`<img src="${E(img(g))}" alt="" referrerpolicy="no-referrer">`:`<i>${E(g.t)}</i>`}</span>`).join('')}</div>`;
  const ew=(k,a)=>`clamp(${a||44}px,min(${(88/k).toFixed(1)}vw,${(150/k+6).toFixed(1)}vh),190px)`;
  const add=(m,d,h,x)=>S.push({m,d,h,...x});
  const okres=one?`rok ${lab}`:lab==='przed 2009'?'czasy przed 2009':`lata ${lab}`,wt=one?`W ${lab}`:'W tym czasie';
  const naj=[...U].sort((a,b)=>(!!img(b)-!!img(a))||(c.my(b)-c.my(a))||(c.mcOf(b)||0)-(c.mcOf(a)||0));
  add(top,6,`<p class="ov">Twoje granie, ${one?'rok':'okres'}</p><h2 class="hu" style="--i:1;max-width:none;${lab.length>5?'font-size:clamp(76px,19vmin,200px)':''}">${E(one?lab:lab.replace('przed ','&lt;'))}</h2><p style="--i:3">Zobacz, w co wtedy grałeś.</p>`.replace('&amp;lt;','&lt;'));
  // liczba gier i ściana okładek
  const pi=c.P.indexOf(y),pv=one&&pi>1?c.D.filter(q=>q.y===c.P[pi-1]).length:0,wall=U.slice(0,60),k=Math.ceil(Math.sqrt(wall.length*1.5));
  if(n>2)add('siatka',7.5,`<div class="hu" data-n="${n}" style="font-size:clamp(90px,20vmin,200px)">${n}</div><h2 style="--i:1;font-size:clamp(34px,6vmin,64px)">${pl(n,'gra','gry','gier')}</h2>${okl(wall,`clamp(26px,min(${(84/k).toFixed(1)}vw,${(50/Math.ceil(wall.length/k)*.7).toFixed(1)}vh),104px)`,Math.min(.09,2/wall.length),k)}<p style="--i:4">${pv?`Rok wcześniej ${pl(pv,'była','były','było')} ${pv}. `:''}${one&&n>5?`Średnio jedna gra co ${Math.round(365/n)} ${pl(Math.round(365/n),'dzień','dni','dni')}.`:''}</p>`);
  // sprzęt
  const hw=c.cntBy(L,q=>c.parts(q.p)).slice(0,5),mx=hw[0][1].length,co=Math.max(3,Math.ceil(Math.sqrt(mx/2))),su=hw.reduce((a,q)=>a+Math.min(co,q[1].length)+1,0);
  if(n>2)add('siatka',7,`<h2>${hw.length>1?'Na czym grałeś':'Jeden sprzęt'}</h2><div class="hw" style="--i:1;--b:min(${(48/Math.ceil(mx/co)).toFixed(2)}vh,${(72/su).toFixed(2)}vw,30px)">${hw.map(([p,g],j)=>`<div class="${famC(c,p)}"><b>${g.length}</b><span style="grid-template-columns:repeat(${Math.min(co,g.length)},var(--b))">${g.map((_,i)=>`<i style="--i:${i+j*4}"></i>`).join('')}</span><em>${E(c.pname(p))}</em></div>`).join('')}</div><p style="--i:4">${hw.length>1?`Rządził ${E(c.pname(hw[0][0]))}.`:`Wszystko na: ${E(c.pname(hw[0][0]))}.`}</p>`);
  // podróż w czasie
  const yr=U.filter(q=>q.i.r).sort((a,b)=>a.i.r-b.i.r);
  if(yr.length>2&&yr.at(-1).i.r-yr[0].i.r>2){const a=yr[0],b=yr.at(-1),pr=one?U.filter(q=>q.i.r===+y).length:0;add('czas',7,`<p class="ov">Podróż w czasie</p><h2 style="--i:1">Od ${a.i.r} do ${b.i.r}</h2>${okl([a,b],'clamp(110px,24vmin,210px)',.7)}<p style="--i:4">Najstarsza: ${E(a.t)}.${one?pr?` ${cap(gier(pr))} z tego samego roku, świeżo po premierze.`:' Ani jednej premiery z tego roku.':` Najmłodsza: ${E(b.t)}.`}</p>`)}
  // trzy klimaty, od trzeciego do pierwszego
  const T=mo.filter(x=>x.g.length).slice(0,n<5?1:3);
  [...T].reverse().forEach((x,i)=>{const d=M[x.m],nr=T.length-i;add(x.m,8,`<p class="ov">${T.length>1?`Klimat numer ${nr}: `:'Klimat: '}${d[0].toLowerCase()}</p><h2 style="--i:1">${E(d[1])}</h2>${okl([...x.g].sort((a,b)=>!!img(b)-!!img(a)).slice(0,6),`clamp(74px,min(26vw,${x.g.length>3?21:30}vmin),200px)`,.16)}<p style="--i:4">${d[2]} ${x.g.length>1?`Takich gier: ${x.g.length}.`:''}</p>`,{a:1})});
  // miejsca
  const pl_=[...new Set(c.cntBy(U,q=>[...new Set(q.pl.map(gdzie).filter(Boolean))]).map(q=>q[0]))].slice(0,9),KK=['#ffd23f','#7fe3ff','#ff9ac0','#9be58a'];
  if(pl_.length>2)add('odkrywcy',7.5,`<p class="ov">Paszport gracza</p><h2 style="--i:1">Pieczątki z podróży</h2><div class="stm" style="--i:2">${pl_.map((p,i)=>`<span style="--i:${i};--q:${(r()*12-6).toFixed(1)}deg;--k:${KK[i%4]}">${E(p)}</span>`).join('')}</div>`);
  // powroty
  const nr_=q=>c.BY[q.k].filter(z=>c.ykey(z.y)<=c.ykey(y)).length,bk=U.filter(q=>c.BY[q.k].some(z=>c.ykey(z.y)<c.ykey(y))).sort((a,b)=>nr_(b)-nr_(a));
  if(bk.length){const b=bk[0];add('#',7,`<p class="ov">Stara miłość nie rdzewieje</p><h2 style="--i:1">${E(b.t)}</h2>${okl(bk.slice(0,5),bk.length>1?'clamp(74px,min(24vw,19vmin),170px)':'clamp(130px,30vmin,250px)',.2)}<p style="--i:4">${nr_(b)>2?`To już ${nr_(b)}. raz na liście.`:'Powrót po czasie.'}${bk.length>1?` Wszystkich powrotów: ${bk.length}.`:''}</p>`,{g:b})}
  // seria albo studio
  const se=c.SER.map(([s,re])=>[s,U.filter(q=>re.test(q.t))]).filter(q=>q[1].length>1).sort((a,b)=>b[1].length-a[1].length)[0],du=c.cntBy(U,c.devs).filter(q=>q[1].length>1)[0],ss=se&&(!du||se[1].length>=du[1].length)?['Seria',...se]:du&&['Studio',...du];
  if(ss)add('#',7,`<p class="ov">${ss[0]} ${one?'roku':'tego okresu'}</p><h2 style="--i:1">${E(ss[1])}</h2>${okl(ss[2].slice(0,6),'clamp(80px,min(25vw,20vmin),180px)',.2)}<p style="--i:4">${cap(gier(ss[2].length))} pod jednym szyldem.</p>`,{g:ss[2].find(img)||ss[2][0]});
  // podium: własny TOP, potem oceny, na końcu Metacritic
  const t3=c.top.length?['Twój TOP',c.top.slice(0,3).map(q=>L.find(z=>z.k===q)||c.BY[q][0]),()=>'',c.miejsca]:U.filter(c.my).length>2?['Twoje najwyższe oceny',[...U].filter(c.my).sort((a,b)=>c.my(b)-c.my(a)).slice(0,3),q=>`${String(c.my(q)).replace('.',',')}/10`]:U.filter(c.mcOf).length>2?['Najlepsze według Metacritic',[...U].filter(c.mcOf).sort((a,b)=>c.mcOf(b)-c.mcOf(a)).slice(0,3),q=>c.mcOf(q)]:null;
  if(t3&&t3[1].length){const o=t3[1].length>2?[1,0,2]:t3[1].map((_,i)=>i);add('#',8,`<p class="ov">${t3[0]}</p><h2 style="--i:1">${E(t3[1][0].t)}</h2><div class="pod" style="--i:2">${o.map(i=>{const q=t3[1][i];return`<div style="--i:${2-i};--w:clamp(84px,${[34,25,21][i]}vmin,${[290,215,180][i]}px)">${okl([q],'100%').replace('class="cw"','class="cw" ').replace('--w:100%','--w:clamp(84px,'+[34,25,21][i]+'vmin,'+[290,215,180][i]+'px)')}<b>${t3[3]?t3[3][i]:i+1}</b><small>${E(q.t)}${t3[2](q)?`<br>${t3[2](q)}`:''}</small></div>`}).join('')}</div>`,{g:t3[1][0],a:1})}
  // trofea zdobyte w tym okresie
  const tr=c.trof.flatMap(a=>{const i=a.at.lastIndexOf(y);return i<0?[]:[{a,i}]}).sort((a,b)=>b.i-a.i);
  if(tr.length&&n>2){const all=c.trof.reduce((s,a)=>s+a.at.filter(z=>z===y).length,0);add('siatka',7,`<p class="ov">Osiągnięcia</p><h2 style="--i:1">${all} ${pl(all,'nowe trofeum','nowe trofea','nowych trofeów')}</h2><div class="tr" style="--i:2">${tr.slice(0,6).map((q,i)=>`<div style="--i:${i}">${c.icon(q.a.b,c.TC[q.i])}${E(q.a.n)}</div>`).join('')}</div>`)}
  // typ gracza
  const rt=bk.length/U.length,sv=yr.length?(one?U.filter(q=>q.i.r===+y).length/U.length:0):0,old=one&&yr.length?yr.reduce((s,q)=>s+(+y-q.i.r),0)/yr.length:0,ad=n<3?'Wybredny':n>=45?'Nienasycony':rt>.35?'Wierny':sv>.35?'Zawsze pierwszy':old>8?'Sentymentalny':hw.length>4?'Wszechstronny':n<10?'Wybredny':'Wytrwały';
  const why={Nienasycony:`${gier(n)} mówi samo za siebie`,Wierny:`powrotów do znanych gier: ${bk.length}`,'Zawsze pierwszy':'mnóstwo gier prosto z premiery',Sentymentalny:`przeciętna gra miała ${Math.round(old)} ${pl(Math.round(old),'rok','lata','lat')}`,Wszechstronny:`${hw.length} różnych sprzętów w użyciu`,Wybredny:'mało gier, za to wybranych',Wytrwały:'równe tempo przez cały rok'}[ad];
  const lubi=T.map(x=>M[x.m][0].toLowerCase());
  add(top,7.5,`<p class="ov">${one?'Typ gracza roku':'Typ gracza'}</p><h2 style="--i:1;color:#ffd23f">${ad} ${M[top][3].replace(/^./,z=>z.toLowerCase())}</h2><p style="--i:3">Skąd ten tytuł: ${one||ad!=='Wytrwały'?why:'równe tempo'}. Najmocniejszy klimat: ${lubi[0]}${lubi[1]?`, zaraz potem ${lubi[1]}`:''}.</p>`,{a:1});
  const av=U.map(c.mcOf).filter(Boolean),ce=[[n,pl(n,'gra','gry','gier')],[hw.length,pl(hw.length,'sprzęt','sprzęty','sprzętów')],av.length>1?[Math.round(av.reduce((a,b)=>a+b)/av.length),'średnia Metacritic']:[U.length,pl(U.length,'tytuł','tytuły','tytułów')]];
  add(top,0,`<h2>To ${one?'był rok':'były'} ${E(one?lab:okres)}</h2><div class="fin" style="--i:1">${ce.map(q=>`<div><b>${q[0]}</b><span>${q[1]}</span></div>`).join('')}</div>${okl(naj.slice(0,10),'clamp(48px,min(15vw,16vmin),130px)',.08,5)}<div style="--i:4;display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="btn hot" data-re>Jeszcze raz</button><button class="btn" data-cl>Wróć do lat</button></div>`,{a:1});
  return S;
}
const cap=s=>s.replace(/^./,z=>z.toUpperCase()),famC=(c,p)=>c.L.find(q=>c.parts(q.p)[0]===p)?.f||c.D.find(q=>q.p===p)?.f||'in';
const SVG={pa:'<svg viewBox="0 0 8 8"><path d="M1 1h2v6H1zM5 1h2v6H5z"/></svg>',pl:'<svg viewBox="0 0 8 8"><path d="M1 0h1v1h2v1h1v1h2v2H5v1H4v1H2v1H1z"/></svg>',on:'<svg viewBox="0 0 8 8"><path d="M0 3h1V2h1V1h1V0h1v8H3V7H2V6H1V5H0zM5 3h1v2H5zM6 1h1v1h1v4H7v1H6V6h1V2H6z"/></svg>',of:'<svg viewBox="0 0 8 8"><path d="M0 3h1V2h1V1h1V0h1v8H3V7H2V6H1V5H0zM5 2h1v1H5zM7 2h1v1H7zM6 3h1v2H6zM5 5h1v1H5zM7 5h1v1H7z"/></svg>',x:'<svg viewBox="0 0 8 8"><path d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"/></svg>'};
let mute=false;
function graj(c){
  if(!document.getElementById('rk_c')){const s=document.createElement('style');s.id='rk_c';s.textContent=CSS;document.head.append(s)}
  const S=plansze(c),d=document.createElement('dialog');d.className='rk_';d.setAttribute('aria-label',`Podsumowanie: ${c.lab}`);
  d.innerHTML=`<canvas></canvas><div class="pg">${S.map(()=>'<i><b></b></i>').join('')}</div><div class="ct"><button data-pa aria-label="Pauza">${SVG.pa}</button><button data-mu aria-label="Dźwięk">${mute?SVG.of:SVG.on}</button><button data-cl aria-label="Zamknij">${SVG.x}</button></div><button class="nv l" aria-label="Poprzednia plansza"></button><button class="nv r" aria-label="Następna plansza"></button><div class="sl" aria-live="polite"></div>`;
  document.body.append(d);d.showModal();d.querySelector('.nv.r').focus({preventScroll:true});
  const cv=d.querySelector('canvas'),G=cv.getContext('2d'),sl=d.querySelector('.sl'),bars=[...d.querySelectorAll('.pg i')],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let mz=null;try{mz=graMuzyka(M[motywy(c)[0].m][4],c.y);if(mute)mz?.cicho(true)}catch(e){}
  let i=-1,t0=0,el=0,last=performance.now(),paus=false,draw=null,raf=0,w=0,h=0,T=0;
  const size=()=>{const z=Math.max(3,Math.ceil(Math.min(innerWidth,innerHeight)/170));w=cv.width=Math.ceil(innerWidth/z);h=cv.height=Math.ceil(innerHeight/z)};
  const scene=()=>{const s=S[i];if(s.m!=='#'){draw=scena(s.m,w,h,c.y+i);return}draw=scena('siatka',w,h,c.y);const u=s.g&&c.img(s.g);if(u){const im=new Image;im.referrerPolicy='no-referrer';im.onload=()=>{if(S[i]===s){draw=okladka(im,w,h);if(still)draw(G,3)}};im.src=u}};
  const show=n=>{if(n<0)n=0;if(n>=S.length)n=S.length-1;if(n===i)return;i=n;el=0;T=0;scene();if(still)draw(G,6);sl.innerHTML=S[i].h;bars.forEach((b,k)=>{b.className=k<i?'d':'';b.firstChild.style.width=''});if(S[i].a)mz?.akcent();
    const q=sl.querySelector('[data-n]');if(q&&!still){const N=+q.dataset.n,s=performance.now();const f=()=>{const p=Math.min(1,(performance.now()-s)/1300);q.textContent=Math.round(N*(1-(1-p)**3));if(p<1&&d.open)requestAnimationFrame(f)};f()}
    sl.querySelectorAll('.cw img').forEach(m=>m.onerror=()=>m.remove())};
  const loop=now=>{const dt=Math.min(.1,(now-last)/1000);last=now;if(!paus){el+=dt;T+=dt;const D=S[i].d;if(D){bars[i].firstChild.style.width=Math.min(100,el/D*100)+'%';if(el>=D)show(i+1)}else bars[i].className='d';if(!still)draw(G,T+4,mz?.beat()||0)}raf=requestAnimationFrame(loop)};
  const pause=q=>{paus=q;const b=d.querySelector('[data-pa]');b.innerHTML=q?SVG.pl:SVG.pa;b.setAttribute('aria-label',q?'Wznów':'Pauza');mz?.pauza(q)};
  const quiet=()=>{mute=!mute;mz?.cicho(mute);const b=d.querySelector('[data-mu]');b.innerHTML=mute?SVG.of:SVG.on;b.setAttribute('aria-label',mute?'Włącz dźwięk':'Wycisz')};
  const rs=()=>{size();scene();if(still)draw(G,6)},vis=()=>{if(document.hidden)pause(true)};
  d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.matches('.l'))show(i-1);else if(b.matches('.r'))show(i+1);else if('pa'in b.dataset)pause(!paus);else if('mu'in b.dataset)quiet();else if('re'in b.dataset){i=-1;show(0);d.querySelector('.nv.r').focus()}else d.close()});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(i+1);else if(e.key==='ArrowLeft')show(i-1);else if(e.key===' '){e.preventDefault();pause(!paus)}else if(e.key==='m')quiet()});
  d.addEventListener('close',()=>{cancelAnimationFrame(raf);removeEventListener('resize',rs);document.removeEventListener('visibilitychange',vis);mz?.stop();d.remove()});
  addEventListener('resize',rs);document.addEventListener('visibilitychange',vis);size();show(0);raf=requestAnimationFrame(loop);
}
return{NAZWY,klimat,plakat,graj,motywy,_:{planer,MOOD,scena,SC,plansze}};
})();
