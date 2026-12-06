// ===== التحقق من التحديث: دوامة الكريستال السكري =====
(()=>{
const box=$('upd'),vs=box.querySelector('.vs'),ob=box.querySelector('.ob'),of=box.querySelector('.of'),lab=$('updl'),labT=lab.querySelector('span'),dot=lab.querySelector('i');
let busy=false,raf=0,t0=0,snap=false,snapP=0,lt=0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const stage=n=>{vs.classList.remove('state-idle','state-charge','state-vortex','state-pop','state-err');void vs.offsetWidth;vs.classList.add(n)};
const label=(t,c,ms)=>{clearTimeout(lt);labT.textContent=t;dot.style.background=dot.style.color=c||'#f472b6';lab.classList.add('show');if(ms)lt=setTimeout(()=>lab.classList.remove('show'),ms)};
// ---- البلورات المدارية (تدور أمام المصاصة وخلفها) ----
const CR=[[0,66,22,-22,10,'#38BDF8','d'],[.4,70,24,-22,8,'#F472B6','c'],[.8,64,20,-22,11,'#FEF08A','s'],[1.2,68,23,-22,9,'#C084FC','d'],[1.6,65,21,-22,8,'#FFFFFF','s'],[.2,58,19,24,8,'#F472B6','d'],[1.1,60,20,24,9,'#38BDF8','s']];
const STAR='polygon(50% 0%,64% 36%,100% 50%,64% 64%,50% 100%,36% 64%,0% 50%,36% 36%)',DIA='polygon(50% 0%,100% 50%,50% 100%,0% 50%)';
const orb=CR.map(([o,rx,ry,tl,sz,c,sh])=>{const e=document.createElement('span');e.className='cr';e.style.setProperty('--sz',sz+'px');e.style.setProperty('--clr',c);
 if(sh==='d')e.style.clipPath=DIA;else if(sh==='s')e.style.clipPath=STAR;else e.style.borderRadius='9999px';of.append(e);return{e,o:o*Math.PI,rx,ry,tl:tl*Math.PI/180}});
function startOrbit(){t0=performance.now();snap=false;snapP=0;cancelAnimationFrame(raf);
 const tick=now=>{const el=(now-t0)/1000,k=snap?Math.max(0,1-snapP*1.4):Math.min(1,el*3.5);
  orb.forEach(({e,o,rx,ry,tl})=>{const th=o+el*4.6,rX=Math.cos(th)*rx*k,rY=Math.sin(th)*ry*k,x=rX*Math.cos(tl)-rY*Math.sin(tl),y=rX*Math.sin(tl)+rY*Math.cos(tl),d=Math.sin(th);
   const par=d>=0?of:ob;if(e.parentNode!==par)par.append(e);
   e.style.opacity=snap?Math.max(0,1-snapP):Math.min(1,el*4);e.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) scale('+(.72+(d+1)*.28).toFixed(2)+') rotate('+(th*57.3).toFixed(0)+'deg)'});
  if(snap){snapP+=.085;if(snapP>=1){orb.forEach(({e})=>e.style.opacity='0');return}}
  raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
function confetti(){const pal=['#F472B6','#38BDF8','#FEF08A','#C084FC','#FFFFFF'];
 for(let i=0;i<20;i++){const p=document.createElement('span'),a=Math.PI*2*i/20+Math.random()*.3,d=48+Math.random()*48,z=5+Math.random()*6,c=pal[i%5];p.className='sp';
  p.style.cssText='width:'+z+'px;height:'+z+'px;background:'+c+';box-shadow:0 0 8px '+c+';--dx:'+Math.cos(a)*d+'px;--dy:'+(Math.sin(a)*d-10)+'px;--dur:'+(.55+Math.random()*.35)+'s;clip-path:'+(i%2?DIA:STAR);
  vs.append(p);setTimeout(()=>p.remove(),950)}}
// ---- مصدر الإصدار الأحدث ----
// الأندرويد: آخر Release على GitHub (رقمه في الوسم v42 وفيه ملف الـ APK). الموقع المثبّت: version.json من نفس الموقع
async function remote(repo){
 if(repo){
  let j;try{j=await getJson('https://api.github.com/repos/'+repo+'/releases/latest?t='+Date.now())}
  catch(e){const x=new Error('norelease');x.userMsg=/404/.test(String(e&&e.message))?'لا يوجد إصدار منشور بعد في المستودع.':null;throw x}
  const v=parseInt(String(j.tag_name||'').replace(/\D/g,''),10)||0,a=(j.assets||[]).find(x=>/\.apk$/i.test(x.name||''));
  if(!a){const x=new Error('noapk');x.userMsg='الإصدار المنشور لا يحتوي ملف APK.';throw x}
  return{v,apk:a.browser_download_url,repo}}
 const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('fetch');return r.json()}
// تطبيق مثبّت كموقع: يحمّل الملفات الجديدة إلى الذاكرة ثم يُعاد الفتح عليها
async function webDownload(){const clear=async()=>{if(window.caches){const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}};
 const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
 if(reg){await reg.update();const w=reg.installing||reg.waiting;
  if(w&&w.state!=='activated')await new Promise(ok=>{const t=setTimeout(ok,90000);w.addEventListener('statechange',()=>{if(w.state==='activated'||w.state==='redundant'){clearTimeout(t);ok()}})});
  else if(!w)await clear()}else await clear()}
// تطبيق الأندرويد: إصدار جديد = APK جديد، يُفتح رابط تحميله ويُثبَّت فوق القديم مع بقاء الدفاتر
function openLink(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.hidden=true;document.body.append(a);a.click();a.remove()} // ليس window.open: التطبيق يعرّف دالة open خاصة به
// الأندرويد: يحمّل الـ APK داخل التطبيق ثم يفتح نافذة التثبيت (أندرويد يطلب منك الضغط على «تثبيت» أخيراً)
async function androidUpdate(j,v,o){
 const U=NP().AppUpdate;
 if(!U){o.after=()=>openLink(j.apk);o.msg='سيُفتح تحميل الإصدار '+v+'. افتح الملف المحمّل واختر «تثبيت».';return}
 const c=await U.canInstall();
 if(!c.allowed){await U.openSettings();o.msg='فعّل خيار «السماح من هذا المصدر» لتطبيق TM ثم ارجع واضغط المصاصة مرة أخرى (مرة واحدة فقط).';o.ms=10000;return}
 let h=null;try{h=await U.addListener('progress',e=>label('جارٍ تحميل الإصدار '+v+'… '+e.percent+'%','#c084fc'))}catch(_){}
 try{await U.download({url:j.apk})}
 catch(e){const x=new Error('dl');x.userMsg='تعذّر تحميل التحديث. تأكد من الإنترنت وحاول مرة أخرى.';throw x}
 finally{try{h&&h.remove&&await h.remove()}catch(_){}}
 o.after=()=>U.install().catch(()=>label('تعذّر فتح التثبيت. حاول مرة أخرى.','#fb7185',6000));
 o.msg='اكتمل تحميل الإصدار '+v+'. اضغط «تثبيت» في النافذة التالية. دفاترك تبقى كما هي.';o.ms=10000}
async function run(){if(busy)return;busy=true;let repo=null;
 if(NP()){repo=UPDATE_REPO;if(!repo){label('هذه النسخة لا تعرف مستودع التحديث. ثبّت أحدث APK مبنياً من GitHub مرة واحدة.','#fb7185',7000);busy=false;return}}
 stage('state-charge');label('تجميع الطاقة الكريستالية…','#fcd34d');await sleep(240);
 stage('state-vortex');startOrbit();label('جارٍ البحث عن تحديث…','#38bdf8');
 const t1=Date.now();let ok=true,msg='',after=null,ms=4200;
 try{const j=await remote(repo),v=+j.v||0;
  if(v<=APP_VER)msg='أنت على آخر إصدار (الإصدار '+APP_VER+') ✨';
  else{label('يوجد إصدار جديد '+v+'. جارٍ التحميل…','#c084fc');
   if(repo){const o={after:null,msg:'',ms:12000};await androidUpdate(j,v,o);after=o.after;msg=o.msg;ms=o.ms}
   else{await webDownload();after=()=>{try{saving&&flush()}catch(_){}location.reload()};msg='تم تحميل التحديث. جارٍ إعادة الفتح…'}}}
 catch(e){console.warn('update check failed',e);ok=false;msg=(e&&e.userMsg)||'تعذّر التحقق من التحديث. تأكد من اتصال الإنترنت وحاول مرة أخرى.';ms=6000}
 await sleep(Math.max(0,1700-(Date.now()-t1)));
 snap=true;snapP=0;await sleep(300);
 if(ok){stage('state-pop');confetti();label(msg,'#34d399',ms)}else{stage('state-err');label(msg,'#fb7185',ms)}
 await sleep(ok?1000:600);
 if(after)after();
 if(ok&&after&&!repo)return; // الصفحة تُعاد
 stage('state-idle');busy=false}

// ---- تحريك المصاصة في أي مكان وارتدادها عند الرمي ----
let dragT=0;
(()=>{const SZ=94,KEY='tm-upd-pos';let x=0,y=0,vx=0,vy=0,pid=null,sx=0,sy=0,ox=0,oy=0,moved=false,fly=0,pts=[],custom=false;
 const maxX=()=>Math.max(0,innerWidth-SZ),maxY=()=>Math.max(0,innerHeight-SZ),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const place=()=>{box.style.left=x.toFixed(1)+'px';box.style.top=y.toFixed(1)+'px';box.style.insetInlineEnd='auto';box.style.bottom='auto';custom=true;tag()};
 const tilt=d=>{box.style.transform=d?'rotate('+clamp(d,-16,16).toFixed(1)+'deg)':''};
 // مكان الرسالة بجوار المصاصة
 function tag(){if(!custom||!lab.classList.contains('show'))return;const w=lab.offsetWidth,h=lab.offsetHeight;let ly=y-h-8;if(ly<8)ly=y+SZ+4;
  lab.style.insetInlineEnd='auto';lab.style.bottom='auto';lab.style.left=clamp(x+SZ/2-w/2,8,innerWidth-w-8)+'px';lab.style.top=clamp(ly,8,innerHeight-h-8)+'px'}
 new MutationObserver(tag).observe(lab,{attributes:true,attributeFilter:['class']});
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({x:x/Math.max(1,maxX()),y:y/Math.max(1,maxY())}))}catch(_){}};
 try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&isFinite(s.x)&&isFinite(s.y)){x=clamp(s.x,0,1)*maxX();y=clamp(s.y,0,1)*maxY();place()}}catch(_){}
 addEventListener('resize',()=>{if(!custom)return;x=clamp(x,0,maxX());y=clamp(y,0,maxY());place()});
 function glide(){let last=performance.now();cancelAnimationFrame(fly);
  const step=now=>{const dt=Math.min(.033,(now-last)/1000);last=now;x+=vx*dt;y+=vy*dt;let hit=false;
   if(x<0){x=0;vx=Math.abs(vx)*.72;hit=true}else if(x>maxX()){x=maxX();vx=-Math.abs(vx)*.72;hit=true}
   if(y<0){y=0;vy=Math.abs(vy)*.72;hit=true}else if(y>maxY()){y=maxY();vy=-Math.abs(vy)*.72;hit=true}
   if(hit&&Math.hypot(vx,vy)>260&&navigator.vibrate)navigator.vibrate(8);
   const f=Math.pow(.992,dt*60);vx*=f;vy*=f;place();tilt(vx*.012);
   if(Math.hypot(vx,vy)<18){vx=vy=0;tilt(0);box.classList.remove('fly');save();return}
   fly=requestAnimationFrame(step)};fly=requestAnimationFrame(step)}
 box.addEventListener('pointerdown',e=>{if(e.button)return;cancelAnimationFrame(fly);const r=box.getBoundingClientRect();x=r.left;y=r.top;pid=e.pointerId;sx=e.clientX;sy=e.clientY;ox=sx-x;oy=sy-y;moved=false;vx=vy=0;pts=[[performance.now(),sx,sy]];try{box.setPointerCapture(pid)}catch(_){}});
 box.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;
  if(!moved){if(Math.hypot(e.clientX-sx,e.clientY-sy)<7)return;moved=true;box.classList.add('fly')}
  e.preventDefault();x=clamp(e.clientX-ox,0,maxX());y=clamp(e.clientY-oy,0,maxY());const n=performance.now();pts.push([n,e.clientX,e.clientY]);while(pts.length>2&&n-pts[0][0]>110)pts.shift();place();
  const p=pts[0],q=pts[pts.length-1],dt=Math.max(16,q[0]-p[0])/1000;tilt((q[1]-p[1])/dt*.012)});
 const up=e=>{if(e.pointerId!==pid)return;pid=null;try{box.releasePointerCapture(e.pointerId)}catch(_){}
  if(!moved)return;
  dragT=Date.now();const n=performance.now(),p=pts[0],q=pts[pts.length-1];
  if(e.type==='pointerup'&&n-q[0]<90&&pts.length>1){const dt=Math.max(16,q[0]-p[0])/1000;vx=clamp((q[1]-p[1])/dt,-3200,3200);vy=clamp((q[2]-p[2])/dt,-3200,3200)}else vx=vy=0;
  if(Math.hypot(vx,vy)>60)glide();else{tilt(0);box.classList.remove('fly');save()}};
 box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 box.addEventListener('contextmenu',e=>e.preventDefault());
})();
box.addEventListener('click',()=>{if(Date.now()-dragT<400)return;run()});
box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();run()}});
window.TMupd={run,ver:APP_VER};
})();

