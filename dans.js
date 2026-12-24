/* Allt som rör sig hela tiden: dansarna, scenbygget och elden.

   En dansare är en <canvas class="dans" data-dans="hakken">. Rörelsen är
   riktig hakken, sparad som tal i dans.json, och figuren ritas här i ren 2D. Attributen:

   data-dans    hakken eller reverse, flera med komma när data-antal är fler
   data-klader  A, B, C, D, E eller N, en per dansare. T är träningskläderna på
                /dansa/: närmaste benet orange, det andra grönt
   data-genre   genren som ger kläderna färg, en per dansare
   data-vand    1 speglar dansaren, 0 låter den vara, en per dansare
   data-antal   hur många som dansar bredvid varandra
   data-avst    avståndet mellan dem, räknat i figurens längd
   data-at      var gruppen står i sidled, 0 till 1
   data-hojd    tavlans höjd räknat i figurens längd
   data-ned     hur långt under kanten fötterna står, i figurens längd
   data-fas     slag in i dansen, en per dansare
   data-bpm     takten, aldrig fortare än TAK
   data-ljus    eld ger dansaren eldsken i kanten
   data-ovningar  laddar även övningarna, jumpstyle och shuffle (dansa.json).
                De finns bara på /dansa/, så att ingen annan sida blir tyngre

   Scenbygget är en <canvas class="scenljus"> som scen.js lägger i hallen:
   ringar av plattor som vrider sig ett hack på varje kick, strålkastare och
   lågor. Det ritas med WebGL, så att telefonen gör det i grafikkretsen. Utan
   WebGL är hallen bara en platt färg.

   Pausknappen i toppen stannar allt, och valet sparas i webbläsaren. Med
   prefers-reduced-motion står allt still från början.

   Dansarna målas på en egen tråd (arbetaren nedan), så att sidan aldrig väntar
   på dem. */
(function(){
  const VERSION = '2026-12-23b';
  const NYCKEL = 'hardlist_dans';
  /* Hakken går att följa med ögonen upp till ungefär så här fort. Snabbare
     låtar dansas i samma takt, annars ser det ut som ett fel. */
  const TAK = 155;
  const RO = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } })();
  let pausad = (() => { try { return localStorage.getItem(NYCKEL) === 'av'; } catch(e){ return false; } })();
  const alla = new Set();
  let data = null;

  /* ---------- Figuren ---------- */

  /* Ren 2D: lederna kommer ur filmerna, och kropp, kläder, veck och skor ritas
     som platta ytor runt dem. Tyget räknas med tröghet, så att byxbenen
     kommer efter och slår i stoppen. Utan det ser figuren ut som en docka. */
  const pl=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k],mi=(a,b)=>[a[0]-b[0],a[1]-b[1]],le=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],lg=a=>Math.hypot(a[0],a[1]),no=a=>{const l=lg(a)||1;return[a[0]/l,a[1]/l]},fr=d=>[-d[1],d[0]],kl=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=kl((x-a)/(b-a),0,1);return x*x*(3-2*x)},pr=(a,b)=>a[0]*b[0]+a[1]*b[1];
  const I={bak:0,r1:1,r2:2,r3:3,nk:4,hu:5,ov:6,oh:7,ns:8,sN:9,eN:10,wN:11,sF:12,eF:13,wF:14,hN:15,kN:16,aN:17,tN:18,hF:19,kF:20,aF:21,tF:22};
  /* En mjuk linje genom punkterna. hörn är index där linjen får bryta. */
  function linje(p,P,stangd,horn){const n=P.length,h=horn||[];const T=i=>{const a=P[stangd?(i+n-1)%n:Math.max(i-1,0)],b=P[stangd?(i+1)%n:Math.min(i+1,n-1)];return h.includes(i)?null:[(b[0]-a[0])/6,(b[1]-a[1])/6]};
   for(let i=0;i<(stangd?n:n-1);i++){const j=(i+1)%n,a=P[i],b=P[j],l=lg(mi(b,a)),ta=T(i),tb=T(j);const f=(t,l)=>{if(!t)return[0,0];const m=lg(t),k=m>l*.45?l*.45/m:1;return[t[0]*k,t[1]*k]};const u=f(ta,l),v=f(tb,l),x0=a[0]+u[0],y0=a[1]+u[1],x1=b[0]-v[0],y1=b[1]-v[1],r=p.ram;p.bezierCurveTo(x0,y0,x1,y1,b[0],b[1]);r[0]=Math.min(r[0],x0,x1,b[0]);r[1]=Math.min(r[1],y0,y1,b[1]);r[2]=Math.max(r[2],x0,x1,b[0]);r[3]=Math.max(r[3],y0,y1,b[1])}}
  const yta=(P,horn)=>{const p=new Path2D();p.ram=[1e9,1e9,-1e9,-1e9];p.moveTo(P[0][0],P[0][1]);linje(p,P,true,horn);p.closePath();return p};
  const band=(P,W)=>{/* ett band av varierande bredd längs punkterna */const n=P.length,A=[],B=[];for(let i=0;i<n;i++){const d=no(mi(P[Math.min(i+1,n-1)],P[Math.max(i-1,0)])),q=fr(d),w=typeof W==='function'?W(i/(n-1)):W;A.push(pl(P[i],q,w));B.push(pl(P[i],q,-w))}return yta(A.concat(B.reverse()),[0,n-1,n,2*n-1])};
  /* Genom punkterna, jämnt fördelat */
  const stig=(P,m)=>{const ut=[];for(let i=0;i<P.length-1;i++){const p0=P[Math.max(i-1,0)],p1=P[i],p2=P[i+1],p3=P[Math.min(i+2,P.length-1)];for(let k=0;k<m;k++){const t=k/m,a=t*t,b=a*t,g=q=>.5*(2*p1[q]+(p2[q]-p0[q])*t+(2*p0[q]-5*p1[q]+4*p2[q]-p3[q])*a+(3*p1[q]-p0[q]-3*p2[q]+p3[q])*b);ut.push([g(0),g(1)])}}ut.push(P[P.length-1]);return ut};
  /* ---- tyget: varje punkt är en massa i en fjäder mot sin plats på kroppen */
  const TYG=[['kN',7.5,.55],['mN',5.2,.42],['fN',3.9,.34],['kF',7.5,.55],['mF',5.2,.42],['fF',3.9,.34],['jf',4.2,.40],['jb',3.8,.36],['aN',6.2,.45],['cN',7.5,.5],['aF',6.2,.45],['cF',7.5,.5],['hN',5.5,.45],['hF',5.5,.45],['lk',4.6,.38]];
  function forbered(D){const n=D.slag*D.per,rad=72,q=D.d,P=[],Sk=[],Yv=[];for(let i=0;i<n;i++){const o=i*rad,a=[],s=[];for(let k=0;k<23;k++){a.push([q[o+k*2]/10,q[o+k*2+1]/10]);s.push(q[o+46+k]/10)}P.push(a);Sk.push(s);Yv.push([q[o+69]/1e4,q[o+70]/1e4,q[o+71]/1e4])}const dt=.4/D.per,S=16,h=dt/S;
   const mal=i=>{const p=P[i],k=(a,b,t)=>le(p[I[a]],p[I[b]],t);return{kN:p[I.kN],mN:k('kN','aN',.55),fN:k('kN','aN',1.02),kF:p[I.kF],mF:k('kF','aF',.55),fF:k('kF','aF',1.02),jf:p[I.bak],jb:p[I.bak],aN:p[I.eN],cN:p[I.wN],aF:p[I.eF],cF:p[I.wF],hN:pl(p[I.wN],no(mi(p[I.wN],p[I.eN])),90),hF:pl(p[I.wF],no(mi(p[I.wF],p[I.eF])),90),lk:p[I.hu]}};
   const M=[...Array(n)].map((_,i)=>mal(i)),ut=[...Array(n)].map(()=>({}));
   for(const[k,f,z]of TYG){const w=2*Math.PI*f,c=2*z*w;let x=M[0][k].slice(),v=[0,0];for(let r=0;r<2;r++)for(let i=0;i<n;i++){const a=M[i][k],b=M[(i+1)%n][k];if(r)ut[i][k]=mi(x,a);for(let s=0;s<S;s++){const t=(s+1)/S,m=le(a,b,t),mv=[(b[0]-a[0])/dt,(b[1]-a[1])/dt];for(let q=0;q<2;q++){v[q]+=(w*w*(m[q]-x[q])+c*(mv[q]*.45-v[q]))*h;x[q]+=v[q]*h}}}
    for(let i=0;i<n;i++){const e=ut[i][k],l=lg(e),g=46;if(l>1){const m=g*Math.tanh(l/g)/l;ut[i][k]=[e[0]*m,e[1]*m]}}}
   return{n,per:D.per,slag:D.slag,P,S:Sk,Y:Yv,T:ut}}
  /* mjukt läge mellan de sparade */
  function lage(K,b){const n=K.n,x=((b*K.per)%n+n)%n,i=Math.floor(x),f=x-i,g=[(i+n-1)%n,i,(i+1)%n,(i+2)%n],a=f*f,c=a*f,w=[-.5*f+a-.5*c,1-2.5*a+1.5*c,.5*f+2*a-1.5*c,-.5*a+.5*c];const v2=h=>{let x=0,y=0;for(let k=0;k<4;k++){const q=h(g[k]);x+=q[0]*w[k];y+=q[1]*w[k]}return[x,y]},v1=h=>{let x=0;for(let k=0;k<4;k++)x+=h(g[k])*w[k];return x};
   const P=K.P[0].map((_,j)=>v2(i=>K.P[i][j])),S=K.S[0].map((_,j)=>v1(i=>K.S[i][j])),Y=[0,1,2].map(j=>v1(i=>K.Y[i][j])),T={};for(const[k]of TYG)T[k]=v2(i=>K.T[i][k]);return{P,S,Y,T}}
  /* ---- lagren */
  /* Varje form målas färdig för sig i ett lager: först formen i sin grundfärg,
     sedan allt annat bara där formen redan är. Lagren ligger bredvid varandra
     på högst två ark, och sist läggs de på tavlan i ordning. Förut skars varje
     form ut ur tavlan med clip. Det kostar lika mycket, men på en egen tråd
     mjukar Chrome inte upp kanten på en utskärning, och då blev figurerna
     hackiga.
     lager = { form, farg, T, steg, kant }, där ett steg är något som målas
     eller ett lager till. */
  let c=null,ordning=[];
  const ark=[];
  const nyttArk=()=>{const e=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,512):document.createElement('canvas');return{c:e.getContext('2d'),e,x:0,y:0,rad:0,lager:[]}};
  /* Målar f på tavlan när lagren är klara, på samma plats som nu. */
  const sen=f=>{const T=c.getTransform();ordning.push(()=>{c.setTransform(T);f()})};
  function placera(l,niva,b,h){const a=ark[niva]||(ark[niva]=nyttArk());l.b=b;l.h=h;a.lager.push(l);for(const s of l.steg)if(s.form)placera(s,niva+1,b,h)}
  /* De högsta först, så att raderna fylls och arken blir små. */
  function packa(){for(const a of ark){a.lager.sort((p,q)=>q.h-p.h);for(const l of a.lager){if(l.b>a.e.width)a.e.width=l.b;if(a.x+l.b>a.e.width&&a.x){a.x=0;a.y+=a.rad;a.rad=0}
    l.x=a.x;l.y=a.y;a.x+=l.b;a.rad=Math.max(a.rad,l.h)}}}
  /* Lägger lagret på tavlan. Bara rutan runt formen målas. */
  function lagg(l){const T=l.T,r=l.form.ram,X=[r[0]*T.a,r[2]*T.a],Y=[r[1]*T.b,r[3]*T.b],U=[r[1]*T.c,r[3]*T.c],V=[r[1]*T.d,r[3]*T.d],W=[r[0]*T.b,r[2]*T.b];
    const x0=Math.max(0,Math.floor(Math.min(...X)+Math.min(...U)+T.e)-2),y0=Math.max(0,Math.floor(Math.min(...W)+Math.min(...V)+T.f)-2),x1=Math.min(c.canvas.width,Math.ceil(Math.max(...X)+Math.max(...U)+T.e)+2),y1=Math.min(c.canvas.height,Math.ceil(Math.max(...W)+Math.max(...V)+T.f)+2);
    ordning.push(()=>{if(!l.b)return;c.setTransform(1,0,0,1,0,0);c.drawImage(ark[0].e,l.x,l.y,l.b,l.h,x0,y0,l.b,l.h)});
    l.rx=x0;l.ry=y0;l.plats=()=>{if(x1>x0&&y1>y0)placera(l,0,x1-x0,y1-y0)};ordning.lager.push(l)}
  function mala1(a,niva,l,rot){const k=a.c;k.save();k.beginPath();k.rect(l.x,l.y,l.b,l.h);k.clip();const T=l.T;k.setTransform(T.a,T.b,T.c,T.d,T.e+l.x-rot.rx,T.f+l.y-rot.ry);
    k.fillStyle=l.farg;if(l.dx||l.dy){k.translate(l.dx,l.dy);k.fill(l.form);k.translate(-l.dx,-l.dy)}else k.fill(l.form);
    k.globalCompositeOperation='source-atop';for(const s of l.steg){if(s.form){k.save();k.setTransform(1,0,0,1,0,0);k.drawImage(ark[niva+1].e,s.x,s.y,s.b,s.h,l.x,l.y,l.b,l.h);k.restore()}else s()}
    if(l.kant){k.globalCompositeOperation='destination-in';k.fillStyle='#000';k.fill(l.form);k.globalCompositeOperation='destination-over';k.fillStyle=l.kant;k.fill(l.form)}k.restore()}
  function klartArk(){const tavla=c;for(const a of ark){a.x=a.y=a.rad=0;a.lager.length=0}
    for(const l of ordning.lager)l.plats();
    packa();
    for(const l of ordning.lager)if(l.b){const g=(l,n)=>{l.rot=n;for(const s of l.steg)if(s.form)g(s,n)};g(l,l)}
    for(let n=ark.length-1;n>=0;n--){const a=ark[n],hojd=a.y+a.rad;if(!hojd)continue;if(a.e.height<hojd)a.e.height=Math.ceil(hojd/256)*256;
      c=a.c;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,a.e.width,a.e.height);c.lineJoin='round';for(const l of a.lager)mala1(a,n,l,l.rot)}
    c=tavla;for(const f of ordning)f()}
  function rita(K,b,st,tyg=1){const{P,S,Y,T}=lage(K,b),p=k=>P[I[k]],s=k=>S[I[k]],F=st.f,ut={};if(tyg<1)for(const k in T)T[k]=[T[k][0]*tyg,T[k][1]*tyg];
   /* Ytan får en skuggsida, en ljus kant och en mörk söm mot det som ligger bakom.
      Skuggan och ytan är samma form, förskjuten, och kanten är det som blir kvar av formen under dem. Då blir en böjd arm en enda yta även där den täcker sig själv. */
   const form=(q,bas,sk,lj,o={})=>{if(o.som!==0)sen(()=>{c.save();c.globalCompositeOperation='source-atop';c.strokeStyle=F.som;c.lineWidth=o.som??9;c.lineJoin='round';c.stroke(q);c.restore()});
    const T=c.getTransform(),dx=-(o.sb??26),dy=-(o.sh??10),steg=[],kant=lj&&F.kant;
    const L=(farg,steg,dx=0,dy=0)=>({form:q,farg,T,steg,dx,dy,b:0});
    if(sk){if(o.under)steg.push(()=>o.under(true));if(o.under&&o.i)steg.push(o.i);
      if(o.under)steg.push(L(bas,[()=>o.under(false)].concat(o.i||[]),dx,dy));else{steg.push(()=>{c.translate(dx,dy);c.fillStyle=bas;c.fill(q);c.translate(-dx,-dy)});if(o.i)steg.push(o.i)}}
    else{if(o.under)steg.push(()=>o.under(false));if(o.i)steg.push(o.i)}
    const l=L(sk||bas,steg);if(kant){l.kant=lj;l.dx=(o.kb??7)*F.kantx;l.dy=o.kh??-3}if(!o.lost)lagg(l);return l};
   const mork=h=>{const n=parseInt(h.slice(1),16);return`rgb(${[n>>16,n>>8&255,n&255].map((v,i)=>Math.round(v*[.66,.72,.72][i])).join()})`};
   /* tre varv, så att ytan blir hel vilken väg den än viker sig */
   const tat=(g,m,r)=>{const d=new Path2D();d.arc(m[0],m[1],r,0,7);for(let i=0;i<3;i++)g.addPath(d);const q=g.ram;q[0]=Math.min(q[0],m[0]-r);q[1]=Math.min(q[1],m[1]-r);q[2]=Math.max(q[2],m[0]+r);q[3]=Math.max(q[3],m[1]+r)};
   const ben=(q,nara)=>{const H=p('h'+q),Kn=p('k'+q),A=p('a'+q),sh=s('h'+q),sk=s('k'+q),sa=s('a'+q),X=st.byx,t1=no(mi(Kn,H)),t2=no(mi(A,Kn)),e1=T['k'+q],e2=T['m'+q],e3=T['f'+q];
    const boj=Math.acos(kl(pr(t1,t2),-1,1)),F0=pl(A,t2,-.004*sa);
    const C=stig([pl(H,t1,-.03*sh),le(H,Kn,.5),pl(Kn,no(mi(t1,t2)),.012*sk*Math.min(1,boj)),le(Kn,F0,.52),F0],4),n=C.length;
    const wf=[.098,.105,.103,.099,.094,.090,.087,.085,.084,.084,.086,.089,.093,.098,.103,.108,.114],wb=[.128,.126,.118,.108,.100,.093,.086,.080,.074,.080,.090,.097,.102,.107,.112,.118,.124];
    const L=[],R=[];for(let i=0;i<n;i++){const u=i/(n-1),d=no(mi(C[Math.min(i+1,n-1)],C[Math.max(i-1,0)])),q_=fr(d),sc=u<.5?sh+(sk-sh)*u*2:sk+(sa-sk)*(u-.5)*2,gr=q_[1];const e=u<.5?[e1[0]*u*2,e1[1]*u*2]:u<.77?le(e1,e2,(u-.5)/.27):le(e2,e3,(u-.77)/.23);const en=pr(e,q_)*(nara?1:.9)*X.slapp,et=pr(e,d)*.3*sm(.7,1,u);
      const hang=.052*X.vid*sm(0,.35,u);let a=wf[i]*X.vid+hang*Math.max(0,gr)-.020*Math.max(0,-gr),bk=wb[i]*X.vid+hang*Math.max(0,-gr)-.020*Math.max(0,gr);
      const vik=Math.exp(-(((u-.5)/.10)**2))*Math.min(1,boj/1.4);bk-=vik*.03;
      L.push(pl(pl(C[i],q_,a*sc+Math.max(-a*sc*.45,en)),d,et));R.push(pl(pl(C[i],q_,-bk*sc+Math.min(bk*sc*.45,en)),d,et))}
    const h0=L[n-1],h1=R[n-1],hm=pl(le(h0,h1,.5),t2,.020*sa);const O=L.concat([hm],R.slice().reverse()),g=yta(O,[n-1,n+1]);if(boj>.5)tat(g,C[8],.080*sk);
    /* skon ligger bakom byxbenet */
    sko(q,nara,A,p('t'+q),sa,t2);
    const N=nara?X.n:X.f,benet=form(g,N[0],N[1],N[2],{sb:.045*sk,sh:.012*sk,i:()=>{
     /* veck: vid knävecket, vid höften och där tyget lägger sig på skon */
     c.fillStyle=N[1];const kn=C[8],bk=R[8],d=no(mi(kn,bk)),st_=sm(.25,1.0,boj)*(1-sm(1.0,1.3,boj));
     const kil=(a,b_,w)=>{const m=le(a,b_,.45),d_=no(mi(b_,a)),q_=fr(d_),z=new Path2D();z.moveTo(a[0]-q_[0]*w,a[1]-q_[1]*w);z.quadraticCurveTo(m[0]-q_[0]*w*.3,m[1]-q_[1]*w*.3,b_[0],b_[1]);z.quadraticCurveTo(m[0]+q_[0]*w*.7,m[1]+q_[1]*w*.7,a[0]+q_[0]*w,a[1]+q_[1]*w);z.closePath();c.fill(z)};
     if(st_>.03){const r=.11*sk;kil(pl(bk,t1,-.035*sk),pl(pl(bk,d,r*st_),t1,-.075*sk*st_),.011*sk*st_);kil(bk,pl(bk,d,r*1.05*st_),.012*sk*st_);kil(pl(bk,t2,.04*sk),pl(pl(bk,d,r*.95*st_),t2,.07*sk*st_),.011*sk*st_)}
     const rak=1-sm(.2,.9,boj);const a0=R[14],a1=L[15];kil(a0,pl(le(a0,a1,.62),t2,.035*sa),.010*sa*(.5+rak*.5));kil(pl(L[13],t2,0),pl(le(L[13],R[13],.5),t2,.045*sa),.008*sa*rak+.5);
     kil(R[2],le(R[3],L[4],.45),.010*sh);},
     under:sg=>{if(nara&&X.rand){const yw=Y[0],o=kl(-.02-.50*Math.sin(yw),-.8,.3),Q=[];for(let i=1;i<n;i++){const m=le(R[i],L[i],.5+o*.5);Q.push(m)}c.fillStyle=sg?mork(X.rand):X.rand;const w=.016*sk;c.fill(band(Q,w));if(X.rand2){c.fillStyle=sg?mork(X.rand2):X.rand2;c.fill(band(Q,w*.30))}}}});
    /* När knät är hårt böjt ligger vaden framför låret: den läggs på igen, med en söm mot låret. */
    const hb=sm(1.05,1.45,boj);if(hb>0){const i0=7,Rv=R.slice(i0),Lv=L.slice(i0),sp=new Path2D();sp.moveTo(...Rv[2]);for(let i=3;i<Rv.length;i++)sp.lineTo(...Rv[i]);
     benet.steg.push(()=>{c.globalAlpha=hb;c.strokeStyle=F.som;c.lineWidth=17;c.lineJoin='round';c.stroke(sp);c.globalAlpha=1});
     const vad=yta([le(L[i0-1],C[i0-1],.25)].concat(Lv,[hm],Rv.slice().reverse(),[le(R[i0],C[i0],.6)]),[Lv.length,Lv.length+2]);tat(vad,C[8],.080*sk);benet.steg.push(form(vad,N[0],N[1],null,{lost:1,som:0,sb:.045*sk,sh:.012*sk,under:sg=>{if(sg){const g_=le(R[i0],C[i0],.3);c.fillStyle=N[0];c.beginPath();c.arc(g_[0],g_[1],.125*sk,0,7);c.fill();c.strokeStyle=N[0];c.lineWidth=.17*sk;c.lineCap='round';c.beginPath();c.moveTo(...le(L[i0-1],C[i0-1],.25));c.lineTo(...le(R[i0],C[i0],.6));c.stroke();const kil_=[R[i0],R[i0+1],R[i0+2],le(R[i0+5],L[i0+5],.42),le(R[i0+2],L[i0+2],.55),le(R[i0],L[i0],.55)];c.beginPath();kil_.forEach((m,i)=>i?c.lineTo(m[0],m[1]):c.moveTo(m[0],m[1]));c.closePath();c.fill()}if(nara&&X.rand){const o=kl(-.02-.50*Math.sin(Y[0]),-.8,.3),Q=[];for(let i=i0+3;i<n;i++)Q.push(le(R[i],L[i],.5+o*.5));c.fillStyle=X.rand;c.fill(band(Q,.016*sk));if(X.rand2){c.fillStyle=X.rand2;c.fill(band(Q,.0048*sk))}}}}));if(nara&&X.rand){const o=kl(-.02-.50*Math.sin(Y[0]),-.8,.3),Q=[],hel=sm(1.75,2.25,boj);for(let i=4;i<12;i++)Q.push(le(R[i],L[i],.5+o*.5));
      /* vid full böj försvinner randen in bakom vaden: den smalnar av i stället för att ta slut tvärt */
      const M=[];for(let i=0;i<Q.length-1;i++)for(let k=0;k<4;k++)M.push(le(Q[i],Q[i+1],k/4));M.push(Q[Q.length-1]);const i1=Math.round(hel*11),V=M.slice(i1),smal=(w)=>{const a=[],b_=[];V.forEach((m,i)=>{const d=no(mi(V[Math.min(i+1,V.length-1)],V[Math.max(i-1,0)])),q_=fr(d),ww=w*(1-hel*(1-sm(0,5,i)));a.push(pl(m,q_,ww));b_.push(pl(m,q_,-ww))});const z=new Path2D();a.concat(b_.reverse()).forEach((m,i)=>i?z.lineTo(m[0],m[1]):z.moveTo(m[0],m[1]));z.closePath();return z};
      benet.steg.push(()=>{c.fillStyle=X.rand;c.fill(smal(.016*sk));if(X.rand2){c.fillStyle=X.rand2;c.fill(smal(.0048*sk))}})}}
    ut['ben'+q]={L,R,C}};
   const sko=(q,nara,A,To,sa,t2)=>{const f=mi(To,A),l=lg(f)/(.150*sa),k=kl(l*1.02,.66,1.02)*1.13*sa,X=st.sko,N=nara?X.n:X.f,m=1.16*sa;
    const v0=Math.atan2(f[1],f[0])-Math.PI+.60,star=sm(-60,-16,To[1])*sm(-120,-78,A[1]);let v=Math.atan2(Math.sin(v0),Math.cos(v0));v=v*(1-star)+(.03+v*.12)*star;
    c.save();c.translate(A[0],A[1]);c.rotate(v);const Q=(x,y)=>[x*k,y*m];
    sen(()=>{c.fillStyle=N[4];c.fill(yta([Q(-.045,-.092),Q(-.05,-.02),Q(.045,-.02),Q(.045,-.092)],[0,1,2,3]))});
    const sula=yta([Q(.086,.004),Q(.106,.030),Q(.104,.066),Q(.092,.080),Q(.050,.082),Q(.034,.074),Q(-.020,.074),Q(-.040,.082),Q(-.130,.082),Q(-.200,.074),Q(-.244,.046),Q(-.238,.020),Q(-.10,.014),Q(.0,.004)],[3,8]);
    const ovan=yta([Q(.080,-.070),Q(.060,-.086),Q(.030,-.066),Q(-.020,-.062),Q(-.052,-.096),Q(-.080,-.082),Q(-.112,-.044),Q(-.150,-.030),Q(-.205,-.020),Q(-.240,.008),Q(-.242,.034),Q(-.10,.032),Q(.02,.024),Q(.092,.022),Q(.090,-.02)],[1,4,10,13]);
    form(sula,N[3],N[1],null,{som:9,sb:0,sh:.026*sa,i:()=>{c.fillStyle=N[5];c.fill(yta([Q(.080,.030),Q(.074,.052),Q(.018,.050),Q(.010,.036)]))}});
    form(ovan,N[0],N[1],N[2],{sb:-.012*sa,sh:.026*sa,som:0,kh:3,i:()=>{
     c.fillStyle=N[5];c.fill(yta([Q(.088,-.030),Q(.040,-.026),Q(-.020,.004),Q(-.110,.020),Q(-.110,.032),Q(-.010,.022),Q(.050,-.002),Q(.090,-.004)],[0,3,4,7]));
     c.fillStyle=N[1];c.fill(yta([Q(-.150,-.034),Q(-.176,-.006),Q(-.182,.034),Q(-.168,.034),Q(-.160,.0),Q(-.136,-.034)],[0,2,3,5]));
     c.strokeStyle=N[6]||N[3];c.lineWidth=.011*sa;c.lineCap='round';c.beginPath();for(const[x,y]of[[-.066,-.066],[-.086,-.050],[-.106,-.034]]){c.moveTo(...Q(x,y));c.lineTo(...Q(x+.034,y+.022))}c.stroke()}});
    c.restore()};
   const arm=(q,nara)=>{const Sx=p('s'+q),E=p('e'+q),W=p('w'+q),ss=s('s'+q),X=st.arm,t1=no(mi(E,Sx)),t2=no(mi(W,E)),e1=T['a'+q],e2=T['c'+q],boj=Math.acos(kl(pr(t1,t2),-1,1));
    const C=stig([pl(Sx,t1,-.02*ss),le(Sx,E,.5),pl(E,no(mi(t1,t2)),.012*ss*Math.min(1,boj)),le(E,W,.5),pl(W,t2,-.005*ss)],5),n=C.length;
    const bygg=(wa,g0,sl)=>{const L=[],R=[];for(let i=0;i<n;i++){const u=i/(n-1),d=no(mi(C[Math.min(i+1,n-1)],C[Math.max(i-1,0)])),q_=fr(d),w=wa(u)*ss,e=u<.5?[e1[0]*u*2,e1[1]*u*2]:le(e1,e2,(u-.5)*2),en=pr(e,q_)*sl,h=g0*ss*sm(0,.3,u)*(1-sm(.85,1,u)*.6);L.push(pl(C[i],q_,w+h*Math.max(0,q_[1])+Math.max(-w*.4,en)));R.push(pl(C[i],q_,-w-h*Math.max(0,-q_[1])+Math.min(w*.4,en)))}return[L,R]};
    hand(q,nara,W,E,s('w'+q),X);
    const N=nara?X.n:X.f,H=nara?X.hn:X.hf;
    if(X.kort){const[l,r]=bygg(u=>u<.5?.047-.006*u:.044-.034*(u-.5)**1.0,0,0);form(yta(l.concat(r.reverse()),[n-1,n]),H[0],H[1],H[2],{sb:.02*ss,sh:.012*ss});
     const m=Math.round((n-1)*.27),[a,b_]=bygg(u=>.074+.035*u,.012,.8);const A=a.slice(0,m+1),B=b_.slice(0,m+1);const q0=fr(t1);form(yta([pl(pl(Sx,t1,-.064*ss),q0,-.045*ss),pl(Sx,t1,-.080*ss),pl(pl(Sx,t1,-.064*ss),q0,.045*ss)].concat(A,B.reverse()),[m+3,m+4]),N[0],N[1],N[2],{sb:.03*ss,sh:.012*ss})}
    else{const[a,b_]=bygg(u=>.080-.012*u-.018*u*u+.010*Math.exp(-(((u-.86)/.08)**2)),.022,.9);const q0=fr(t1),top=[pl(pl(Sx,t1,-.070*ss),q0,-.045*ss),pl(Sx,t1,-.086*ss),pl(pl(Sx,t1,-.070*ss),q0,.045*ss)];
     const ag=yta(top.concat(a,b_.slice().reverse()),[n+2,n+3]);if(boj>.6)tat(ag,E,.058*ss);form(ag,N[0],N[1],N[2],{sb:.032*ss,sh:.012*ss,under:sg=>{if(X.band){for(const[u0,u1,f]of X.band){const i0=u0*(n-1),i1=u1*(n-1),g=(Z,x)=>{const i=Math.min(Math.floor(x),n-2);return le(Z[i],Z[i+1],x-i)};c.fillStyle=sg?mork(nara?f:X.bandf):nara?f:X.bandf;const z=new Path2D();const A0=g(a,i0),A1=g(a,i1),B1=g(b_,i1),B0=g(b_,i0);z.moveTo(...pl(A0,mi(A0,B0),.2));z.lineTo(...pl(A1,mi(A1,B1),.2));z.lineTo(...pl(B1,mi(B1,A1),.2));z.lineTo(...pl(B0,mi(B0,A0),.2));z.closePath();c.fill(z)}}},
      i:()=>{if(boj>.4){c.fillStyle=N[1];const inn=pl(E,no(mi(t2,t1)),.062*ss),u=no(mi(E,inn)),k=sm(.4,1.8,boj);for(const v of[-.35,.0,.35]){const d=[u[0]*Math.cos(v)-u[1]*Math.sin(v),u[0]*Math.sin(v)+u[1]*Math.cos(v)],q_=fr(d),z=new Path2D(),w=.008*ss*k,l=.075*ss*k;z.moveTo(...pl(inn,q_,w));z.quadraticCurveTo(...pl(inn,d,l*.5),...pl(inn,d,l));z.quadraticCurveTo(...pl(inn,d,l*.4),...pl(inn,q_,-w));c.fill(z)}}}});
     /* muddens band */const[ml,mr]=[a.slice(-3),b_.slice(-3)];const z=yta([ml[1],pl(ml[2],t2,.012*ss),pl(mr[2],t2,.012*ss),mr[1]],[0,1,2,3]);sen(()=>{c.fillStyle=nara?X.mudd:X.muddf;c.fill(z)})}};
   const hand=(q,nara,W,E,sw,X)=>{const H=nara?X.hn:X.hf,d=no(mi(pl(pl(W,no(mi(W,E)),90),T['h'+q],.85),W)),v=Math.atan2(d[1],d[0]),k=sw*1.16,sp=(X.vand||{})[q]||1;
    c.save();c.translate(W[0],W[1]);c.rotate(v);c.scale(1,sp);const Q=(x,y)=>[x*k,y*k];
    /* handen pekar med ett finger, som dansarna gör, resten är löst knuten */
    form(yta([Q(-.03,-.022),Q(.02,-.030),Q(.066,-.036),Q(.082,-.022),Q(.088,.004),Q(.078,.028),Q(.040,.034),Q(.0,.026),Q(-.03,.022)]),H[0],H[1],H[2],{sb:.012*sw,sh:.010*sw,kb:4,i:()=>{c.strokeStyle=H[1];c.lineWidth=.006*sw;c.beginPath();c.moveTo(...Q(.084,-.006));c.lineTo(...Q(.056,-.004));c.moveTo(...Q(.082,.012));c.lineTo(...Q(.056,.013));c.stroke()}});
    if(X.peka)form(yta([Q(.055,-.038),Q(.100,-.036),Q(.142,-.028),Q(.150,-.019),Q(.140,-.013),Q(.100,-.016),Q(.060,-.016)]),H[0],H[1],H[2],{som:6,sb:0,sh:.006*sw,kb:3});
    form(yta([Q(.006,-.030),Q(.030,-.052),Q(.066,-.058),Q(.076,-.049),Q(.066,-.041),Q(.044,-.034),Q(.030,-.018)]),H[0],H[1],H[2],{som:6,sb:0,sh:.006*sw,kb:3});c.restore()};
   const bal=()=>{const X=st.troja,B=p('bak'),R1=p('r1'),R2=p('r2'),R3=p('r3'),Nk=p('nk'),k=s('r2'),th=Y[1],tp=Y[0],a=no(mi(Nk,B)),nd=pl(B,no(mi(B,le(R3,Nk,.3))),X.lang*k);
    const ax=le(p('sN'),p('sF'),.5),topp=le(le(Nk,ax,.45),Nk,.25),br=pl(le(le(B,topp,.62),R3,.35),[0,0]),mid=le(le(B,topp,.32),R1,.12);const C=stig([nd,le(B,mid,.12),mid,br,topp],4).slice(0,17),n=C.length;const el=(f,s_,y)=>Math.hypot(f*Math.cos(y),s_*Math.sin(y));
    const fr_=[.120,.134,.146,.152,.156,.157,.156,.154,.152,.150,.148,.144,.136,.122,.102,.078,.054],bk_=[.128,.140,.148,.150,.148,.146,.146,.149,.154,.158,.160,.157,.148,.130,.106,.080,.056],sd_=[.165,.176,.186,.190,.190,.190,.192,.197,.203,.208,.210,.206,.192,.165,.130,.095,.062];
    const L=[],R=[];for(let i=0;i<n;i++){const u=i/(n-1),d=no(mi(C[Math.max(i-1,0)],C[Math.min(i+1,n-1)])),q_=fr(d),y=tp+(th-tp)*u,f=1-sm(0,.42,u),v=X.vid;const g=pr(T.jf,q_)*f*X.slapp,h=pr(T.jb,q_)*f*X.slapp;L.push(pl(C[i],q_,el(fr_[i],sd_[i],y)*k*v+Math.max(-.05*k,g)));R.push(pl(C[i],q_,-el(bk_[i],sd_[i],y)*k*v+Math.min(.05*k,h)))}
    const q_=yta(L.concat(R.slice().reverse()),[0,2*n-1]);
    form(q_,X.n[0],X.n[1],X.n[2],{sb:.055*k,sh:.0,under:sg=>{for(const[u0,u1,f]of X.band||[]){const g=(Z,u)=>{const x=u*(n-1),i=Math.min(Math.floor(x),n-2);return le(Z[i],Z[i+1],x-i)};c.fillStyle=sg?mork(f):f;const z=new Path2D(),A=g(L,u0),B_=g(R,u0),D=g(R,u1),E=g(L,u1),b1=pl(le(A,B_,.5),a,-.012*k),b2=pl(le(D,E,.5),a,-.012*k),o=.3;z.moveTo(...pl(A,mi(A,B_),o));z.quadraticCurveTo(...b1,...pl(B_,mi(B_,A),o));z.lineTo(...pl(D,mi(D,E),o));z.quadraticCurveTo(...b2,...pl(E,mi(E,D),o));z.closePath();c.fill(z)}},
     i:()=>{c.fillStyle=X.n[1];const kil=(a_,b_,w)=>{const m=le(a_,b_,.5),q=fr(no(mi(b_,a_))),z=new Path2D();z.moveTo(...pl(a_,q,w));z.quadraticCurveTo(...pl(m,q,w*.6),...b_);z.quadraticCurveTo(...pl(m,q,-w*.3),...pl(a_,q,-w));c.fill(z)};const kn=kl(pr(no(mi(p('kN'),p('hN'))),[-1,0]),0,1);
      kil(R[3],le(R[4],L[6],.62),.011*k);kil(L[2],le(L[4],R[5],.45),.010*k*(.4+kn));kil(R[1],le(R[2],L[2],.5),.008*k);
      if(X.zip){c.strokeStyle=X.zip;c.lineWidth=.008*k;c.beginPath();const o=.5+.5*Math.cos(th)*.90;for(let i=0;i<n-1;i++){const m=le(R[i],L[i],o);i?c.lineTo(...m):c.moveTo(...m)}c.stroke()}}});
    if(X.mudd){const z=yta([L[0],L[1],R[1],R[0]],[0,1,2,3]);sen(()=>{c.fillStyle=X.mudd;c.fill(z)})}
    ut.bal={L,R,C}};
   const huvud=()=>{const X=st.huvud,h=p('hu'),nk=p('nk'),k=s('hu'),o=le(p('ov'),p('oh'),.5),n_=p('ns'),v0=Math.atan2(n_[1]-o[1],n_[0]-o[0])-Math.PI,v=kl(v0-.13,-.5,.5)*.9,bas=pl(o,[0,0]);
    /* halsen */const r3=p('r3'),m=le(r3,nk,.80),d=no(mi(o,m)),q_=fr(d);form(yta([pl(m,q_,.062*k),pl(le(m,o,.6),q_,.056*k),pl(le(m,o,.6),q_,-.066*k),pl(m,q_,-.085*k)],[0,1,2,3]),X.hud[1],null,null,{});
    c.save();c.translate(bas[0],bas[1]);c.rotate(v);const z=1.05*k,Q=(x,y)=>[x*z,y*z];
    /* ansiktet i trekvartsprofil åt vänster */
    const an=yta([Q(-.098,-.085),Q(-.104,-.040),Q(-.108,-.012),Q(-.136,.030),Q(-.128,.042),Q(-.108,.046),Q(-.112,.064),Q(-.106,.076),Q(-.108,.090),Q(-.098,.116),Q(-.070,.128),Q(-.030,.112),Q(.022,.070),Q(.040,.02),Q(.075,.0),Q(.088,-.06),Q(.05,-.13),Q(-.05,-.14)],[3]);
    form(an,X.hud[0],X.hud[1],X.hud[2],{sb:.035*k,sh:.030*k,kb:5,i:()=>{c.fillStyle=X.hud[1];c.fill(yta([Q(-.100,.084),Q(-.070,.080),Q(-.052,.074),Q(-.066,.088),Q(-.098,.092)]))}});
    /* håret bakom örat */form(yta([Q(.012,-.10),Q(.018,-.02),Q(.036,.030),Q(.060,.050),Q(.094,.020),Q(.104,-.05),Q(.085,-.12)]),X.har,null,X.harl,{som:0});
    form(yta([Q(.000,-.022),Q(.014,-.034),Q(.030,-.022),Q(.026,.006),Q(.010,.020),Q(.002,.004)]),X.hud[0],X.hud[1],null,{som:0,sb:.012*k,sh:.0});
    /* glasögonen är hela blicken */
    if(X.glas){form(yta([Q(-.124,-.040),Q(-.080,-.044),Q(-.030,-.036),Q(.004,-.026),Q(.006,-.016),Q(-.030,-.008),Q(-.048,.014),Q(-.088,.020),Q(-.118,.010),Q(-.128,-.014)],[0,8]),X.glas[0],null,null,{som:0,i:()=>{c.fillStyle=X.glas[1];c.fill(yta([Q(-.118,-.034),Q(-.085,-.037),Q(-.100,.012),Q(-.116,.006)],[0,1,2,3]));c.fill(yta([Q(-.072,-.036),Q(-.062,-.035),Q(-.077,.014),Q(-.086,.015)],[0,1,2,3]))}})}
    if(X.keps){const N=X.keps;form(yta([Q(-.112,-.062),Q(-.100,-.118),Q(-.050,-.166),Q(.020,-.170),Q(.080,-.136),Q(.108,-.076),Q(.106,-.036),Q(.060,-.042),Q(-.02,-.056)],[0,6]),N[0],N[1],N[2],{sb:.04*k,sh:.0,i:()=>{c.strokeStyle=N[1];c.lineWidth=.006*k;c.beginPath();c.moveTo(...Q(.0,-.172));c.quadraticCurveTo(...Q(.030,-.11),...Q(.020,-.045));c.stroke()}});
     form(yta([Q(-.080,-.078),Q(-.120,-.082),Q(-.180,-.066),Q(-.214,-.042),Q(-.204,-.034),Q(-.150,-.048),Q(-.090,-.050),Q(-.050,-.056)],[4]),N[3],N[1],N[2],{som:7,sb:0,sh:-.012*k,kh:4,kb:0});sen(()=>{c.fillStyle=N[4];c.fill(yta([Q(-.106,-.094),Q(-.086,-.128),Q(-.052,-.120),Q(-.066,-.088)],[0,1,2,3]))})}
    if(X.luva){const N=X.luva;form(yta([Q(-.112,-.062),Q(-.100,-.140),Q(-.040,-.205),Q(.050,-.215),Q(.125,-.176),Q(.182,-.112),Q(.140,-.086),Q(.104,-.122),Q(.108,-.050)],[0,8]),N[0],N[1],null,{sb:.045*k,sh:0});
     form(yta([Q(.128,-.106),Q(.146,-.134),Q(.180,-.132),Q(.196,-.102),Q(.180,-.072),Q(.146,-.072)]),N[2],N[3],null,{som:7,sb:.02*k,sh:0});
     form(yta([Q(-.128,-.092),Q(-.060,-.106),Q(.030,-.106),Q(.112,-.088),Q(.120,-.056),Q(.104,-.038),Q(.030,-.058),Q(-.060,-.060),Q(-.124,-.048),Q(-.140,-.070)]),N[2],N[3],null,{som:7,sb:.018*k,sh:0})}
    if(X.hatt){const N=X.hatt;form(yta([Q(-.094,-.070),Q(-.086,-.140),Q(-.060,-.172),Q(.040,-.176),Q(.072,-.146),Q(.092,-.060)],[0,5]),N[0],N[1],N[2],{sb:.045*k,sh:0});
     form(yta([Q(-.096,-.082),Q(-.162,-.022),Q(-.150,-.012),Q(-.060,-.034),Q(.050,-.026),Q(.142,.006),Q(.150,-.006),Q(.092,-.076),Q(.0,-.090)],[1,6]),N[3],N[1],N[2],{som:7,sb:.03*k,sh:-.010*k,i:()=>{c.strokeStyle=N[1];c.lineWidth=.005*k;c.beginPath();c.moveTo(...Q(-.13,-.036));c.quadraticCurveTo(...Q(.0,-.066),...Q(.125,-.020));c.stroke()}})}
    c.restore()};
   const krage=()=>{const X=st.troja;if(!X.krage)return;const R3=p('r3'),nk=p('nk'),k=s('nk'),d=no(mi(nk,R3)),q_=fr(d),b0=pl(nk,d,-.085*k);form(yta([pl(b0,q_,.088*k),pl(pl(b0,q_,.094*k),d,.108*k),pl(pl(b0,q_,-.01*k),d,.092*k),pl(pl(b0,q_,-.088*k),d,.128*k),pl(b0,q_,-.108*k)],[0,1,3,4]),X.krage[0],X.krage[1],X.krage[2],{sb:.03*k,sh:0})};
   c.save();c.lineJoin='round';if(!st.benBara)arm('F',false);ben('F',false);
   /* sätet binder ihop benen */{const h=le(p('hN'),p('hF'),.5),k=s('hN'),X=st.byx.sate||st.byx.n,d=no(mi(p('r1'),p('bak'))),q_=fr(d);form(yta([pl(pl(h,q_,.095*k),d,.09*k),pl(h,q_,.084*k),pl(pl(h,q_,.02*k),d,-.085*k),pl(pl(h,q_,-.09*k),d,-.09*k),pl(pl(h,q_,-.140*k),d,-.01*k),pl(pl(h,q_,-.120*k),d,.09*k)]),X[0],X[1],null,{sb:.05*k,sh:0,som:0})}
   ben('N',true);bal();huvud();krage();if(!st.benBara)arm('N',true);c.restore();return ut}

  /* ---------- Kläderna ---------- */

  /* Skilda från rörelsen, så att vem som helst kan dansa i vad som helst. */
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join(''),bl=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))};
  const NATT='#14211C';
  /* bas -> [yta, skugga, kant]. Bortre arm och ben ligger närmare hallens färg. */
  function ton(b,kant,djup=NATT){return{n:[b,bl(b,djup,.42),kant],f:[bl(b,djup,.36),bl(b,djup,.60),bl(kant,djup,.35)]}}
  function skapa(o){const e=o.ljus==='eld',K=(b)=>o.kant||(e?(['#E6A66A']).at(0):bl(b,'#F2F1E0',.45)),dj=o.djup||NATT;
   const byx=ton(o.byx,K(o.byx),dj),tr=ton(o.troja,o.kant||(e?'#D08046':bl(o.troja,'#BFE3C4',.45)),dj),sk=ton(o.sko||'#E3E1C9',e?'#F0C484':'#F2F1E0',dj),hu=ton(o.hud,o.kanthud||(e?'#F0B77C':bl(o.hud,'#F0E4CC',.4)),dj),ac=o.accent,lj=o.falt;
   return{f:{som:o.som||dj,kant:1,kantx:o.kantx||(e?-1:1)},
   byx:{vid:o.vid||1.08,slapp:1.15,n:byx.n,f:byx.f,rand:o.rand,rand2:o.rand2||null},
   sko:{n:[...sk.n,bl(o.sko||'#E3E1C9','#FFFFFF',.35),bl(o.hud,'#ffffff',.55),ac,o.troja],f:[...sk.f,bl(sk.f[0],'#FFFFFF',.12),sk.f[1],bl(ac,dj,.36),bl(o.troja,dj,.3)]},
   arm:{kort:o.kort?1:0,peka:o.peka?1:0,n:tr.n,f:tr.f,band:o.kort?null:[[.0,.17,lj],[.20,.235,ac]],bandf:bl(lj,dj,.4),mudd:lj,muddf:bl(lj,dj,.4),hn:hu.n,hf:hu.f},
   troja:{vid:o.kort?.93:1.0,slapp:o.kort?.8:.9,lang:o.kort?.040:.055,n:tr.n,band:o.kort?[[.60,.66,lj],[.52,.545,lj]]:[[.62,1.2,lj],[.565,.595,ac]],zip:o.kort?null:dj,mudd:o.kort?null:tr.n[1],krage:o.kort?null:tr.n},
   huvud:{hud:hu.n,har:o.har||'#1F1916',harl:null,glas:[bl('#101A16',dj,.3),o.glas||bl(ac,'#FFFFFF',.1)],[o.luva?'luva':o.hatt?'hatt':'keps']:o.luva?['#A8453A',bl('#A8453A',dj,.42),'#E9E6D2',bl('#E9E6D2',dj,.3)]:o.hatt?[o.huva,bl(o.huva,dj,.42),o.kant||(e?'#E6A66A':bl(o.huva,'#BFE3C4',.45)),bl(o.huva,'#FFFFFF',.07)]:[o.huva,bl(o.huva,dj,.42),o.kant||(e?'#F0C484':bl(o.huva,'#FFFFFF',.35)),bl(o.huva,dj,.22),lj]}}}
  const HUD=['#C08C68','#A8765A','#8A5F48','#CB9A78','#6F4B3B'];
  const PLAGG={
   A:{byx:'#6E9A82',troja:'#2C4A3E',falt:'#D9DBC0',accent:'#C9743F',rand:'#E3E4CC',huva:'#C9743F',hud:HUD[0],peka:1,glas:'#7FA892'},
   B:{byx:'#D3D1B6',troja:'#24413A',falt:'#7FA892',accent:'#C9743F',rand:'#22372F',rand2:'#C9743F',huva:'#24413A',hatt:1,kort:1,hud:HUD[1],sko:'#DAD9C2',vid:1.04},
   C:{byx:'#1F332B',troja:'#B9683A',falt:'#E3E1C9',accent:'#22372F',rand:'#C9743F',huva:'#1F332B',hud:HUD[2],peka:1,glas:'#C9743F'},
   D:{byx:'#C9743F',troja:'#D3D1B6',falt:'#2C4A3E',accent:'#8E4C2A',rand:'#E3E4CC',huva:'#D3D1B6',hatt:1,hud:HUD[3],glas:'#7FA892'},
   N:{byx:'#2F4A3E',troja:'#22372F',falt:'#4F6F5F',accent:'#5E8671',rand:'#7FA58C',huva:'#22372F',hatt:1,kort:1,hud:'#5A4536',sko:'#8DA18F',kant:'#BFE3C4',kanthud:'#C9D9BE',kantx:-1,vid:1.06},
   E:{byx:'#A9B69C',troja:'#345A4B',falt:'#C9743F',accent:'#E3E1C9',rand:'#2C4A3E',rand2:null,huva:'#E3E1C9',hud:HUD[4],kort:1,peka:1,glas:'#C9743F'}};
  /* genrernas färger i dova toner, för kickarna */
  const G={hardstyle:'#5FA3BE',raw:'#C96F86',uptempo:'#CFA64C',hardcore:'#79B84A',frenchcore:'#5283D8'};
  function genre(g,bas,ljusare){const f=G[g],d=bl(f,'#0E1512',.80);return Object.assign({},PLAGG[bas],{byx:ljusare?bl(f,'#F2F1E0',.62):bl(f,'#1B2A25',.12),troja:ljusare?bl(f,'#1B2A25',.45):bl(f,'#16221E',.66),falt:ljusare?bl(f,'#F2F1E0',.15):bl(f,'#F2F1E0',.70),accent:bl(f,'#FFFFFF',.10),rand:ljusare?bl(f,'#16221E',.6):bl(f,'#F2F1E0',.80),rand2:null,huva:ljusare?bl(f,'#1B2A25',.45):bl(f,'#F2F1E0',.70),sko:'#E3E1C9',glas:f,djup:d})}

  /* Träningskläderna: orange ben och arm närmast, grönt ben och grön arm längst
     bort. Armen har samma färg som benet på andra sidan kroppen, eftersom de
     går fram tillsammans. */
  function traning(djup){
    const O='#CE7A43',M='#93BE9F',H='#DDDFC6',J='#2C4A3E',bas=Object.assign({},PLAGG.A,{byx:O,troja:J,falt:H,accent:'#22372F',rand:'#F3E3C8',huva:H,peka:0,djup}),st=skapa(bas),gron=skapa(Object.assign({},bas,{byx:M,troja:M}));
    st.byx.f=[bl(M,djup,.08),bl(M,djup,.42),'#D3E9D6'];
    st.byx.sate=[bl(J,djup,.25),bl(J,djup,.55)];
    st.arm.n=gron.arm.n;
    st.arm.f=[bl(O,djup,.10),bl(O,djup,.44),'#EDC096'];
    st.arm.band=[[.0,.17,J],[.20,.235,H]];st.arm.bandf=bl(J,djup,.3);st.arm.mudd=H;st.arm.muddf=bl(H,djup,.3);
    return st;
  }

  /* ---------- Tavlorna ---------- */

  const lista = (v, reserv) => (v || reserv).split(',').map(x => x.trim());
  const hexAv = (el, namn) => {
    const v = getComputedStyle(el).getPropertyValue(namn).trim();
    return /^#[0-9a-f]{6}$/i.test(v) ? v : null;
  };
  const BASER = ['A', 'B', 'C', 'E', 'D'], DANSER = ['hakken', 'reverse'], OVNINGAR = ['h-ett', 'h-ben', 'h-arm', 'r-bas', 'jump', 'shuffle'];

  /* Målar en tavla. o är beställningen från Tavla nedan, bara tal och text, så
     att den går att skicka till arbetaren. */
  function mala(tavla, b, h, o, slag, tyg){
    c = tavla; ordning = []; ordning.lager = [];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, b, h);
    const m = h / o.hojd, golv = h - .02 * m + o.ned * m, n = o.folk.length;
    /* Räcker inte bredden står de tätare i stället för utanför kanten. */
    const avst = n > 1 ? Math.min(o.avst * m, (b - .7 * m) / (n - 1)) : 0;
    o.folk.forEach((f, i) => {
      const k = m / 1000, x = b * o.at + (i - (n - 1) / 2) * avst;
      /* Foten som dansaren står på ligger mitt under tavlan, kroppen strax
         bakom den, så figuren skjuts åt det håll den tittar ifrån. */
      c.setTransform(f.vand ? -k : k, 0, 0, k, x + (f.vand ? -.03 : .03) * m, golv);
      rita(data[f.namn], slag * o.takt + f.fas, f.stil, tyg);
    });
    klartArk();
  }
  let medOvningar = false;
  const lasFil = namn => fetch('/' + namn + '.json?v=' + VERSION).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)));
  const lasDanser = () => Promise.all([lasFil('dans'), medOvningar ? lasFil('dansa') : null]).then(([j, o]) => {
    const ny = {};
    Object.assign(j, o);
    DANSER.concat(o ? OVNINGAR : []).forEach(k => {
      const s = atob(j[k].d), u = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      ny[k] = forbered({ slag: j[k].slag, per: j[k].per, d: new Int16Array(u.buffer) });
    });
    data = ny;
  });

  /* Samma fil körs också som arbetare, på en egen tråd. Där läses rörelserna
     in och dansarna målas, och sidan får färdiga bilder. Att måla två dansare
     tar flera gånger längre på en billig telefon, och när det skedde på sidans
     egen tråd stod rullning och tryck stilla så länge. */
  if (typeof document === 'undefined'){
    const order = new Map();
    let duk = null, k = null;
    medOvningar = self.location.search.includes('ovningar');
    self.onmessage = e => {
      const bilder = [];
      try {
        e.data.forEach(m => {
          if (m.o) order.set(m.id, m.o);
          if (!m.b){ order.delete(m.id); return; }
          if (!duk){ duk = new OffscreenCanvas(m.b, m.h); k = duk.getContext('2d'); }
          if (duk.width !== m.b || duk.height !== m.h){ duk.width = m.b; duk.height = m.h; }
          mala(k, m.b, m.h, order.get(m.id), m.slag, m.tyg);
          bilder.push({ id: m.id, bild: duk.transferToImageBitmap() });
        });
        if (bilder.length) self.postMessage(bilder, bilder.map(x => x.bild));
      } catch(fel){ self.postMessage('nej'); }
    };
    lasDanser().then(() => {
      /* Kan webbläsaren inte allt som krävs här sägs det till direkt, och då
         målar sidan själv. */
      const p = new OffscreenCanvas(64, 64);
      mala(p.getContext('2d'), 64, 64, { folk: [{ namn: 'hakken', stil: skapa(PLAGG.A), fas: 0 }], hojd: 1.2, ned: 0, avst: 1, at: .5, takt: 1 }, 0);
      p.transferToImageBitmap().close();
      self.postMessage('redo');
    }).catch(() => self.postMessage('nej'));
    return;
  }

  let arbetare = null, redo = false, vantar = 0, nummer = 0;
  const ko = new Map(), tavlor = new Map();
  /* En beställning i taget. Hinner arbetaren inte med hoppas bilder över, så
     att dansen alltid är i takt. */
  function skicka(){
    if (vantar || !ko.size) return;
    arbetare.postMessage([...ko].map(([t, [slag, tyg]]) => {
      const m = { id: t.id, b: t.b, h: t.h, slag, tyg, o: t.nytt ? t.o : null };
      t.nytt = false;
      return m;
    }));
    ko.clear();
    vantar = performance.now();
  }

  function Tavla(el){
    const d = el.dataset;
    return {
      el, id: ++nummer, c: el.getContext('2d'), syns: false, b: 0, h: 0, kostar: 4, o: null, nytt: false, egen: null,
      las(){ this.o = null; },
      matt(){
        const s = Math.min(2, devicePixelRatio || 1), b = Math.round(el.clientWidth * s), h = Math.round(el.clientHeight * s);
        if (!b || !h) return false;
        this.b = b; this.h = h;
        return true;
      },
      klad(){
        /* Skuggorna och sömmarna får fältets egen färg, bara mörkare. */
        const djup = bl(hexAv(el, d.bak || '--bg') || NATT, '#0E1713', .5);
        const danser = lista(d.dans, 'hakken'), klader = lista(d.klader, BASER.join()), genrer = d.genre ? lista(d.genre) : null;
        const vand = lista(d.vand, '0'), fas = lista(d.fas, '0');
        const folk = [...Array(Number(d.antal) || 1)].map((_, i) => {
          const bas = klader[i % klader.length] in PLAGG ? klader[i % klader.length] : 'A';
          const g = genrer && genrer[i % genrer.length];
          const o = g in G ? genre(g, bas, d.ton === 'ljus') : Object.assign({ djup }, PLAGG[bas]);
          /* På julafton, se tema.js. */
          if (document.documentElement.dataset.tema === 'jul') o.luva = 1;
          const dans = danser[i % danser.length];
          return {
            namn: DANSER.includes(dans) || (medOvningar && OVNINGAR.includes(dans)) ? dans : 'hakken',
            stil: klader[i % klader.length] === 'T' ? traning(djup) : skapa(Object.assign(o, d.ljus === 'eld' ? { ljus: 'eld' } : null)),
            vand: vand[i % vand.length] === '1', fas: Number(fas[i % fas.length]) || 0
          };
        });
        this.o = {
          folk, hojd: Number(d.hojd) || 1.2, ned: Number(d.ned) || 0, avst: Number(d.avst) || .62,
          at: d.at ? Number(d.at) : .5, takt: Math.min(TAK, Number(d.bpm) || 150) / 150
        };
        this.nytt = true;
      },
      rita(slag){
        if (!redo || !this.b) return;
        let tyg = 1;
        /* En tavla med egen klocka bestämmer själv var i dansen den är. Rör den
           sig långsamt ska tyget inte släpa efter som i full fart. */
        if (this.egen) [slag, tyg] = this.egen();
        if (!this.o) this.klad();
        if (arbetare){ ko.set(this, [slag, tyg]); return; }
        const t0 = performance.now();
        if (this.b !== el.width || this.h !== el.height){ el.width = this.b; el.height = this.h; }
        mala(this.c, this.b, this.h, this.o, slag, tyg);
        this.kostar += (performance.now() - t0 - this.kostar) * .1;
      },
      visa(bild){
        const c = this.c;
        if (bild.width !== el.width || bild.height !== el.height){ el.width = bild.width; el.height = bild.height; }
        c.globalCompositeOperation = 'copy';
        c.drawImage(bild, 0, 0);
        c.globalCompositeOperation = 'source-over';
        bild.close();
      }
    };
  }

  /* ---------- Scenljuset ---------- */

  /* Varje bildpunkt i hallen räknas om för varje bild, så det gäller att den
     har lite att göra. Allt som är lika för hela bilden räknas ut i skriptet,
     det som är mjukt (skenet från elden och dämpningen bakom texten) bara i
     hörnen av ett rutnät, och lågorna och glöden ritas för sig, på sin egen
     yta. När varje punkt räknade på allt stod sidan nästan stilla på en dator
     som inte använder sitt grafikkort. */
  const VS = `precision highp float;
attribute vec2 p;uniform vec2 R,M;uniform float rad,sida;uniform vec4 J[4];varying float dov,sken;
void main(){
 vec2 o=vec2(p.x+1.,1.-p.y)*.5*R,q=(o-M)/rad;
 /* Där texten står är plattorna nästan lika mörka som hallen. */
 dov=mix(1.,.30,smoothstep(.55,1.35,length(q)))*mix(1.,.62,1.-smoothstep(-.9,.1,q.x*sida));
 sken=0.;for(int i=0;i<4;i++)if(J[i].w>=.01)sken+=J[i].w*exp(-length((o-J[i].xy)*vec2(1.5,.8))/(J[i].z*.42));
 gl_Position=vec4(p,0.,1.);}`;
  const FS = `precision highp float;
uniform vec2 R,M;uniform float rad,styrka,hack,fram,puls,matt;uniform vec3 hall,ljus,e0,L[6];uniform sampler2D N;varying float dov,sken;
void main(){
 vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),q=(p-M)/rad;float r=length(q),w=1.2/rad,l=0.;
 /* Ringen som punkten ligger i: innerkant, ytterkant, antal plattor och riktning. */
 if(r>.286&&r<2.64){vec4 g;float k;
  if(r<.9535){if(r<.4635){g=vec4(.295,.455,14.,-.5);k=0.;}else if(r<.6935){g=vec4(.472,.685,18.,1.);k=1.;}else{g=vec4(.702,.945,22.,-.5);k=2.;}}
  else if(r<1.64){if(r<1.2635){g=vec4(.962,1.255,26.,1.);k=3.;}else{g=vec4(1.272,1.63,30.,-.5);k=4.;}}
  else if(r<2.09){g=vec4(1.65,2.08,34.,1.);k=5.;}else{g=vec4(2.10,2.62,38.,-.5);k=6.;}
  float i0=smoothstep(g.x-w,g.x+w,r)*(1.-smoothstep(g.y-w,g.y+w,r));
  if(i0>0.){float x=(atan(q.y,q.x)+6.28318-g.w*hack*3.14159/g.z)/6.28318*g.z,i=floor(x),u=fract(x),kant=min(u,1.-u)*6.28318/g.z*r,rm=(g.x+g.y)*.5;
   l=i0*smoothstep(.0085-w,.0085+w,kant)*(.10+.20*max(0.,1.-rm/1.5)+.055*mod(i+k,2.)+.30*exp(-(rm-fram)*(rm-fram)/.04)*matt);}}
 else if(r<=.286){w=1./rad;float a=.272*(1.+.02*puls),b=.215*(1.+.05*puls);l=mix(mix(0.,.66,1.-smoothstep(a-w,a+w,r)),.86,1.-smoothstep(b-w,b+w,r));}
 vec3 c=mix(hall*.90,ljus,clamp(l*dov*styrka,0.,1.));
 /* Strålkastarna uppifrån, tre åt gången: var lampan hänger, och sinus och
    cosinus för hållet den lyser åt. */
 float y=p.y+R.y*.03,s=0.;
 for(int i=0;i<6;i+=3){vec3 o=p.x-L[i],a=abs(o*L[i+2]-y*L[i+1]),f=o*L[i+1]+y*L[i+2];
  s+=dot(clamp((f*.0852-a)/3.+.5,0.,1.),vec3(.030))+dot(clamp((f*.0400-a)/3.+.5,0.,1.),vec3(.035));}
 c+=ljus*styrka*dov*s;
 c=mix(c,e0,min(.34,sken*.42)*(1.-smoothstep(.2,.9,dot(c,vec3(.4)))));
 gl_FragColor=vec4(c+(texture2D(N,gl_FragCoord.xy/256.).r-.5)/220.,1.);}`;
  /* En låga är en remsa som är precis så bred som flamman kan bli på varje
     höjd. k är platsen i lågan: sidled och höjd, 0 vid golvet och 1 i toppen. */
  const FORM = 'float bas(float v){return 1.-v*.92-(1.-j.w)*.35-smoothstep(.85,1.38,v)*.9;}';
  const VL = `precision highp float;
attribute vec2 p;uniform vec2 R;uniform vec4 j;varying vec2 k;${FORM}
void main(){float v=p.x,B=j.z*.20,m=bas(v)+.46*(.25+v)-.02+1.6/B;
 k=vec2(m>0.?p.y*(.08+.44*abs(v)+m/(1.15-.35*v)):0.,v);
 vec2 o=j.xy+vec2(k.x*B,-v*j.z*(.35+.65*j.w));gl_Position=vec4(o.x/R.x*2.-1.,1.-o.y/R.y*2.,0.,1.);}`;
  const FL = `precision highp float;
uniform vec4 j;uniform float t,e;uniform vec3 e0,e1,e2;uniform sampler2D N;varying vec2 k;${FORM}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(N,(i+f*f*(3.-2.*f)+.5)/256.).r;}
float fbm(vec2 p){return ns(p)*.55+ns(p*2.1+7.3)*.29+ns(p*4.3+3.1)*.16;}
void main(){float x=k.x,v=k.y,z=8./j.z,f=.575*(.25+v);
 float y=bas(v)-abs(x+(fbm(vec2(x*1.5+e,v*2.3-t*2.6))-.5)*1.1*v)*(1.15-.35*v);
 if(y+f<.02-z)discard;
 y+=(fbm(vec2(x*3.1-e,v*3.6-t*3.7))-.5)*2.*f;
 vec3 a=smoothstep(vec3(.02,.30,.62)-z,vec3(.02,.30,.62)+z,vec3(y))*vec3(.94,.96,.92);
 gl_FragColor=vec4((e0*a.x*(1.-a.y)+mix(e1,e0,.1)*a.y)*(1.-a.z)+e2*a.z,1.-(1.-a.x)*(1.-a.y)*(1.-a.z));}`;
  /* Glöden är några få prickar som stiger. */
  const VG = 'attribute vec4 p;uniform vec2 R;varying float z,a;void main(){z=p.z;a=p.w;gl_Position=vec4(p.xy/R*2.-1.,0.,1.);gl_PointSize=2.*z+3.;}';
  const FG = 'precision highp float;uniform vec3 e2;varying float z,a;void main(){gl_FragColor=vec4(e2,1.)*(1.-smoothstep(z-.6,z+.6,length(gl_PointCoord-.5)*(2.*z+3.)))*a;}';
  const GLOD = 160, SNITT = 17;

  const brak = x => x - Math.floor(x), mjuk = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const slump = (x, y) => brak(Math.sin(x * 127.1 + y * 311.7) * 43758.5);
  /* Samma brus varje gång, så att elden ser likadan ut på alla sidor. */
  let brus = null;
  function brusbild(){
    if (brus) return brus;
    brus = new Uint8Array(65536);
    for (let i = 0, x = 7; i < 65536; i++){ x = Math.imul(x ^ x >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; brus[i] = (x ^ x >>> 13) >>> 8 & 255; }
    return brus;
  }

  /* Lågan över sju slag: tänds på ett halvt, håller och brinner ut. */
  const brinn = x => x >= 0 && x < 7 ? Math.min(1, x / .55) * Math.pow(Math.max(0, 1 - Math.max(0, x - 1.2) / 5.6), 1.4) : 0;
  let eldslag = -99, eldstyrka = 1;

  function Scenljus(el){
    const val = { antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'low-power' };
    /* Saknas grafikkortet räknar processorn ut ljuset, och då börjar det
       på det sparsamma läget direkt i stället för efter några sega sekunder. */
    const g = el.getContext('webgl', val);
    if (!g) return null;
    let kort = String(g.getParameter(g.RENDERER));
    if (/^WebKit/.test(kort)){ const x = g.getExtension('WEBGL_debug_renderer_info'); if (x) kort = String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)); }
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(kort)) tungLjus();
    const program = (vs, fs) => {
      const p = g.createProgram();
      [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].forEach(([typ, kod]) => { const s = g.createShader(typ); g.shaderSource(s, kod); g.compileShader(s); g.attachShader(p, s); });
      g.bindAttribLocation(p, 0, 'p');
      g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) return null;
      const U = {};
      return { p, u: n => n in U ? U[n] : (U[n] = g.getUniformLocation(p, n)) };
    };
    const ljuset = program(VS, FS), lagan = program(VL, FL), gloden = program(VG, FG);
    if (!ljuset || !lagan || !gloden) return null;
    const u = ljuset.u;
    const yta = g.createBuffer(), remsa = g.createBuffer(), prickar = g.createBuffer(), glod = new Float32Array(GLOD * 4);
    const NX = 40, NY = 28, horn = new Float32Array((NX + 1) * (NY + 1) * 2), rutor = new Uint16Array(NX * NY * 6);
    for (let j = 0, n = 0; j <= NY; j++) for (let i = 0; i <= NX; i++){ horn[n++] = i / NX * 2 - 1; horn[n++] = j / NY * 2 - 1; }
    for (let j = 0, n = 0; j < NY; j++) for (let i = 0; i < NX; i++, n += 6){ const a = j * (NX + 1) + i, b = a + NX + 1; rutor.set([a, a + 1, b, b, a + 1, b + 1], n); }
    g.bindBuffer(g.ARRAY_BUFFER, yta);
    g.bufferData(g.ARRAY_BUFFER, horn, g.STATIC_DRAW);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, rutor, g.STATIC_DRAW);
    /* Från strax under golvet till strax ovanför den högsta flamman. */
    g.bindBuffer(g.ARRAY_BUFFER, remsa);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([...Array(SNITT * 2)].flatMap((_, i) => [-.06 + 1.46 * (i >> 1) / (SNITT - 1), i % 2 * 2 - 1])), g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, 256, 256, 0, g.LUMINANCE, g.UNSIGNED_BYTE, brusbild());
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const f3 = (p, n, h) => { const v = rgb(h); g.uniform3f(p.u(n), v[0] / 255, v[1] / 255, v[2] / 255); };
    /* Prickarna stiger i ett rutnät, en i ungefär varannan ruta. */
    const fyllGlod = (b, h, sek) => {
      let n = 0;
      for (let k = 0; k < 2; k++){
        const ruta = 150 + 90 * k, upp = sek * (26 + 15 * k);
        for (let j = Math.floor(-upp / ruta); j * ruta < h - upp; j++) for (let i = -1; i * ruta < b + 18; i++){
          const v = slump(i + k * 7 + 2, j + k * 7 + 2);
          if (v < .55 || n === GLOD) continue;
          const y = (j + slump(i + k * 17 + 5, j + k * 17 + 5) * .7 + .15) * ruta, x = (i + slump(i + k * 31, j + k * 31) * .7 + .15) * ruta;
          const yy = y + upp, a = (.35 + .35 * Math.sin(sek * 3 + v * 40)) * mjuk((1 - yy / h) * 2);
          if (yy < -4 || a <= 0) continue;
          glod.set([x - Math.sin(y * .012 + k * 2 + sek * .5) * 18, yy, 1 + 1.4 * slump(i + 9, j + 9), a], n++ * 4);
        }
      }
      return n;
    };
    /* Snön på julafton, se tema.js. Aldrig på spelen, där man ska läsa. */
    const snoar = document.documentElement.dataset.tema === 'jul' && !document.querySelector('.spelplan');
    const fyllSno = (b, h, s, sek) => {
      const antal = Math.min(GLOD, Math.round(14 + b / s / 50));
      for (let i = 0; i < antal; i++){
        const nara = slump(i, 3), hog = h + 20 * s, y = brak(slump(i, 5) + sek * (.045 + .05 * nara));
        glod.set([((i + slump(i, 7)) / antal) * b + Math.sin(sek * .6 + i * 2.4) * 16 * s, hog * (1 - y) - 10 * s, (1 + 1.6 * nara) * s, .28 + .45 * nara], i * 4);
      }
      return antal;
    };
    const lage = new Float32Array(16), lampor = new Float32Array(18);
    return {
      el, syns: false, kostar: 0, b: 0, h: 0, ljus: true, farger: false,
      las(){ this.farger = false; },
      matt(){
        const b = el.clientWidth, h = el.clientHeight;
        if (!b || !h) return false;
        /* Ytorna är platta, så halva upplösningen på en telefon syns inte men
           sparar både batteri och ryck. */
        const s = Math.min(devicePixelRatio || 1, b < 860 ? 1.5 : 1.25) * STEG[steg].skala;
        if (this.b !== b || this.h !== h || this.s !== s){ el.width = Math.round(b * s); el.height = Math.round(h * s); this.b = b; this.h = h; this.s = s; this.farger = false; }
        return true;
      },
      stall(){
        const cs = getComputedStyle(el), v = (n, r) => { const x = parseFloat(cs.getPropertyValue(n)); return isNaN(x) ? r : x; };
        const b = el.width, h = el.height;
        g.viewport(0, 0, b, h);
        g.useProgram(gloden.p);
        g.uniform2f(gloden.u('R'), b, h);
        g.useProgram(lagan.p);
        g.uniform2f(lagan.u('R'), b, h);
        f3(lagan, 'e0', '#965230'); f3(lagan, 'e1', '#D08046'); f3(lagan, 'e2', '#F0C484');
        g.useProgram(ljuset.p);
        g.uniform2f(u('R'), b, h);
        g.uniform2f(u('M'), b * v('--ljus-x', 50) / 100, h * v('--ljus-y', 60) / 100);
        g.uniform1f(u('rad'), h * v('--ljus-r', 45) / 100);
        this.styrka = v('--ljus-styrka', 1);
        if (this.styrkaNu === undefined || !gar()) this.styrkaNu = this.styrka;
        g.uniform1f(u('sida'), v('--ljus-sida', 1));
        /* Är en genre vald lyser hallen i genrens färg, dovt nog att läsa på. */
        const vald = hexAv(el, '--vald');
        this.mal = [vald ? bl(vald, NATT, .72) : hexAv(el, '--hall') || '#20332B', vald || hexAv(el, '--hall-ljus') || '#7FAE90'].map(rgb).flat();
        if (!this.nu || !gar()) this.nu = this.mal.slice();
        f3(ljuset, 'e0', '#965230');
        /* Lågorna: x i procent, höjden i bildpunkter, och varannan låga ett
           halvt varv senare. "12 300, 88 300, 40 180" */
        this.lagor = cs.getPropertyValue('--lagor').split(',').map(x => x.trim().split(/\s+/).map(Number)).filter(x => x.length > 1 && x[1]);
        this.golv = v('--lagor-golv', 0);
        /* I spelen är lågorna släckta tills någon svarar rätt (eld nedan). */
        this.vila = v('--lagor-vila', .42);
        this.sjalva = v('--lagor-sjalva', 1);
        this.farger = true;
      },
      rita(slag, sek){
        if (!this.b) return;
        if (!this.farger) this.stall();
        const b = el.width, h = el.height;
        /* Färgen och styrkan glider lika fort oavsett hur ofta det ritas. */
        const dt = Math.max(0, Math.min(.5, sek - (this.sek === undefined ? sek - .0167 : this.sek))), glid = 1 - Math.pow(.9, dt * 60), glid2 = 1 - Math.pow(.88, dt * 60);
        this.sek = sek;
        g.useProgram(ljuset.p);
        g.bindBuffer(g.ARRAY_BUFFER, yta);
        g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
        this.nu = this.nu.map((v, i) => v + (this.mal[i] - v) * glid);
        g.uniform3f(u('hall'), this.nu[0] / 255, this.nu[1] / 255, this.nu[2] / 255);
        g.uniform3f(u('ljus'), this.nu[3] / 255, this.nu[4] / 255, this.nu[5] / 255);
        this.styrkaNu += (this.styrka - this.styrkaNu) * glid2;
        g.uniform1f(u('styrka'), this.styrkaNu);
        /* Plattorna vrider sig ett hack på kicken, med en liten översläng. */
        const helt = Math.floor(slag), f = slag - helt, k = Math.min(1, f * 2.6) - 1;
        g.uniform1f(u('hack'), (helt + k * k * (2.4 * k + 1.4) + 1) % 1680);
        g.uniform1f(u('fram'), .12 + f * 1.75);
        g.uniform1f(u('puls'), Math.exp(-5 * f));
        g.uniform1f(u('matt'), 1 - .35 * f);
        /* Strålkastarna byter läge vartannat slag, två och två. */
        const par = Math.floor(slag / 2), x = Math.min(1, (slag / 2 - par) * 2.2), gang = x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2;
        for (let i = 0; i < 6; i++){
          const j = i < 3 ? i : 5 - i, vag = p => .10 + .62 * brak(Math.sin((j * 13 + (p + 40) % 40 * 5.3) * 127.1) * 43758.5);
          const v = (vag(par - 1) + (vag(par) - vag(par - 1)) * gang) * (i < 3 ? -1 : 1) * (j ? 1 : -1);
          const m = i % 3 + (i > 2) * 9;
          lampor[m] = b * (.5 + (i - 2.5) / 5 * 1.04); lampor[m + 3] = Math.sin(v); lampor[m + 6] = Math.cos(v);
        }
        g.uniform3fv(u('L'), lampor);
        lage.fill(0);
        this.lagor.slice(0, 4).forEach((l, i) => {
          /* Eldkastarna tänds på första slaget av åtta och brinner ut. De blir
             aldrig helt släckta, så att de inte blinkar. */
          const x = (slag + (l[2] || 0)) % 16, y = slag - eldslag;
          const w = Math.max(this.sjalva * brinn(x), brinn(y)), styrka = this.vila + (1 - this.vila) * w;
          const hojd = l[1] * (y < 7 ? eldstyrka : 1);
          if (styrka > .01) lage.set([b * l[0] / 100, h - this.golv * this.s, hojd * this.s, styrka], i * 4);
        });
        g.uniform4fv(u('J'), lage);
        g.disable(g.BLEND);
        g.drawElements(g.TRIANGLES, rutor.length, g.UNSIGNED_SHORT, 0);
        /* Lågorna och glöden ovanpå. Glöden stiger bara där det brinner. */
        g.enable(g.BLEND);
        g.useProgram(lagan.p);
        g.bindBuffer(g.ARRAY_BUFFER, remsa);
        g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
        g.uniform1f(lagan.u('t'), sek % 1000);
        for (let i = 0; i < 4; i++){
          if (lage[i * 4 + 3] < .01) continue;
          g.uniform4fv(lagan.u('j'), lage.subarray(i * 4, i * 4 + 4));
          g.uniform1f(lagan.u('e'), i * 17.3);
          g.drawArrays(g.TRIANGLE_STRIP, 0, SNITT * 2);
        }
        const strod = (n, farg) => {
          if (!n) return;
          g.useProgram(gloden.p);
          f3(gloden, 'e2', farg);
          g.bindBuffer(g.ARRAY_BUFFER, prickar);
          g.bufferData(g.ARRAY_BUFFER, glod.subarray(0, n * 4), g.DYNAMIC_DRAW);
          g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
          g.drawArrays(g.POINTS, 0, n);
        };
        strod(lage[2] > 0 ? fyllGlod(b, h, sek % 1000) : 0, '#F0C484');
        if (snoar) strod(fyllSno(b, h, this.s, sek % 1000), '#E5EBDC');
      }
    };
  }

  /* ---------- Klockan ---------- */

  /* Hinner enheten inte med ritas ljuset mer sällan och sedan grövre, ett steg i
     taget. Dansarna och rullningen går alltid före. ljus och dans är kortaste
     tiden mellan två bilder i millisekunder, skala är ljusets upplösning. */
  const STEG = [{ ljus: 0, dans: 0, skala: 1 }, { ljus: 30, dans: 0, skala: 1 }, { ljus: 30, dans: 0, skala: .7 }, { ljus: 45, dans: 30, skala: .55 }, { ljus: 80, dans: 45, skala: .55 }];
  /* Steget följer med till nästa sida, annars hade varje sida börjat med att
     hacka. sista betyder att stegen inte hjälper och inte ska provas igen. */
  const STEGNYCKEL = 'hardlist_steg';
  let steg = 0, sista = false;
  try {
    const s = (sessionStorage.getItem(STEGNYCKEL) || '').split(',');
    steg = Math.min(STEG.length - 1, Number(s[0]) || 0); sista = s[1] === '1';
  } catch(e){}
  function nyttSteg(n){
    steg = Math.max(0, Math.min(STEG.length - 1, n));
    try { sessionStorage.setItem(STEGNYCKEL, steg + ',' + (sista ? 1 : 0)); } catch(e){}
    alla.forEach(t => { if (t.ljus){ t.matt(); t.ritad = 0; } });
  }
  /* Utan grafikkort: börja på det fjärde steget. */
  function tungLjus(){ if (steg < 3) steg = 3; }

  /* Räknar hur lång tid bilderna tar, knappt en sekund åt gången. */
  let antal = 0, summa = 0, fran = 0, lugnt = 0, provat = false;
  function vag(ms){
    antal++; summa += ms;
    if (summa < 800 || antal < 4) return;
    const snitt = summa / antal;
    antal = summa = 0;
    if (snitt > 22 && !sista){
      lugnt = 0;
      /* Bara den som började på full kvalitet kan jämföra med den. */
      if (!fran) fran = steg ? Infinity : snitt;
      if (steg < STEG.length - 1) nyttSteg(steg + (snitt > 60 ? 2 : 1));
      else if (snitt > fran * .9){
        /* Inget av stegen hjälpte. Då är det inte hallen som bromsar, utan
           till exempel telefonens strömsparläge, och ljuset får tillbaka sin
           skärpa. */
        sista = true; nyttSteg(0);
      }
    } else if (snitt <= 22){
      fran = 0;
      /* Var det bara segt en stund går det upp igen, ett steg per sida. */
      if (steg && !provat && !sista && snitt < 18 && ++lugnt > 9){ provat = true; nyttSteg(steg - 1); }
    }
  }

  const gar = () => !RO && !pausad && !document.hidden;
  let ram = 0, tid = 0, sist = 0, rutor = 0, dansad = 0;
  const slagNu = () => tid / 400;
  function varv(nu){
    ram = 0;
    /* En skärm med 120 eller 144 bilder i sekunden behöver inte fler än ungefär
       60 av hallen. Det syns inte men halverar arbetet. */
    if (sist && nu - sist < 10){ ram = requestAnimationFrame(varv); return; }
    /* Tiden står still medan ingen dansar, så att alla fortsätter där de var. */
    if (sist){
      tid += Math.min(100, nu - sist);
      /* Medan sidan laddas hackar allt, och det säger inget om hallen. */
      if (nu - sist < 1000 && tid > (document.readyState === 'complete' ? 500 : 3000)) vag(nu - sist);
    }
    sist = nu;
    rutor++;
    const syns = [...alla].filter(t => t.syns), s = STEG[steg];
    const dansar = nu - dansad >= s.dans;
    if (dansar) dansad = nu;
    /* Målar sidan dansarna själv och inte hinner med, ritas var och en varannan
       gång, turvis. Då tappar dansen lite skärpa men aldrig takten. */
    const tungt = !arbetare && syns.reduce((k, t) => k + t.kostar, 0) > 9;
    syns.forEach((t, i) => {
      if (t.ljus){ if (nu - (t.ritad || 0) < s.ljus) return; t.ritad = nu; }
      else if (!dansar || (tungt && (rutor + i) % 2)) return;
      t.rita(slagNu(), tid / 1000);
    });
    if (arbetare){
      /* Svarar arbetaren inte har webbläsaren stängt den. */
      if (vantar && nu - vantar > 4000) sjalv(); else skicka();
    }
    if (syns.length && gar()) ram = requestAnimationFrame(varv); else sist = 0;
  }
  function starta(){ if (!ram && gar() && [...alla].some(t => t.syns)) ram = requestAnimationFrame(varv); }
  /* För den som inte vill ha rörelse: benet högst upp i sparken. */
  function stillbild(t){
    if (!t.matt()) return;
    t.rita(tid ? slagNu() : 8.02, tid ? tid / 1000 : 3);
    if (arbetare) skicka();
  }

  const oga = 'IntersectionObserver' in window ? new IntersectionObserver(l => l.forEach(e => {
    const t = e.target.hardlistTavla;
    if (!t) return;
    t.syns = e.isIntersecting;
    if (t.syns){ t.las(); stillbild(t); starta(); }
  }), { rootMargin: '80px 0px' }) : null;
  const matt = 'ResizeObserver' in window ? new ResizeObserver(l => l.forEach(e => {
    const t = e.target.hardlistTavla;
    if (t){ t.las(); stillbild(t); }
  })) : null;

  function klart(){
    redo = true;
    document.documentElement.classList.add('dansar');
    alla.forEach(t => { if (!t.ljus && t.syns) stillbild(t); });
    starta();
    setTimeout(resten, 300);
  }
  /* Tavlorna längre ner får sin första bild en i taget, så att de är klara när
     man rullar dit utan att allt målas på en gång när sidan laddas. */
  function resten(){
    const t = [...alla].find(t => !t.ljus && !t.malad);
    if (!t) return;
    t.malad = true;
    if (!t.syns) stillbild(t);
    setTimeout(resten, 120);
  }
  /* Utan arbetare målar sidan själv. */
  function sjalv(){
    if (arbetare) arbetare.terminate();
    arbetare = null; redo = false; vantar = 0;
    ko.clear();
    lasDanser().then(klart).catch(() => { /* Dansarna är dekoration. Utan dem fungerar sidan som vanligt. */ });
  }
  let hamtad = false;
  function hamta(){
    if (hamtad) return;
    hamtad = true;
    medOvningar = !!document.querySelector('canvas[data-ovningar]');
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || !OffscreenCanvas.prototype.transferToImageBitmap){ sjalv(); return; }
    try { arbetare = new Worker('/dans.js?v=' + VERSION + (medOvningar ? '&ovningar' : '')); } catch(e){ sjalv(); return; }
    const a = arbetare;
    a.onerror = () => { if (a === arbetare) sjalv(); };
    a.onmessage = e => {
      if (a !== arbetare) return;
      if (e.data === 'nej'){ sjalv(); return; }
      if (e.data === 'redo'){ klart(); return; }
      e.data.forEach(x => { const t = tavlor.get(x.id); if (t) t.visa(x.bild); else x.bild.close(); });
      vantar = 0;
      if (!ram) skicka();
    };
  }

  function satt(rot){
    (rot || document).querySelectorAll('canvas[data-dans],canvas.scenljus').forEach(el => {
      if (el.hardlistTavla) return;
      el.setAttribute('aria-hidden', 'true');
      const ljus = el.classList.contains('scenljus');
      const t = ljus ? Scenljus(el) : Tavla(el);
      if (!t){ el.remove(); return; }
      el.hardlistTavla = t;
      alla.add(t);
      if (!ljus) tavlor.set(t.id, t);
      /* Finns rörelserna redan ritas första rutan direkt, så att inget blinkar
         när en vy ritas om efter ett tryck. */
      stillbild(t);
      if (ljus){
        el.classList.add('tand');
        /* Tar telefonen tillbaka grafikminnet blir hallen platt igen. */
        el.addEventListener('webglcontextlost', () => { alla.delete(t); el.remove(); });
      }
      if (oga) oga.observe(el); else t.syns = true;
      if (matt) matt.observe(el);
      if (!ljus) hamta();
    });
    visaKnapp();
    /* Tavlor som försvunnit ur sidan, som när riggen ritas om. */
    alla.forEach(t => {
      if (t.el.isConnected) return;
      alla.delete(t); ko.delete(t);
      if (tavlor.delete(t.id) && arbetare && redo) arbetare.postMessage([{ id: t.id }]);
      if (oga) oga.unobserve(t.el);
      if (matt) matt.unobserve(t.el);
    });
  }
  /* Ny färg eller ny dans på en tavla som redan finns. */
  function byt(el, nytt){
    Object.assign(el.dataset, nytt || {});
    const t = el.hardlistTavla;
    if (t){ t.las(); if (!gar()) stillbild(t); }
  }

  /* ---------- Knappen ---------- */

  /* Knappen läggs i toppen av varje sida där något rör sig. Den ligger här och
     inte i menyns markup, som är lika på alla sidor. */
  function visaKnapp(){
    if (RO || !alla.size) return;
    let k = document.querySelector('.danspaus');
    if (!k){
      const plats = document.getElementById('konto-knapp');
      if (!plats) return;
      k = document.createElement('button');
      k.type = 'button';
      k.className = 'danspaus';
      k.dataset.danspaus = '';
      plats.before(k);
    }
    const text = pausad ? 'Starta rörelserna' : 'Pausa rörelserna';
    k.setAttribute('aria-label', text);
    k.title = text;
    k.innerHTML = pausad
      ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2v16l14-8z"/></svg>'
      : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2h5v16H3zM12 2h5v16h-5z"/></svg>';
  }
  document.addEventListener('click', e => {
    if (!(e.target instanceof Element) || !e.target.closest('[data-danspaus]')) return;
    pausad = !pausad;
    try { localStorage.setItem(NYCKEL, pausad ? 'av' : 'pa'); } catch(e2){}
    visaKnapp();
    starta();
  });
  /* Ett tryck kan ha valt en genre, och då byter hallen ljus. Fritt spel
     väljer också genre av sig självt när rankat öppnas, utan något tryck. */
  const lasOm = () => setTimeout(() => alla.forEach(t => {
    if (!t.ljus || !t.syns) return;
    t.las();
    if (!gar()) stillbild(t);
  }), 60);
  document.addEventListener('click', lasOm);
  new MutationObserver(lasOm).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-genre'] });
  document.addEventListener('visibilitychange', () => { sist = 0; starta(); });

  /* Tänder eldkastarna nu, när någon svarat rätt i ett spel. */
  function eld(styrka){ if (gar()){ eldslag = slagNu(); eldstyrka = styrka || 1; } }
  /* Läser om hallens ljus när sidan ändrat det. */
  function las(){ alla.forEach(t => { if (t.ljus){ t.las(); if (!gar()) stillbild(t); } }); }

  /* Ger en tavla en egen klocka: f svarar med slaget och hur mycket tyget
     släpar, 0 till 1. /dansa/ använder den för att stanna, stega och välja
     tempo. */
  function klocka(el, f){
    const t = el.hardlistTavla;
    if (t && !t.ljus){ t.egen = f; if (!gar()) stillbild(t); }
  }

  window.hardlistDans = { satt, byt, eld, las, klocka, get still(){ return !gar(); } };
  document.addEventListener('DOMContentLoaded', () => satt());
})();
