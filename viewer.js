// only pages near the screen keep a canvas, so long files stay light on memory
const papers={};
function paperUrl(p){if(!papers[p.bg]){const g=document.createElement('canvas');g.width=W;g.height=H;const q=g.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,W,H);ruled(q,p.bg);papers[p.bg]=g.toDataURL()}return papers[p.bg]}
async function load(el){if(live.has(el))return;live.add(el);const p=b.pages[sheets().indexOf(el)],pic=document.createElement('img'),cv=document.createElement('canvas');pic.alt='';pic.decoding='async';cv.width=W;cv.height=H;bind(cv,el);el.append(pic,cv);paint(el);if(sel)boxes(el);
 try{pic.src=p.img?await image(p.img):paperUrl(p)}catch(_){}}
// selection works on single words, in reading order, on one page at a time
let sel=null,before='hand';const cache={},ruler=document.createElement('canvas').getContext('2d');ruler.font='100px sans-serif';
function toWords(list){const out=[];let n0=0;columns(list).forEach(g=>{n0=lineWords(g,n0,out)});return out}
function lineWords(list,n0,out){const lines=[];[...list].sort((a,z)=>a[2]-z[2]).forEach(t=>{const l=lines.find(l=>Math.abs(l.y-t[2])<t[4]*.5);l?l.items.push(t):lines.push({y:t[2],items:[t]})});
 lines.forEach((l,n)=>{const rtl=l.items.filter(t=>t[5]).length*2>l.items.length;l.items.sort((a,z)=>rtl?z[1]-a[1]:a[1]-z[1]);let last=null,edge=null,open=false;
  l.items.forEach(([t,x,y,w,h,r])=>{const full=ruler.measureText(t).width||1,gap=edge===null?1e9:rtl?edge-(x+w):x-edge;
   for(const m of t.matchAll(/\S+/g)){const a=ruler.measureText(t.slice(0,m.index)).width/full*w,k=ruler.measureText(m[0]).width/full*w,wx=r?x+w-a-k:x+a;
    // pieces that touch belong to the same word
    if(last&&open&&m.index===0&&gap<h*.12){const end=Math.max(last.x+last.w,wx+k);last.x=Math.min(last.x,wx);last.w=end-last.x;last.t+=m[0]}else out.push(last={t:m[0],x:wx,y,w:k,h,line:n0+n,rtl})}
   open=!/\s$/.test(t);edge=rtl?x:x+w})});return n0+lines.length}
// ---- ترتيب القراءة: يكشف العمودين (نص أكاديمي بعمودين) فلا يقفز التحديد بين العمودين ----
function columns(list){
 const n=list.length;if(n<14)return[list];
 const hs=list.map(t=>t[4]).sort((a,z)=>a-z),mh=hs[n>>1]||10;let x0=1e9,x1=-1e9;list.forEach(t=>{x0=Math.min(x0,t[1]);x1=Math.max(x1,t[1]+t[3])});
 const span=x1-x0;if(span<mh*12)return[list];
 const B=Math.ceil(span/2)+2,cov=new Uint16Array(B);
 list.forEach(t=>{const a=Math.max(0,Math.floor((t[1]-x0)/2)),z=Math.min(B-1,Math.ceil((t[1]+t[3]-x0)/2));for(let k=a;k<=z;k++)cov[k]++});
 // الفاصل بين العمودين: شريط فارغ طويل حول منتصف الصفحة لا يعبره إلا القليل من الأسطر (عناوين)
 const lo=Math.floor(B*.3),hi=Math.ceil(B*.7),tol=Math.max(1,Math.round(n*.06)),need=Math.ceil(mh*1.3/2);let best=null,s=-1;
 for(let k=lo;k<=hi+1;k++){const ok=k<=hi&&cov[k]<=tol;if(ok&&s<0)s=k;else if(!ok&&s>=0){if(k-s>=need&&(!best||k-s>best[1]-best[0]))best=[s,k-1];s=-1}}
 if(!best)return[list];
 const gs=x0+best[0]*2,ge=x0+(best[1]+1)*2,cut=(gs+ge)/2,wide=[],A=[],Z=[];
 list.forEach(t=>{if(t[1]<gs-2&&t[1]+t[3]>ge+2)wide.push(t);else((t[1]+t[3]/2)<cut?A:Z).push(t)});
 if(A.length<n*.2||Z.length<n*.2)return[list];
 const rtl=list.filter(t=>t[5]).length*2>n,bands=[];
 wide.sort((a,z)=>a[2]-z[2]).forEach(t=>{const b=bands[bands.length-1];if(b&&Math.abs(b.y-t[2])<t[4]*.6)b.items.push(t);else bands.push({y:t[2],items:[t]})});
 const zone=t=>{let k=0;while(k<bands.length&&bands[k].y<t[2])k++;return k},out=[];
 for(let z=0;z<=bands.length;z++){const l=A.filter(t=>zone(t)===z),r=Z.filter(t=>zone(t)===z);(rtl?[r,l]:[l,r]).forEach(c=>{if(c.length)out.push(c)});if(z<bands.length)out.push(bands[z].items)}
 return out}
// ---- دقة حدود الكلمات: تقدير الخط يقيس بخط عام فيخطئ بحرف أو حرفين، فنصحّحه من حبر صورة الصفحة ----
function fixLine(L,lum){
 const vis=[...L].sort((a,z)=>a.x-z.x),h=Math.max(...L.map(w=>w.h)),
  y0=Math.max(0,Math.round(Math.min(...L.map(w=>w.y)))),y1=Math.min(H-1,Math.round(Math.max(...L.map(w=>w.y+w.h)))),
  xa=Math.max(0,Math.floor(vis[0].x-h*1.2)),xb=Math.min(W-1,Math.ceil(Math.max(...vis.map(w=>w.x+w.w))+h*1.2));
 if(y1-y0<3||xb-xa<3)return;
 const hist=new Array(32).fill(0);for(let y=y0;y<=y1;y+=2)for(let x=xa;x<=xb;x+=3)hist[lum(x,y)>>3]++;
 let bi=0;hist.forEach((v,i)=>{if(v>hist[bi])bi=i});const bg=bi*8+4,ink=(x,y)=>Math.abs(lum(x,y)-bg)>64;
 const col=new Uint16Array(xb-xa+1);for(let x=xa;x<=xb;x++){let n=0;for(let y=y0;y<=y1;y++)if(ink(x,y))n++;col[x-xa]=n}
 const gmin=Math.max(2,Math.round(h*.14)),gaps=[];let s=-1;
 for(let x=0;x<=col.length;x++){const blank=x<col.length&&col[x]===0;if(blank&&s<0)s=x;else if(!blank&&s>=0){if(x-s>=gmin)gaps.push([s+xa,x-1+xa]);s=-1}}
 const inner=gaps.filter(g=>g[0]>xa&&g[1]<xb),tol=Math.max(3,h*.9);
 // أقرب فراغ حقيقي بين كلمتين (الأعرض يفوز على فراغات ما بين الحروف)
 const near=at=>{let best=null,bs=-1e9;for(const g of inner){const gw=g[1]-g[0]+1,d=Math.abs((g[0]+g[1])/2-at);if(d>tol+gw/2)continue;const sc=gw-d*.6;if(sc>bs){bs=sc;best=g}}return best};
 const L0=vis.map(w=>w.x),R0=vis.map(w=>w.x+w.w),Lx=L0.slice(),Rx=R0.slice();
 for(let i=0;i<vis.length-1;i++){const g=near((R0[i]+L0[i+1])/2);if(g){Rx[i]=g[0];Lx[i+1]=g[1]+1}}
 // طرفا السطر: أول حبر حقيقي
 const first=gaps.find(g=>g[0]===xa),last=gaps.find(g=>g[1]===xb);
 if(first&&Math.abs(first[1]+1-L0[0])<=tol*1.5)Lx[0]=first[1]+1;
 if(last&&Math.abs(last[0]-R0[vis.length-1])<=tol*1.5)Rx[vis.length-1]=last[0];
 vis.forEach((w,i)=>{const a=Lx[i],z=Rx[i];if(z-a<Math.max(2,w.w*.4)||z-a>w.w*1.6+h)return;w.x=a;w.w=z-a;
  // حدود الحبر العمودية لهذه الكلمة (تشمل الصاعد والنازل)
  const ya=Math.max(0,Math.round(w.y-h*.12)),yb=Math.min(H-1,Math.round(w.y+w.h+h*.3)),need=Math.max(1,Math.round((z-a)*.015));let t=-1,u=-1;
  for(let y=ya;y<=yb;y++){let n=0;for(let x=Math.max(0,Math.round(a));x<=Math.min(W-1,Math.round(z));x++)if(ink(x,y))n++;if(n>=need){if(t<0)t=y;u=y}}
  if(t>=0&&u-t+1>=h*.4){w.bt=t;w.bb=u+1}})}
async function refine(p,words){
 try{const m=new Image();m.src=await image(p.img);await m.decode();const c=document.createElement('canvas');c.width=W;c.height=H;
  const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(m,0,0,W,H);const px=q.getImageData(0,0,W,H).data;c.width=c.height=0;
  const lum=(x,y)=>{const i=(y*W+x)*4;return(px[i]*77+px[i+1]*151+px[i+2]*28)>>8},lines=new Map();
  words.forEach(w=>lines.has(w.line)?lines.get(w.line).push(w):lines.set(w.line,[w]));lines.forEach(L=>{try{fixLine(L,lum)}catch(_){}})}catch(_){}
 return words}
// حدود شريط التأشير لسطر: من حبر الكلمات الفعلي مع هامش صغير (لا يتجاوز 140٪ من ارتفاع الخط فلا يلمس السطر المجاور)
const bandOf=l=>{const h=Math.max(...l.map(w=>w.h));let a=Math.min(...l.map(w=>w.bt??w.y)),z=Math.max(...l.map(w=>w.bb??w.y+w.h));const p=Math.max(1,(z-a)*.06);a-=p;z+=p;if(z-a>h*1.4){const m=(a+z)/2;a=m-h*.7;z=m+h*.7}return[a,z-a]};
async function wordsOf(p){if(!cache[p.img]){const l=await image('txt:'+p.img).catch(()=>null);if(!l)return null;cache[p.img]=await refine(p,toWords(l))}return cache[p.img]}
function nearest(words,x,y,limit){let best=-1,d=limit;words.forEach((w,n)=>{const q=Math.max(w.y-y,0,y-w.y-w.h)*4+Math.max(w.x-x,0,x-w.x-w.w);if(q<d){d=q;best=n}});return best}
const spot=(el,cx,cy)=>{const r=el.getBoundingClientRect();return[(cx-r.left)*W/r.width,(cy-r.top)*H/r.height]};
const picked=()=>sel.words.slice(sel.a,sel.z+1);
function byLine(){const m=new Map();picked().forEach(w=>m.has(w.line)?m.get(w.line).push(w):m.set(w.line,[w]));return[...m.values()]}
// عدسة مكبّرة فوق الإصبع أثناء سحب الدائرتين: الإصبع يغطي الكلام فلا يُرى أين ينتهي التحديد
const loupe=(()=>{let d=null;
 return{show(el,w,side,cx,cy){const img=el.querySelector('img');if(!img||!img.src)return;if(!d){d=document.createElement('div');d.id='loupe';document.body.append(d)}
  const r=el.getBoundingClientRect(),k=r.width/W,mag=Math.max(2,Math.min(5,30/(w.h*k))),ex=w.x+(!!side!==w.rtl?w.w:0),ey=w.y+w.h/2,S=112;
  d.style.backgroundImage='url("'+img.src+'")';d.style.backgroundSize=W*k*mag+'px '+H*k*mag+'px';d.style.backgroundPosition=(S/2-ex*k*mag)+'px '+(S/2-ey*k*mag)+'px';
  const top=cy-S-70;d.style.left=Math.max(6,Math.min(innerWidth-S-6,cx-S/2))+'px';d.style.top=(top<6?cy+60:top)+'px';d.hidden=false},
  hide(){if(d)d.hidden=true}}})();
const grips=[0,1].map(side=>{const g=document.createElement('div');g.className='grip';g.setAttribute('aria-label',side?'نهاية التحديد':'بداية التحديد');
 let id=null,which=side,off=[0,0],cur=-1;
 // ثبات الإصبع: نحفظ المسافة بين الإصبع ومركز الكلمة عند اللمس فلا يقفز التحديد
 g.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(!sel)return;id=e.pointerId;which=side;g.setPointerCapture(id);g.classList.add('drag');
  const el=sheets()[b.pages.indexOf(sel.page)],r=el.getBoundingClientRect(),w=sel.words[side?sel.z:sel.a],k=r.width/W;
  off=[e.clientX-(r.left+(w.x+(!!side!==w.rtl?w.w:0))*k),e.clientY-(r.top+(w.y+w.h/2)*k)];cur=w.line;loupe.show(el,w,which,e.clientX,e.clientY)};
 let at=null,raf=0;
 // يختار السطر أولاً (مع ثبات حتى يبتعد الإصبع بوضوح) ثم الكلمة داخل السطر
 const pick=(x,y)=>{const ws=sel.words;let L=cur,best=1e9;
  const mid=l=>{let a=1e9,z=-1e9;ws.forEach(w=>{if(w.line===l){a=Math.min(a,w.y);z=Math.max(z,w.y+w.h)}});return[a,z]};
  if(L>=0){const[a,z]=mid(L),h=z-a;if(y>=a-h*.35&&y<=z+h*.35)best=-1}
  if(best!==-1){L=-1;ws.forEach(w=>{const d=Math.abs(w.y+w.h/2-y);if(d<best){best=d;L=w.line}})}
  cur=L;let n=-1,bd=1e9;ws.forEach((w,k)=>{if(w.line!==L)return;const d=x<w.x?w.x-x:x>w.x+w.w?x-w.x-w.w:0;if(d<bd){bd=d;n=k}});return n};
 const step=()=>{raf=0;if(id===null||!sel||!at)return;const v=$('view'),r=v.getBoundingClientRect(),edge=at[1]>r.bottom-60?10:at[1]<r.top+110?-10:0;if(edge)v.scrollBy(0,edge);
  const el=sheets()[b.pages.indexOf(sel.page)],[x,y]=spot(el,at[0]-off[0],at[1]-off[1]),n=pick(x,y),was=sel.a+':'+sel.z;if(n<0)return;
  if(which){if(n>=sel.a)sel.z=n;else{sel.z=sel.a;sel.a=n;which=0}}else{if(n<=sel.z)sel.a=n;else{sel.a=sel.z;sel.z=n;which=1}}if(was!==sel.a+':'+sel.z)boxes(el);{const w=sel.words[which?sel.z:sel.a];loupe.show(el,w,which,at[0],at[1])}if(edge)raf=requestAnimationFrame(step)};
 g.onpointermove=e=>{if(e.pointerId!==id)return;const c=e.getCoalescedEvents?e.getCoalescedEvents():[],l=c.length?c[c.length-1]:e;at=[l.clientX,l.clientY];if(!raf)raf=requestAnimationFrame(step)};
 g.onpointerup=g.onpointercancel=()=>{id=null;g.classList.remove('drag');loupe.hide()};g.onclick=e=>e.stopPropagation();return g});
function boxes(el){const have=[...el.querySelectorAll('.pickbox')];if(!sel||b.pages[sheets().indexOf(el)]!==sel.page){have.forEach(e=>e.remove());return}
 const L=byLine();L.forEach((l,n)=>{const x=Math.min(...l.map(w=>w.x));let e=have[n];if(!e){e=document.createElement('div');e.className='pickbox';el.append(e)}
  Object.assign(e.style,{left:x/12+'%',top:bandOf(l)[0]/16+'%',width:(Math.max(...l.map(w=>w.x+w.w))-x)/12+'%',height:bandOf(l)[1]/16+'%'})});
 have.slice(L.length).forEach(e=>e.remove());
 [sel.words[sel.a],sel.words[sel.z]].forEach((w,side)=>{const g=grips[side];g.style.left=(w.x+(!!side!==w.rtl?w.w:0))/12+'%';const bd=bandOf([w]);g.style.top=(bd[0]+bd[1])/16+'%';if(g.parentNode!==el)el.append(g)})}
function refresh(){grips.forEach(g=>{if(!sel)g.remove()});live.forEach(boxes);$('selbar').hidden=!sel;if(!sel){$('tr').hidden=true;stopSpeak()}if(b)requestAnimationFrame(near)}
function clearPick(){sel=null;$('out').hidden=true;refresh()}
async function selectAt(el,cx,cy){const p=b.pages[sheets().indexOf(el)],tell=m=>$('hint').textContent=m;
 if(!p.img)return tell('التحديد يعمل في صفحات PDF');const words=await wordsOf(p);
 if(!words)return tell('احذف الدفتر واستورد PDF من جديد');if(!words.length)return tell('هذه الصفحة صورة ولا تحتوي نصاً');
 const[x,y]=spot(el,cx,cy),n=nearest(words,x,y,80);if(n<0){clearPick();return tell('اضغط على الكلام نفسه')}
 sel={page:p,words,a:n,z:n};$('out').hidden=true;refresh();tell('اسحب الدائرتين')}
function textItems(content,v,ox,oy){return content.items.filter(t=>t.str&&t.str.trim()).map(t=>{const m=pdfjsLib.Util.transform(v.transform,t.transform),h=Math.hypot(m[2],m[3]);return[t.str,Math.round(m[4]+ox),Math.round(m[5]-h*.85+oy),Math.round(t.width*v.scale),Math.round(h),t.dir==='rtl'?1:0]})}
function unload(el){if((te&&te.el===el)||(ske&&ske.el===el)||(s&&s.el===el)||el.contains(grips[0])||el.contains(grips[1]))return;live.delete(el);el.textContent=''}
function width(){const v=$('view');return Math.max(200,Math.min(v.clientWidth-24,900))*zoom}
function fit(){const w=width();sheets().forEach(e=>e.style.width=w+'px');$('zoom').textContent=Math.round(zoom*100)+'%';if(te)layoutText();if(ske)layoutStk()}
// التكبير حول نقطة: نحفظ الصفحة التي تحت الإصبع ثم نعيد تثبيت نفس النقطة بعد تغيير المقاس
const ZMIN=.5,ZMAX=4;
function anchorAt(cx,cy){const L=sheets();let best=0,bd=1e9;L.forEach((e,n)=>{const r=e.getBoundingClientRect(),d=cy<r.top?r.top-cy:cy>r.bottom?cy-r.bottom:0;if(d<bd){bd=d;best=n}});
 const r=L[best].getBoundingClientRect();return{n:best,fx:(cx-r.left)/r.width,fy:(cy-r.top)/r.height}}
function setZoom(z,a,cx,cy){if(!b)return;z=Math.max(ZMIN,Math.min(ZMAX,z));if(Math.abs(z-zoom)<.001)return;zoom=z;fit();
 const e=sheets()[a.n],v=$('view');if(e){const r=e.getBoundingClientRect();v.scrollLeft+=r.left+a.fx*r.width-cx;v.scrollTop+=r.top+a.fy*r.height-cy}near()}
function current(){const v=$('view').getBoundingClientRect(),m=v.top+v.height/2;let best=0,d=1e9;sheets().forEach((e,n)=>{const r=e.getBoundingClientRect(),k=m<r.top?r.top-m:m>r.bottom?m-r.bottom:0;if(k<d){d=k;best=n}});return best}
let later=0;function near(){if(!b)return;const v=$('view').getBoundingClientRect(),extra=[];sheets().forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom>v.top&&r.top<v.bottom)load(e);else if(r.bottom>v.top-v.height*1.5&&r.top<v.bottom+v.height*1.5){if(!live.has(e))extra.push(e)}else if(live.has(e))unload(e)});
 cancelAnimationFrame(later);if(extra.length)later=requestAnimationFrame(()=>{if(extra[0].isConnected)load(extra[0]);if(extra.length>1)near()})}
let wait=0;$('view').addEventListener('scroll',()=>{if(wait)return;wait=requestAnimationFrame(()=>{wait=0;if(!b)return;const was=i;if(!s)i=current();near();if(i!==was)buttons()})});
function buttons(){const p=page();$('undo').disabled=!p.s.length;$('redo').disabled=!redoOf(p).length;$('prev').disabled=!i;$('next').disabled=i===b.pages.length-1;if(document.activeElement!==$('num'))$('num').value=i+1;$('num').max=b.pages.length;$('total').textContent=b.pages.length;$('bg').value=p.bg;$('bg').disabled=!!p.img}
function show(smooth){const e=sheets()[i],v=$('view'),d=e.getBoundingClientRect().top-v.getBoundingClientRect().top-(parseFloat(getComputedStyle(v).paddingTop)||12),from=v.scrollTop;cancelAnimationFrame(glide);buttons();
 if(!smooth||Math.abs(d)>v.clientHeight*3||matchMedia('(prefers-reduced-motion:reduce)').matches){v.scrollTop=from+d;near();return}
 let t0;const step=t=>{t0??=t;const k=Math.min(1,(t-t0)/300);v.scrollTop=from+d*(1-Math.pow(1-k,3));if(k<1)glide=requestAnimationFrame(step)};glide=requestAnimationFrame(step)}
function render(){commitText();endStk();s=null;cancelAnimationFrame(glide);live.clear();$('pages').textContent='';b.pages.forEach(()=>{const e=document.createElement('div');e.className='sheet';$('pages').append(e)});fit();show()}
function go(n){if(s||!b)return;cancelAnimationFrame(glide);i=Math.max(0,Math.min(b.pages.length-1,n));show(true)}
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';let pdfReady=null;

