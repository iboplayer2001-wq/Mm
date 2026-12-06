// يجهّز pdf.js ويشغّله في Web Worker حقيقي (قبل ذلك كان يعمل على الخيط الرئيسي فيجمّد الواجهة)
function ensurePdf(){const set=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'};if(window.pdfjsLib){set();return Promise.resolve()}
 return pdfReady||(pdfReady=new Promise((ok,no)=>{const t=document.createElement('script');t.src=PDFJS+'pdf.min.js';t.crossOrigin='anonymous';t.onload=ok;t.onerror=()=>{pdfReady=null;no(new Error('pdfjs'))};document.head.append(t)}).then(set))}
function prog(t){say(t);if(!$('ed').hidden){const h=$('hint');if(t)h.textContent=t;else if(/^استيراد/.test(h.textContent))h.textContent=''}}
// يضيف أوراقًا لصفحات وصلت بعد فتح الدفتر بدون إعادة بناء الشاشة
function grow(){if(!b)return;const box=$('pages');while(box.children.length<b.pages.length){const e=document.createElement('div');e.className='sheet';box.append(e)}fit();near();buttons()}
async function importPdf(file){say('جارٍ فتح الملف…');let doc=null;
 try{await ensurePdf();doc=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  const n=Math.min(doc.numPages,100),stamp=Date.now(),pages=[],res=new Array(n+2);let nb=null,nextPage=1,nextJob=1,wr=Promise.resolve(),bad=0,wfail=0;
  const one=async k=>{let g=null;try{const pg=await doc.getPage(k),base=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(W/base.width,H/base.height)}),ox=Math.round((W-v.width)/2),oy=Math.round((H-v.height)/2);
    g=document.createElement('canvas');g.width=W;g.height=H;const q=g.getContext('2d',{alpha:false});q.fillStyle='#fff';q.fillRect(0,0,W,H);
    const[,c]=await Promise.all([pg.render({canvasContext:q,viewport:v,transform:[1,0,0,1,ox,oy]}).promise,pg.getTextContent()]);
    const words=textItems(c,v,ox,oy),blob=await new Promise(ok=>g.toBlob(ok,'image/jpeg',.85))||g.toDataURL('image/jpeg',.85);pg.cleanup();return{id:'img:'+stamp+':'+k,blob,words}}
   catch(_){bad++;if(!g){g=document.createElement('canvas');g.width=W;g.height=H}if(!g.width){g.width=W;g.height=H}const q=g.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,W,H);return{id:'img:'+stamp+':'+k,blob:g.toDataURL('image/jpeg',.8),words:[]}}
   finally{if(g){g.width=g.height=0}}};
  // الصفحات الجاهزة تُضاف بالترتيب فور اكتمالها، وتُحفظ على دفعات في الخلفية
  const flush=()=>{const got=[];while(nextPage<=n&&res[nextPage]){got.push(res[nextPage]);res[nextPage]=null;nextPage++}if(!got.length)return;
   got.forEach(r=>{mem[r.id]=r.blob;mem['txt:'+r.id]=r.words;pages.push({bg:'blank',s:[],img:r.id})});
   if(db)wr=wr.then(()=>io('readwrite',o=>{let q;got.forEach(r=>{o.put(r.blob,r.id);q=o.put(r.words,'txt:'+r.id)});return q})).catch(()=>{wfail=1});
   if(!nb){nb={id:uid(),name:file.name.replace(/\.pdf$/i,''),pages,f:cur,t:Date.now()};books.unshift(nb);open(nb)}else if(b===nb)grow();
   store();prog('استيراد الصفحات '+(nextPage-1)+' من '+n)};
  const lane=async()=>{for(;;){const k=nextJob++;if(k>n)return;res[k]=await one(k);flush()}};
  await Promise.all(Array.from({length:Math.min(3,n)},lane));await wr;
  prog('');say(wfail?'تعذّر حفظ بعض الصفحات. خذ نسخة احتياطية.':bad?'تعذّر عرض '+bad+' من الصفحات.':doc.numPages>n?'استوردت أول 100 صفحة فقط.':'')}
 catch(_){say(window.pdfjsLib?'تعذّر استيراد الملف. تأكد أنه PDF سليم وغير محمي بكلمة سر.':'تعذّر تحميل قارئ PDF. اتصل بالإنترنت وأعد فتح الصفحة.')}
 finally{try{doc&&doc.destroy()}catch(_){}}}
$('pdf').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importPdf(f)};
let rcCache=null;['scroll','resize'].forEach(n=>addEventListener(n,()=>{if(rcCache)rcCache.r=rcCache.cv.getBoundingClientRect()},{passive:true,capture:true}));
function pt(e,cv){const r=rcCache&&rcCache.cv===cv?rcCache.r:cv.getBoundingClientRect();return[Math.round((e.clientX-r.left)*W/r.width),Math.round((e.clientY-r.top)*H/r.height),e.pointerType==='pen'?Math.round(e.pressure*100)/100:.5]}
const on=id=>$(id).getAttribute('aria-pressed')==='true';
function fling(vx,vy){const v=$('view');let last=performance.now();const step=t=>{const d=Math.min(40,t-last);last=t;v.scrollBy(vx*d,vy*d);const f=Math.pow(.995,d);vx*=f;vy*=f;if(Math.abs(vx)+Math.abs(vy)>.05)glide=requestAnimationFrame(step)};glide=requestAnimationFrame(step)}
let seenPen=false,queued=0;
const schedule=()=>{if(!queued)queued=requestAnimationFrame(frame)};
function frame(){cancelAnimationFrame(queued);queued=0;if(pan&&(pan.dx||pan.dy)){$('view').scrollBy(pan.dx,pan.dy);pan.dx=pan.dy=0}if(!s)return;
 if(s.t==='hi'||s.t==='shp'){const o=s.el.querySelector('canvas.live'),g=o.getContext('2d');g.clearRect(0,0,W,H);draw(g,s.t==='shp'?s:{...s,t:'live'})}else if(s.t==='pen'&&s.a<1){draw(s.el.querySelector('canvas.live').getContext('2d'),{...s,a:1,from:s.done});s.done=s.p.length-1}else{draw(s.el.querySelector('canvas').getContext('2d'),s.t==='pen'?{...s,from:s.done}:{...s,p:s.p.slice(s.done)});s.done=s.p.length-1}}
// ---- التأشير الذكي: يحوّل ضربة القلم الحرة إلى أشرطة مثبّتة على حبر الكلمات فعلاً (سطراً سطراً) ----
const warming=new Set(),sgid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function warm(p){if(p&&p.img&&!cache[p.img]&&!warming.has(p.img)){warming.add(p.img);wordsOf(p).catch(()=>{}).then(()=>warming.delete(p.img))}}
function snapHi(words,k){
 const P=k.p;if(!P||P.length<2||!words||!words.length)return null;
 // نكثّف المسار فلا تفوتنا كلمة عند السحب السريع
 const S=[];for(let n=0;n<P.length;n++){const a=P[n],z=P[n+1]||a,d=Math.hypot(z[0]-a[0],z[1]-a[1]),m=Math.max(1,Math.ceil(d/3));for(let j=0;j<m;j++)S.push([a[0]+(z[0]-a[0])*j/m,a[1]+(z[1]-a[1])*j/m]);if(!P[n+1])S.push([a[0],a[1]])}
 let len=0;for(let n=1;n<P.length;n++)len+=Math.hypot(P[n][0]-P[n-1][0],P[n][1]-P[n-1][1]);if(len<8)return null;
 const lines=new Map();words.forEach(w=>{const l=lines.get(w.line)||lines.set(w.line,{id:w.line,ws:[],y0:1e9,y1:-1e9}).get(w.line);l.ws.push(w);l.y0=Math.min(l.y0,w.y);l.y1=Math.max(l.y1,w.y+w.h)});
 const L=[...lines.values()];L.forEach(l=>{l.c=(l.y0+l.y1)/2;l.h=l.y1-l.y0;l.ws.sort((a,z)=>a.x-z.x)});
 // كل نقطة من المسار تُنسب لأقرب سطر (مركز السطر) بشرط أن تكون قريبة منه عمودياً
 const hit=new Map();
 S.forEach(([x,y],n)=>{let best=null,bd=1e9;L.forEach(l=>{const d=Math.abs(l.c-y);if(d<bd){bd=d;best=l}});if(!best||bd>best.h*.75)return;
  const h=hit.get(best)||hit.set(best,{x0:1e9,x1:-1e9}).get(best);h.x0=Math.min(h.x0,x);h.x1=Math.max(h.x1,x)});
 const a=S[0],z=S[S.length-1],inW=(w,q)=>q[0]>=w.x&&q[0]<=w.x+w.w&&q[1]>=w.y-w.h*.3&&q[1]<=w.y+w.h*1.3;
 const out=[],gid=sgid();
 [...hit.entries()].sort((u,v)=>u[0].c-v[0].c).forEach(([l,h])=>{
  const idx=[];l.ws.forEach((w,n)=>{const ov=Math.min(w.x+w.w,h.x1)-Math.max(w.x,h.x0);
   // الكلمة تُؤخذ إن غطّى التأشير 35٪ منها على الأقل، أو بدأ/انتهى التأشير داخلها
   if((ov>0&&ov>=w.w*.35)||inW(w,a)||inW(w,z))idx.push(n)});
  if(!idx.length)return;
  const grp=l.ws.slice(Math.min(...idx),Math.max(...idx)+1),x=Math.min(...grp.map(w=>w.x)),e=Math.max(...grp.map(w=>w.x+w.w)),[t0,hh]=bandOf(grp),m=Math.round(t0+hh/2);
  out.push({...k,w:Math.round(hh),p:[[Math.round(x+hh/2),m,.5],[Math.round(Math.max(x+hh/2+1,e-hh/2)),m,.5]],sg:gid})});
 return out.length?out:null}
function bind(cv,el){
 cv.onpointerdown=e=>{if(pz)return;cancelAnimationFrame(glide);
  // the first time a stylus touches, fingers switch to scrolling
  if(e.pointerType==='pen'&&!seenPen){seenPen=true;$('penOnly').setAttribute('aria-pressed',true);mode()}
  const finger=e.pointerType==='touch';tap=null;if(!ro&&!te&&(tool==='hand'||tool==='edt'||(finger&&on('penOnly')&&tool!=='txt'&&tool!=='stk'&&tool!=='dp')))tap={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,sc:$('view').scrollTop,el,cv};
  if(tool==='txt'){if(s||mv)return;const[x,y]=pt(e,cv),pi=sheets().indexOf(el),p=b.pages[pi],was=!!te,pb=te?te.back:null;commitText(false,true);i=pi;const hit=[...p.s].reverse().find(k=>k.t==='txt'&&inBox(k,x,y));
   if(hit){backTool=pb;startText(el,p,hit,false)}else if(was)leaveTool('txt',pb);else startText(el,p,{t:'txt',v:2,c:color,x,y,z:tstyle.z,s:'',f:tstyle.f,b:tstyle.b,u:tstyle.u,i:tstyle.i},true);return}
   if((tool==='hand'||tool==='edt')&&e.pointerType!=='mouse')return;
  if(tool==='hand'||tool==='edt'||(finger&&on('penOnly'))){if(pan||s)return;cv.setPointerCapture(e.pointerId);pan={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,vx:0,vy:0};return}
  if(tool==='stk'||tool==='dp'){if(s)return;cv.setPointerCapture(e.pointerId);i=sheets().indexOf(el);const p=page(),[x,y]=pt(e,cv);if(tool==='dp'){dropAt(p,x,y);return}
   const hit=[...p.s].reverse().find(q=>q.t==='stk'&&hitStk(q,x,y));
   if(hit){startStk(el,p,hit);return}
   if(ske){const bk=ske.back;endStk();if(!bk)leaveTool('stk');return}
   if(!stk){$('hint').textContent='اختر ملصقًا من القائمة أولًا';return}
   const k={t:'stk',...stk,x,y,w:+$('size').value*40*(stk.i?1.3:1)};p.s.push(k);redos.set(p,[]);buttons();startStk(el,p,k);return}
  if(s)return;if(tool==='hi'&&on('smarthi'))warm(b.pages[sheets().indexOf(el)]);cv.setPointerCapture(e.pointerId);rcCache={cv,r:cv.getBoundingClientRect()};i=sheets().indexOf(el);const z=+$('size').value;s={id:e.pointerId,el,page:page(),t:tool==='brush'?'pen':tool,...(tool==='brush'?{b:1}:{}),...(tool==='shp'?{sh:shp}:{}),...(tool==='hi'&&glowHighlighter?{glow:true}:{}),...((tool==='pen'||tool==='brush'||tool==='hi')&&depth[tool]!==(tool==='hi'?.35:1)?{a:depth[tool]}:{}),c:color,w:tool==='shp'?z*1.2:tool==='pen'?z:tool==='brush'?z*1.5:tool==='hi'?z*8:z*10,p:[pt(e,cv)],done:0};
  if(tool==='hi'||tool==='shp'||s.a<1){const o=document.createElement('canvas');o.className='live'+(tool==='shp'?' shp':'');if(s.a!=null)o.style.opacity=s.a;o.width=W;o.height=H;el.append(o)}schedule();buttons()};
 cv.onpointermove=e=>{if(mv&&e.pointerId===mv.id){const[x,y]=pt(e,cv);mv.k.x=x+mv.dx;mv.k.y=y+mv.dy;paint(mv.el);return}if(pan&&e.pointerId===pan.id){const dx=pan.x-e.clientX,dy=pan.y-e.clientY,d=Math.max(8,e.timeStamp-pan.t);pan.dx=(pan.dx||0)+dx;pan.dy=(pan.dy||0)+dy;Object.assign(pan,{x:e.clientX,y:e.clientY,t:e.timeStamp,vx:pan.vx*.4+dx/d*.6,vy:pan.vy*.4+dy/d*.6});schedule();return}
  if(!s||e.pointerId!==s.id)return;const all=e.getCoalescedEvents?e.getCoalescedEvents():[];if((s.t==='hi'&&on('straight'))||s.t==='shp')s.p=[s.p[0],pt(e,cv)];else(all.length?all:[e]).forEach(q=>{const n=pt(q,cv),l=s.p[s.p.length-1];if(s.t!=='pen'||!l||Math.hypot(n[0]-l[0],n[1]-l[1])>=.5){if(l&&q.pointerType==='pen')n[2]=Math.round((l[2]*.45+n[2]*.55)*100)/100;s.p.push(n)}});if(s.t==='pen')frame();else schedule()};
 cv.onpointerup=cv.onpointercancel=e=>{if(tap&&tap.id===e.pointerId){const q=tap;tap=null;if(e.type==='pointerup'&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<10&&e.timeStamp-q.t<450&&Math.abs($('view').scrollTop-q.sc)<4){const pi=sheets().indexOf(q.el),p=b.pages[pi],[x,y]=pt(e,q.cv),hit=[...p.s].reverse().find(k=>(k.t==='txt'&&inBox(k,x,y))||(k.t==='stk'&&hitStk(k,x,y)));if(hit){pan=null;i=pi;backTool=tool;if(hit.t==='stk'){tool='stk';tools();startStk(q.el,p,hit);return}tool='txt';color=penColor;tools();startText(q.el,p,hit,false);return}if(tool==='edt'){pan=null;i=pi;editAt(q.el,x,y);return}}}
  if(mv&&e.pointerId===mv.id){mv=null;store();buttons();return}if(pan&&e.pointerId===pan.id){frame();if(e.type==='pointerup'&&e.timeStamp-pan.t<80)fling(pan.vx,pan.vy);pan=null}
  if(!s||e.pointerId!==s.id)return;rcCache=null;const{id,el:_,page:p,done,...k}=s;if(k.t==='shp'&&(k.p.length<2||Math.hypot(k.p[1][0]-k.p[0][0],k.p[1][1]-k.p[0][1])<6)){s=null;el.querySelector('canvas.live')?.remove();return}let ks=[k];if(k.t==='hi'&&p.img&&on('smarthi')){const ws=cache[p.img];if(ws){try{const r=snapHi(ws,k);if(r)ks=r}catch(_){}}else{const k0=k;wordsOf(p).then(ws=>{const i0=p.s.indexOf(k0);if(i0<0||!ws)return;const r=snapHi(ws,k0);if(!r)return;p.s.splice(i0,1,...r);paint(el);store()}).catch(()=>{})}}p.s.push(...ks);s=null;el.querySelector('canvas.live')?.remove();redos.set(p,[]);if(k.t==='hi'&&ks.length===1&&!ks[0].sg)draw(cv.getContext('2d'),ks[0]);else paint(el);buttons();store()};
}
function mode(){$('view').classList.toggle('scroll',tool==='hand'||tool==='edt');$('view').classList.toggle('select',tool==='sel');
 if(tool!=='sel'){sel=null;$('out').hidden=true;$('selbar').hidden=true;grips.forEach(g=>g.remove());document.querySelectorAll('.pickbox').forEach(e=>e.remove());$('hint').textContent=''}else if(!sel)$('hint').textContent='اضغط على الكلام لتحديده';if(tool==='edt')$('hint').textContent='اضغط على سطر من الملف لتعديله';edtOutline()}
// a long press on a word starts selecting, from scrolling or with a finger in pen-only mode
let hold=null,held=false;const drop=()=>{if(hold){clearTimeout(hold.timer);hold=null}};
$('view').addEventListener('pointerdown',e=>{drop();held=false;const el=e.target.closest('.sheet');if(!el||e.target.closest('.grip')||!e.isPrimary)return;
 if(!(tool==='hand'||tool==='sel'||(e.pointerType==='touch'&&on('penOnly'))))return;
 hold={x:e.clientX,y:e.clientY,timer:setTimeout(async()=>{const h=hold;hold=null;if(!b||s||!b.pages[sheets().indexOf(el)].img)return;held=true;pan=null;if(tool!=='sel'){before=tool;tool='sel';tools()}await selectAt(el,h.x,h.y);if(navigator.vibrate)navigator.vibrate(30)},450)}},true);
$('view').addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)drop()},true);
['pointerup','pointercancel','scroll'].forEach(n=>$('view').addEventListener(n,drop,true));
$('view').addEventListener('contextmenu',e=>e.preventDefault());
$('view').addEventListener('click',e=>{if(held){held=false;return}const el=e.target.closest('.sheet');if(tool==='sel'&&el&&!e.target.closest('.grip'))selectAt(el,e.clientX,e.clientY)});
function shift(d){if(!sel)return;sel.z=Math.max(sel.a,Math.min(sel.words.length-1,sel.z+d));refresh()}
$('more').onclick=()=>shift(1);$('less').onclick=()=>shift(-1);
function changed(msg){const p=sel.page;redos.set(p,[]);i=b.pages.indexOf(p);paint(sheets()[i]);buttons();store();$('hint').textContent=msg}
$('mark').onclick=()=>{if(!sel)return;byLine().forEach(l=>{const x=Math.min(...l.map(w=>w.x)),z=Math.max(...l.map(w=>w.x+w.w)),[t0,h]=bandOf(l),m=Math.round(t0+h/2);
  sel.page.s.push({t:'hi',c:hiColor,w:Math.round(h),p:[[Math.round(x+h/2),m,.5],[Math.round(Math.max(x+h/2+1,z-h/2)),m,.5]]})});changed('تم التأشير')};
// removes any highlight stroke that touches the selected words
// تعديل نص الملف المستورد: الكلمات المحددة تُغطّى بلون الورقة ويظهر مكانها نص عادي قابل للتعديل والتحريك
async function sampleInk(p,x,y,w,h){const G=await sheet(p),q=G.getContext('2d',{willReadFrequently:true}),X=Math.max(0,Math.floor(x)),Y=Math.max(0,Math.floor(y)),Wd=Math.min(W-X,Math.ceil(w)),Hd=Math.min(H-Y,Math.ceil(h));
 if(Wd<1||Hd<1)return{bg:'#ffffff',ink:'#111827'};const d=q.getImageData(X,Y,Wd,Hd).data,bins=new Map();
 for(let n=0;n<d.length;n+=4){const key=(d[n]>>4)<<8|(d[n+1]>>4)<<4|(d[n+2]>>4),e=bins.get(key)||[0,0,0,0];e[0]++;e[1]+=d[n];e[2]+=d[n+1];e[3]+=d[n+2];bins.set(key,e)}
 let top=null;bins.forEach(e=>{if(!top||e[0]>top[0])top=e});const br=top[1]/top[0],bgc=top[2]/top[0],bb=top[3]/top[0];
 let far=0,fr=17,fg=24,fb=39,ar=0,ag=0,ab=0,an=0;
 for(let n=0;n<d.length;n+=4){const df=Math.abs(d[n]-br)+Math.abs(d[n+1]-bgc)+Math.abs(d[n+2]-bb);if(df>far){far=df;fr=d[n];fg=d[n+1];fb=d[n+2]}if(df>260){ar+=d[n];ag+=d[n+1];ab+=d[n+2];an++}}
 if(an>5){fr=ar/an;fg=ag/an;fb=ab/an}if(far<120){fr=17;fg=24;fb=39}
 const hx=v=>Math.round(v).toString(16).padStart(2,'0');return{bg:'#'+hx(br)+hx(bgc)+hx(bb),ink:'#'+hx(fr)+hx(fg)+hx(fb)}}
// يحوّل أسطر الملف إلى نص قابل للتعديل (الأصل يُغطّى بلون الورقة) ويفتح محرّر النص على أولها
async function toEditable(p,ls){const pi=b.pages.indexOf(p),sh0=sheets()[pi];if(!ls.length||!sh0)return;
 $('hint').textContent='جارٍ التحضير…';const covs=[],txts=[];
 for(const l of ls){const x0=Math.min(...l.map(w=>w.x)),x1=Math.max(...l.map(w=>w.x+w.w)),[t0,hh]=bandOf(l),pad=Math.max(2,hh*.08),cx=Math.round(x0-pad),cy=Math.round(t0-pad),cw=Math.round(x1-x0+pad*2),ch=Math.round(hh+pad*2);
  const col=await sampleInk(p,cx,cy,cw,ch),text=l.map(w=>w.t).join(' '),z0=Math.max(14,Math.round(hh*.78)),k={t:'txt',v:2,c:col.ink,x:Math.round(x0),y:0,z:z0,s:text,f:'def',b:0,u:0,i:0};
  if(!RTL_RE.test(text)&&/[A-Za-z]/.test(text)){let best=1e9;[['serif',0],['serif',1],['def',0],['def',1]].forEach(([f,bd])=>{const w=tlay({...k,f,b:bd}).w,e=Math.abs(w-(x1-x0))/(x1-x0);if(e<best){best=e;k.f=f;k.b=bd}});
   const w=tlay(k).w;if(w>0)k.z=Math.max(10,Math.round(z0*(x1-x0)/w))}
  const z=k.z,L=tlay(k);k.y=Math.round(t0+(hh-z*LH)/2);k.x=L.rtl?Math.round(x1-L.w):Math.round(x0);
  covs.push({t:'cov',c:col.bg,x:cx,y:cy,w:cw,h:ch});txts.push(k)}
 p.s.push(...covs,...txts);redos.set(p,[]);i=pi;paint(sh0);buttons();store();$('hint').textContent='';
 const back=tool==='edt'?'edt':'hand';tool='txt';color=penColor;backTool=back;tools();startText(sh0,p,txts[0],false)}
$('editsel').onclick=()=>{if(!sel)return;const p=sel.page,ls=byLine();sel=null;refresh();toEditable(p,ls)};
// خطوط متقطعة حول كل سطر نصّي في الصفحات القريبة أثناء أداة التعديل
let edTimer=0;
function edtOutline(){document.querySelectorAll('.edov').forEach(n=>{if(tool!=='edt')n.remove()});if(tool!=='edt'||!b)return;const vr=$('view').getBoundingClientRect();
 sheets().forEach(async(el,pi)=>{const r=el.getBoundingClientRect(),p=b.pages[pi];if(r.bottom<vr.top-400||r.top>vr.bottom+400||!p||!p.img||el.querySelector('.edov'))return;
  const ws=await wordsOf(p);if(!ws||tool!=='edt'||el.querySelector('.edov'))return;const ov=document.createElement('div'),ls=new Map();ov.className='edov';
  ws.forEach(w=>ls.has(w.line)?ls.get(w.line).push(w):ls.set(w.line,[w]));
  ls.forEach(l=>{const x0=Math.min(...l.map(w=>w.x)),x1=Math.max(...l.map(w=>w.x+w.w)),[t0,hh]=bandOf(l),d=document.createElement('div');d.style.cssText='left:'+x0/W*100+'%;top:'+t0/H*100+'%;width:'+(x1-x0)/W*100+'%;height:'+hh/H*100+'%';ov.append(d)});el.append(ov)})}
$('view').addEventListener('scroll',()=>{if(tool==='edt'){clearTimeout(edTimer);edTimer=setTimeout(edtOutline,120)}},{passive:true});
// أداة «تعديل نص الملف»: اضغط على أي سطر من الملف فيصير نصًّا يُعدَّل ويُحرَّك مباشرة
async function editAt(el,x,y){const p=b.pages[sheets().indexOf(el)],say2=m=>$('hint').textContent=m;if(!p||!p.img)return say2('هذه الصفحة بلا نص مستورد');
 const ws=await wordsOf(p);if(!ws)return say2('تعذّر قراءة نص هذه الصفحة');
 const hit=ws.find(w=>x>=w.x-8&&x<=w.x+w.w+8&&y>=(w.bt??w.y)-8&&y<=(w.bb??w.y+w.h)+8);if(!hit)return say2('اضغط على سطر من النص لتعديله');
 toEditable(p,[ws.filter(w=>w.line===hit.line)])}
$('unmark').onclick=()=>{if(!sel)return;const words=picked(),n=sel.page.s.length;
 sel.page.s=sel.page.s.filter(k=>{if(k.t!=='hi')return true;const xs=k.p.map(q=>q[0]),ys=k.p.map(q=>q[1]),r=k.w/2;return!words.some(w=>Math.min(...xs)-r<w.x+w.w-3&&Math.max(...xs)+r>w.x+3&&Math.min(...ys)-r<w.y+w.h*.7&&Math.max(...ys)+r>w.y+w.h*.3)});
 changed(n===sel.page.s.length?'لا يوجد تأشير هنا':'أزيل التأشير')};
$('copy').onclick=()=>{if(!sel)return;const text=byLine().map(l=>l.map(w=>w.t).join(' ')).join('\n');
 const manual=()=>{const o=$('out');o.hidden=false;o.value=text;o.focus();o.select();$('hint').textContent='انسخ من المربع'};
 if(!navigator.clipboard)return manual();navigator.clipboard.writeText(text).then(()=>$('hint').textContent='تم النسخ',manual)};
