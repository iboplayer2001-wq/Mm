// draw one stroke; highlighter is a single path so its transparency stays even
function shpDraw(g,k){const a=k.p[0],q=k.p[1]||a,x=a[0],y=a[1],u=q[0],v=q[1];g.save();g.lineCap=g.lineJoin='round';g.strokeStyle=k.c;g.lineWidth=k.w;g.beginPath();
 if(k.sh==='rect')g.rect(x,y,u-x,v-y);else if(k.sh==='ell')g.ellipse((x+u)/2,(y+v)/2,Math.abs(u-x)/2,Math.abs(v-y)/2,0,0,7);
 else{g.moveTo(x,y);g.lineTo(u,v);if(k.sh==='arr'){const t=Math.atan2(v-y,u-x),h=Math.max(22,k.w*5);[-.45,.45].forEach(d=>{g.moveTo(u,v);g.lineTo(u+h*Math.cos(t+Math.PI+d),v+h*Math.sin(t+Math.PI+d))})}}g.stroke();g.restore()}
// ===== النص: رسم وقياس (الإصدار 2: مربع من الزاوية العلوية اليسرى، خط ولون وغامق ومائل وتسطير) =====
const FONTS=[['def','الخط الافتراضي','"Noto Sans Arabic"'],['cairo','القاهرة','Cairo'],['tajawal','تجوال','Tajawal'],['almarai','المرائي','Almarai'],['naskh','نسخ','"Noto Naskh Arabic"'],['amiri','أميري','Amiri'],['kufi','كوفي','"Noto Kufi Arabic"'],['reem','ريم كوفي','"Reem Kufi"'],['ruqaa','رقعة','"Aref Ruqaa"'],['messiri','المسيري','"El Messiri"'],['lemonada','ليمونادا','Lemonada'],['changa','تشانغا','Changa'],['serif','Serif (إنجليزي)','"Times New Roman",Georgia,serif'],['mono','Mono (إنجليزي)','"Courier New",monospace'],['hand','Handwriting (إنجليزي)','Caveat']];
const fam=k=>((FONTS.find(f=>f[0]===k.f)||FONTS[0])[2])+',"Noto Sans Arabic",system-ui,sans-serif',LH=1.35,RTL_RE=/[֐-ࣿיִ-﷿ﹰ-﻿]/,tctx=document.createElement('canvas').getContext('2d'),asked=new Set();
const isRtl=t=>{const m=t.match(/[A-Za-zÀ-ʸͰ-ϿЀ-ԯ֐-ࣿיִ-﷿ﹰ-﻿]/);return!!m&&RTL_RE.test(m[0])};
const tfont=k=>(k.i?'italic ':'')+(k.b?700:400)+' '+k.z+'px '+fam(k);
function tlay(k,g){g=g||tctx;g.font=tfont(k);const rtl=isRtl(k.s);g.direction=rtl?'rtl':'ltr';const lines=k.s.split('\n').map(t=>({s:t,w:g.measureText(t).width})),m=g.measureText('Mg');
 return{rtl,lines,w:Math.max(1,...lines.map(l=>l.w)),h:lines.length*k.z*LH,asc:m.fontBoundingBoxAscent??k.z*.92,desc:m.fontBoundingBoxDescent??k.z*.25}}
function repaintAll(){sheets().forEach(e=>live.has(e)&&paint(e))}
function ensureFont(k){if(!document.fonts)return;const f=tfont({...k,z:20}),key=f+'|'+k.s;if(document.fonts.check(f,k.s)||asked.has(key))return;asked.add(key);document.fonts.load(f,k.s).then(repaintAll,()=>{})}
function tbox(k){if(k.v===2){const L=tlay(k);return{x:k.x,y:k.y,w:L.w,h:L.h}}
 tctx.font='600 '+k.z+'px "Noto Sans Arabic",system-ui,sans-serif';const r=RTL_RE.test(k.s);tctx.direction=r?'rtl':'ltr';const ls=k.s.split('\n'),w=Math.max(1,...ls.map(l=>tctx.measureText(l).width));return{x:r?k.x-w:k.x,y:k.y,w,h:ls.length*k.z*LH}}
const inBox=(k,x,y)=>{const q=tbox(k);return x>=q.x-14&&x<=q.x+q.w+14&&y>=q.y-14&&y<=q.y+q.h+14};
function txtDraw(g,k){
 if(k.v!==2){g.save();g.fillStyle=k.c;g.font='600 '+k.z+'px "Noto Sans Arabic",system-ui,sans-serif';g.direction=/[֐-ࣿ]/.test(k.s)?'rtl':'ltr';g.textAlign='start';g.textBaseline='top';k.s.split('\n').forEach((l,n)=>g.fillText(l,k.x,k.y+n*k.z*1.35));g.restore();return}
 if(!k.s)return;ensureFont(k);const L=tlay(k,g),lh=k.z*LH,base=(lh-(L.asc+L.desc))/2+L.asc;
 g.save();g.font=tfont(k);g.direction=L.rtl?'rtl':'ltr';g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=g.strokeStyle=k.c;g.lineWidth=Math.max(1.5,k.z/16);g.lineCap='butt';
 L.lines.forEach((l,n)=>{const x=k.x+(L.rtl?L.w-l.w:0),y=k.y+n*lh+base;g.fillText(l.s,x,y);if(k.u&&l.w){g.beginPath();g.moveTo(x,y+k.z*.1);g.lineTo(x+l.w,y+k.z*.1);g.stroke()}});g.restore()}
function draw(g,k){if(k.t==='cov'){g.save();g.fillStyle=k.c;g.fillRect(k.x,k.y,k.w,k.h);g.restore();return}if(k.t==='shp')return shpDraw(g,k);if(k.t==='txt')return txtDraw(g,k);if(k.t==='stk')return stkDraw(g,k);g.save();g.lineCap=g.lineJoin='round';g.strokeStyle=k.c;if(k.t==='hi'&&k.glow){g.shadowColor=k.c;g.shadowBlur=Math.max(5,k.w*.85);g.lineWidth=k.w*1.22;g.globalAlpha=k.a==null?.48:k.a;}if(k.t==='er')g.globalCompositeOperation='destination-out';if(k.t==='hi')g.globalAlpha=k.a==null?.35:k.a;
 const p=k.p;if(k.t==='pen'&&k.a!=null&&k.a<1)return g.restore(),drawA(g,k);if(k.t==='pen'){const L=p.length,f=k.from||0,wd=q=>k.b?k.w*(.3+1.8*q[2]):k.w*(.4+1.2*q[2]),md=(a,z)=>[(a[0]+z[0])/2,(a[1]+z[1])/2];
  if(L===1){g.lineWidth=wd(p[0]);g.beginPath();g.moveTo(p[0][0],p[0][1]);g.lineTo(p[0][0],p[0][1]);g.stroke()}
  for(let n=f?f+1:1;n<L;n++){const a=p[n-2],c=p[n-1],s0=a?md(a,c):c,e0=md(c,p[n]);g.lineWidth=wd(c);g.beginPath();g.moveTo(s0[0],s0[1]);g.quadraticCurveTo(c[0],c[1],e0[0],e0[1]);g.stroke()}
  if(k.from===undefined&&L>1){const a=md(p[L-2],p[L-1]);g.lineWidth=wd(p[L-1]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(p[L-1][0],p[L-1][1]);g.stroke()}}
 else{g.lineWidth=k.w;g.beginPath();g.moveTo(p[0][0],p[0][1]);p.forEach(q=>g.lineTo(q[0],q[1]));g.stroke()}g.restore()}
// translucent pen: the whole stroke is drawn opaque on a scratch canvas, then laid on the page once with the chosen depth (no dark beads where segments overlap)
let ghost=null;
function drawA(g,k){const pad=k.w*2.2+4;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const q of k.p){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]}
 x0=Math.max(0,Math.floor(x0-pad));y0=Math.max(0,Math.floor(y0-pad));x1=Math.min(W,Math.ceil(x1+pad));y1=Math.min(H,Math.ceil(y1+pad));const w=x1-x0,h=y1-y0;if(w<=0||h<=0)return;
 if(!ghost){ghost=document.createElement('canvas');ghost.width=W;ghost.height=H}
 const q=ghost.getContext('2d');q.clearRect(x0,y0,w,h);draw(q,{...k,a:1,from:undefined});
 g.save();g.globalAlpha=k.a;g.drawImage(ghost,x0,y0,w,h,x0,y0,w,h);g.restore();q.clearRect(x0,y0,w,h)}
const depth={pen:1,brush:1,hi:.35};
const redos=new WeakMap(),redoOf=p=>redos.get(p)||(redos.set(p,[]),redos.get(p));
const sheets=()=>[...$('pages').children],live=new Set();
function paint(el=sheets()[i]){const cv=el&&el.querySelector('canvas');if(!cv)return;const g=cv.getContext('2d',{desynchronized:true}),p=b.pages[sheets().indexOf(el)];g.clearRect(0,0,W,H);p.s.forEach(k=>{if(!te||te.k!==k)draw(g,k)});if(s&&s.page===p&&s.t!=='hi'&&s.t!=='shp'&&!(s.t==='pen'&&s.a<1))draw(g,s)}
const mem={},io=(m,f)=>new Promise((ok,no)=>{if(!db)return no();const t=db.transaction('d',m),q=f(t.objectStore('d'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=no});
// الصور تُخزَّن الآن كـ Blob (أسرع وأخف من base64)، والنسخ القديمة (نص data:) تبقى تعمل كما هي
const urls=new Map();
async function raw(id){if(!mem[id])mem[id]=await io('readonly',o=>o.get(id));return mem[id]}
async function image(id){const v=await raw(id);if(v instanceof Blob){let u=urls.get(v);if(!u){u=URL.createObjectURL(v);urls.set(v,u)}return u}return v}
const asData=v=>v instanceof Blob?new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(v)}):v;
async function sheet(p){const g=document.createElement('canvas');g.width=W;g.height=H;const q=g.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,W,H);
 if(p.img){const m=new Image();m.src=await image(p.img);await m.decode();q.drawImage(m,0,0,W,H)}else ruled(q,p.bg);return g}

