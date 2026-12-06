/* ===== مركز الإشعارات v46: صندوق وارد + ربط بتطبيق خارجي عبر واجهة بسيطة (راجع NOTIFICATIONS.md) ===== */
(()=>{
const DEF_URL='https://tm-notify.iboplayer2001.workers.dev/notifications',MAXN=300,KEY='notif',TYPES={info:'#5b9bff',success:'#4ade80',warn:'#facc15',urgent:'#ff4d6d'};
let N={cfg:{url:'',unl:false,token:'',iv:300,on:true,sys:true,dev:'',cursor:'',shr:false,pa:0,docs:{},m49:0},items:[],st:null},ready=false,timer=0,busy=false,body=null,msg=null,tab='inbox',lastPull=0;
const E=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(t,f,c)=>{const b=E('button',c||'',t);b.onclick=f;return b};
const fmt=n=>(+n).toLocaleString('ar-EG');
const openUrl=u=>{if(!/^https:\/\//i.test(u))return;const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.hidden=true;document.body.append(a);a.click();a.remove()};
const clip=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,n);
const save=()=>io('readwrite',o=>o.put(N,KEY)).catch(()=>{});
// قاعدة البيانات تُفتح بشكل غير متزامن عند بدء التطبيق، فننتظر جاهزيتها قبل القراءة (وإلا نمسح ما حُفظ سابقاً)
const dbWait=()=>new Promise(ok=>{let n=0;const t=setInterval(()=>{if(db||++n>100){clearInterval(t);ok()}},40)});
let loading=null;
const load=()=>loading||(loading=(async()=>{await dbWait();let got=false;try{const v=await io('readonly',o=>o.get(KEY));got=true;if(v&&v.cfg){N.cfg={...N.cfg,...v.cfg};N.items=Array.isArray(v.items)?v.items:[];N.st=v.st||null}}catch(_){}
 if(!N.cfg.dev){N.cfg.dev='d-'+uid();if(got||!db)save()}
 if(!N.cfg.url&&!N.cfg.unl){N.cfg.url=DEF_URL;if(got||!db)save()} // الخادم الافتراضي مدمج؛ لا يُعاد وصله بعد «فصل الربط» (unl)
 if(!N.cfg.m49){if(+N.cfg.iv===60)N.cfg.iv=300;N.cfg.m49=1;if(got||!db)save()} // الفحص الافتراضي صار كل 5 دقائق
 ready=true})());
const unread=()=>N.items.filter(x=>!x.r).length;
// ---- تحويل أي عنصر قادم من الخادم إلى شكل موحَّد وآمن (النص فقط، بدون HTML) ----
function norm(x){if(!x||typeof x!=='object')return null;
 const title=clip(x.title??x.subject??'',160),text=clip(x.body??x.message??x.text??'',4000);if(!title&&!text)return null;
 let ts=x.time??x.ts??x.created_at??x.date??Date.now();if(typeof ts==='string'&&/^\d+$/.test(ts))ts=+ts;if(typeof ts==='number'&&ts<1e11)ts*=1000;ts=typeof ts==='number'?ts:Date.parse(ts);if(!isFinite(ts))ts=Date.now();
 let id=x.id??x.uuid;id=id==null||id===''?'h'+[...(title+'|'+text+'|'+ts)].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7):clip(id,80);
 const type=TYPES[x.type]?x.type:'info';let link=clip(x.link??x.url??'',600);if(!/^https:\/\//i.test(link))link='';
 return{id:String(id),title,body:text,ts,type,from:clip(x.from??x.sender??'',60),link,r:0}}
function merge(list,quiet){const have=new Set(N.items.map(x=>x.id)),fresh=[];
 (Array.isArray(list)?list:[list]).forEach(raw=>{const n=norm(raw);if(n&&!have.has(n.id)){have.add(n.id);fresh.push(n)}});
 if(!fresh.length)return[];fresh.sort((a,z)=>z.ts-a.ts);N.items=fresh.concat(N.items).sort((a,z)=>z.ts-a.ts).slice(0,MAXN);save();badge();
 if(!quiet){toast(fresh);sysNotify(fresh)}if(body&&body.isConnected&&tab==='inbox')drawInbox();return fresh}
// ---- الشارة على زر الجرس ----
function badge(){const b=document.getElementById('bellN');if(!b)return;const n=unread();b.hidden=!n;b.textContent=n>99?'99+':fmt(n)}
// ---- تنبيه صغير داخل التطبيق ----
let tt=0;function toast(list){const t=document.getElementById('ntoast');if(!t)return;clearTimeout(tt);t.textContent='';
 const h=E('b','',list.length>1?'🔔 '+fmt(list.length)+' إشعارات جديدة':'🔔 '+(list[0].title||'إشعار جديد'));t.append(h);if(list.length===1&&list[0].body)t.append(E('span','',list[0].body.slice(0,90)));
 t.hidden=false;t.className='in';tt=setTimeout(()=>{t.className='out';setTimeout(()=>{t.hidden=true},250)},5500)}
// ---- إشعارات النظام (أندرويد: Capacitor LocalNotifications، المتصفح: Notification عبر service worker) ----
let chan=false;
async function sysNotify(list){if(!N.cfg.sys||!list.length)return;const n=NP(),LN=n&&n.LocalNotifications;
 const items=list.length>3?[{title:'🔔 '+fmt(list.length)+' إشعارات جديدة',body:list.slice(0,3).map(x=>x.title||x.body).join(' • '),id:''}]:list;
 if(LN){try{const p=await LN.checkPermissions();if(p.display!=='granted')return;
   if(!chan){try{await LN.createChannel({id:'tm-messages',name:'رسائل وتبليغات',description:'الرسائل القادمة من التطبيق المرتبط',importance:4,visibility:1,vibration:true,lights:true});chan=true}catch(_){}}
   const base=Date.now()%2e9;await LN.schedule({notifications:items.map((x,k)=>({id:base+k,title:x.title||'TM',body:clip(x.body,300),channelId:'tm-messages',smallIcon:'ic_stat_tm',extra:{nid:x.id},schedule:{at:new Date(Date.now()+400)}}))})}catch(_){}return}
 if(!document.hidden||!('Notification' in window)||Notification.permission!=='granted')return;
 try{const reg=await navigator.serviceWorker.ready;items.forEach(x=>reg.showNotification(x.title||'TM',{body:clip(x.body,300),icon:'icon-192.png',badge:'icon-192.png',tag:'tm-'+(x.id||'many'),dir:'rtl',lang:'ar'}))}catch(_){}}
async function askPerm(){const n=NP(),LN=n&&n.LocalNotifications;
 if(LN){try{const p=await LN.requestPermissions();return p.display==='granted'}catch(_){return false}}
 if(!('Notification' in window))return false;if(Notification.permission==='granted')return true;try{return(await Notification.requestPermission())==='granted'}catch(_){return false}}
// ---- الطلب إلى خادم التطبيق الآخر ----
function okUrl(v){try{const u=new URL(v);return u.protocol==='https:'||(u.protocol==='http:'&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname))}catch(_){return false}}
async function http(u,headers){const n=NP();
 if(n&&n.CapacitorHttp){const r=await n.CapacitorHttp.get({url:u,headers,responseType:'json',connectTimeout:15000,readTimeout:20000});return{status:r.status,data:typeof r.data==='string'?JSON.parse(r.data):r.data}}
 const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
 try{const r=await fetch(u,{headers,cache:'no-store',signal:c.signal});let d=null;try{d=await r.json()}catch(_){}return{status:r.status,data:d}}finally{clearTimeout(t)}}
function setStatus(ok,text){N.st={ok,text,t:Date.now()};save();if(body&&body.isConnected&&tab==='link')drawLink()}
async function pull(manual){await load();const c=N.cfg;if(busy||!c.url)return false;if(!okUrl(c.url)){if(manual)setStatus(false,'العنوان يجب أن يبدأ بـ https://');return false}
 if(!navigator.onLine){if(manual)setStatus(false,'لا يوجد اتصال بالإنترنت');return false}
 busy=true;lastPull=Date.now();
 try{const u=new URL(c.url);u.searchParams.set('_tmn','1');u.searchParams.set('device',c.dev);if(c.cursor)u.searchParams.set('after',c.cursor);
  const h={Accept:'application/json'};if(c.token)h.Authorization='Bearer '+c.token;
  const r=await http(u.toString(),h);
  if(r.status===401||r.status===403){setStatus(false,'رُفض الدخول: تحقّق من مفتاح الوصول (Token)');return false}
  if(r.status<200||r.status>=300){setStatus(false,'الخادم أجاب برمز '+r.status);return false}
  const d=r.data,list=Array.isArray(d)?d:(d&&(d.items||d.notifications||d.messages||d.data))||[];
  if(!Array.isArray(list)){setStatus(false,'شكل الاستجابة غير مفهوم (راجع NOTIFICATIONS.md)');return false}
  const first=!N.cfg.cursor&&!N.items.length,fresh=merge(list,first);
  if(d&&!Array.isArray(d)&&(d.cursor!=null||d.next!=null||d.last!=null)){N.cfg.cursor=clip(d.cursor??d.next??d.last,200)}
  if(first&&fresh.length)toast([{title:'تم استلام '+fmt(fresh.length)+' إشعار',body:''}]);
  setStatus(true,fresh.length?'وصل '+fmt(fresh.length)+' إشعار جديد':'متصل — لا جديد');save();ping();return true}
 catch(e){setStatus(false,'تعذّر الاتصال بالخادم'+(e&&e.name==='AbortError'?' (انتهت المهلة)':'')+(location.protocol==='https:'&&!NP()?' — إن كان الخادم لا يسمح بـ CORS فلن يعمل من المتصفح':''));return false}
 finally{busy=false}}
// ---- إحصاءات مجهولة لخادم المالك فقط: نبضة يومية (معرّف عشوائي + الإصدار)، وأسماء الملازم المفتوحة فقط إن فعّل المستخدم الخيار ----
const sameHost=()=>{try{return new URL(N.cfg.url).origin===new URL(DEF_URL).origin}catch(_){return false}};
async function httpPost(u,body){const n=NP();
 if(n&&n.CapacitorHttp)return await n.CapacitorHttp.post({url:u,headers:{'Content-Type':'application/json'},data:JSON.parse(body),connectTimeout:15000,readTimeout:20000});
 const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
 try{const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:c.signal});return{status:r.status}}finally{clearTimeout(t)}}
let useSec=0;
const flushUse=()=>{try{if(useSec>0&&N.cfg.shr){N.cfg.use=Math.min(172800,(N.cfg.use||0)+useSec);save()}useSec=0}catch(_){}};
setInterval(()=>{if(!document.hidden&&N.cfg.shr)useSec+=30},30000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushUse()});
async function ping(){try{const c=N.cfg;if(!c.on||!c.url||!sameHost()||!navigator.onLine||Date.now()-(c.pa||0)<20*36e5)return;
 flushUse();
 const docs=c.shr?Object.entries(c.docs||{}).sort((a,z)=>z[1]-a[1]).slice(0,8).map(([n,k])=>({n,c:k})):[];
 const m=c.shr?Math.round((c.use||0)/60):0;
 const r=await httpPost(new URL(DEF_URL).origin+'/ping',JSON.stringify({device:c.dev,v:APP_VER,share:!!c.shr,docs,m}));
 if(r&&r.status>=200&&r.status<300){c.pa=Date.now();c.docs={};c.use=0;save()}}catch(_){}}
const seen=b=>{try{if(!N.cfg.shr||!b||b.folder)return;const n=clip(b.name,40).trim();if(!n)return;const d=N.cfg.docs=N.cfg.docs||{};if(!d[n]&&Object.keys(d).length>=20)return;d[n]=Math.min(999,(d[n]||0)+1);save()}catch(_){}};
function schedule(){clearInterval(timer);timer=0;const c=N.cfg;if(!c.on||!c.url||!c.iv)return;timer=setInterval(()=>{if(!document.hidden)pull()},Math.max(15,c.iv)*1000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ready&&N.cfg.on&&N.cfg.url&&Date.now()-lastPull>10000)pull()});
addEventListener('online',()=>{if(ready&&N.cfg.on&&N.cfg.url)pull()});
// ---- الواجهة ----
const rel=ts=>{const s=(Date.now()-ts)/1000;if(s<45)return'الآن';if(s<3600)return'قبل '+fmt(Math.round(s/60))+' د';if(s<86400)return'قبل '+fmt(Math.round(s/3600))+' س';return new Date(ts).toLocaleDateString('ar-EG',{day:'numeric',month:'short'})};
async function openCenter(t='inbox'){await load();tab=t;body=E('div','lbody nbody');msg=E('p','lmsg');const tabs=E('div','ltabs');
 [['inbox','📥 الوارد'+(unread()?' ('+fmt(unread())+')':'')],['link','🔗 الربط']].forEach(([k,n])=>{const x=E('button','',n);x.setAttribute('aria-pressed',k===t);x.onclick=()=>openCenter(k);tabs.append(x)});
 openSheet([head('الإشعارات'),tabs,msg,body]);t==='inbox'?drawInbox():drawLink()}
function drawInbox(){body.textContent='';const c=N.cfg;
 const bar=E('div','gbar');if(c.url)bar.append(btn(busy?'…':'🔄 تحديث',async()=>{msg.textContent='جارٍ التحديث…';await pull(true);msg.textContent=N.st?N.st.text:'';drawInbox()}));
 if(unread())bar.append(btn('✓ تعليم الكل كمقروء',()=>{N.items.forEach(x=>x.r=1);save();badge();drawInbox()}));
 if(N.items.length)bar.append(btn('🗑 مسح الكل',()=>{if(!confirm('حذف كل الإشعارات؟'))return;N.items=[];save();badge();drawInbox()}));
 if(bar.children.length)body.append(bar);
 if(!N.items.length){body.append(E('p','lnote',c.url?'لا توجد إشعارات بعد. عند وصول رسالة من التطبيق المرتبط ستظهر هنا.':'لا توجد إشعارات. اربط التطبيق بتطبيقكم من تبويب «الربط» لتصلك الرسائل والتبليغات هنا.'));if(!c.url)body.append(btn('🔗 ربط التطبيق',()=>openCenter('link'),'main'));return}
 N.items.forEach(x=>{const card=E('div','ncard'+(x.r?'':' new'));card.style.setProperty('--nc',TYPES[x.type]);
  const top=E('div','nt');top.append(E('b','',x.title||'(بدون عنوان)'),E('time','',rel(x.ts)));card.append(top);
  if(x.body)card.append(E('p','nb',x.body));
  const meta=E('div','nm');if(x.from)meta.append(E('span','',x.from));
  if(x.link)meta.append(btn('فتح الرابط ↗',e=>{e.stopPropagation();x.r=1;save();badge();openUrl(x.link)}));
  const del=btn('✕',e=>{e.stopPropagation();N.items=N.items.filter(y=>y!==x);save();badge();drawInbox()},'sx');del.setAttribute('aria-label','حذف الإشعار');meta.append(del);card.append(meta);
  card.onclick=()=>{x.r=x.r?0:1;save();badge();card.classList.toggle('new',!x.r)};body.append(card)})}
function drawLink(){body.textContent='';const c=N.cfg,F=(l,v,ph,type)=>{const w=E('label','nf'),s=E('span','',l),i=E('input','sin');i.type=type||'text';i.value=v||'';i.placeholder=ph||'';i.autocomplete='off';i.spellcheck=false;if(type!=='password')i.dir='ltr';w.append(s,i);return[w,i]};
 body.append(E('p','lnote','اكتب عنوان واجهة التطبيق الآخر. يفحص التطبيق العنوان بصمت ويُظهر ما يصل في «الوارد»، وينبّهك عبر إشعارات الجهاز عند وصول جديد. صيغة الاستجابة المطلوبة موضّحة في ملف NOTIFICATIONS.md.'));
 const[w1,url]=F('عنوان الخادم (https)',c.url,'https://example.com/api/notifications'),[w2,tok]=F('مفتاح الوصول (Token) — اختياري',c.token,'يُرسل كـ Authorization: Bearer','password');
 const iv=E('select','sin');[[0,'يدوياً فقط (زر تحديث)'],[30,'كل 30 ثانية'],[60,'كل دقيقة'],[300,'كل 5 دقائق'],[900,'كل 15 دقيقة']].forEach(([v,t])=>{const o=E('option','',t);o.value=v;if(+c.iv===v)o.selected=true;iv.append(o)});iv.setAttribute('aria-label','فترة الفحص');
 const sw1=E('label','nsw'),on=document.createElement('input');on.type='checkbox';on.checked=!!c.on;sw1.append(on,E('span','','تفعيل الربط'));
 const sw2=E('label','nsw'),sy=document.createElement('input');sy.type='checkbox';sy.checked=!!c.sys;sw2.append(sy,E('span','','إظهار الإشعارات في شريط الجهاز'));
 const sw3=E('label','nsw'),shc=document.createElement('input');shc.type='checkbox';shc.checked=!!c.shr;sw3.append(shc,E('span','','📊 مشاركة أسماء الملازم التي أفتحها ومدة استخدامي للتطبيق (دون اسمك) لتحسين المحتوى'));
 body.append(w1,w2,E('p','lnote','فترة الفحص (تعمل أثناء فتح التطبيق):'),iv,sw1,sw2,sw3,E('p','lnote','عند الربط بخادم المالك يرسل التطبيق مرة يومياً معرّفاً عشوائياً للجهاز ورقم الإصدار لمعرفة عدد المستخدمين فقط. أسماء الملازم لا تُرسل إلا إذا فعّلت الخيار أعلاه، ويمكنك إيقافه متى شئت.'));
 const st=E('p','nst'+(N.st?N.st.ok?' ok':' bad':''),N.st?N.st.text+' — '+rel(N.st.t):'لم يُجرَ أي فحص بعد');body.append(st);
 body.append(btn('💾 حفظ وفحص الاتصال',async()=>{const u=url.value.trim();if(u&&!okUrl(u)){st.className='nst bad';st.textContent='العنوان يجب أن يبدأ بـ https:// (أو http://localhost للتجربة)';return}
  if(u!==c.url)c.cursor='';Object.assign(c,{url:u,unl:!u,token:tok.value.trim(),iv:+iv.value,on:on.checked,sys:sy.checked,shr:shc.checked});if(!c.shr){c.docs={};c.use=0}
  if(c.sys&&!(await askPerm())){c.sys=false;sy.checked=false;msg.textContent='لم يُمنح إذن الإشعارات، فبقيت الإشعارات داخل التطبيق فقط'}
  await save();schedule();if(!c.url){setStatus(true,'تم الحفظ');return}st.className='nst';st.textContent='جارٍ الفحص…';const ok=await pull(true);if(ok)badge()},'main'),
  btn('🧪 إشعار تجريبي',async()=>{if(!(await askPerm())){msg.textContent='لم يُمنح إذن الإشعارات'}const n={id:'test-'+Date.now(),title:'إشعار تجريبي',body:'إذا ظهر لك هذا فالإشعارات تعمل ✅',type:'success',from:'TM'};merge([n]);msg.textContent='أُرسل إشعار تجريبي'}),
  btn('🗑 فصل الربط',async()=>{if(!confirm('فصل الربط ومسح الإعدادات؟ (تبقى الإشعارات المحفوظة)'))return;Object.assign(c,{url:'',unl:true,token:'',cursor:''});N.st=null;await save();schedule();drawLink()}));
 const dev=E('p','lnote');dev.append('معرّف هذا الجهاز (يُرسل للخادم كمعامل device لاستهدافه): ');const code=E('code','',c.dev);code.dir='ltr';dev.append(code);body.append(dev)}
// ---- واجهة برمجية للتطبيقات الأخرى داخل نفس الصفحة ----
window.TMStats={seen};window.TMNotify={push:async(x)=>{await load();return merge(x).length},open:()=>openCenter('inbox'),unread:()=>unread(),pull:()=>pull(true)};
// ---- ربط الواجهة ----
const bell=document.getElementById('bell');if(bell)bell.onclick=()=>openCenter('inbox');
const tz=document.getElementById('ntoast');if(tz)tz.onclick=()=>{tz.hidden=true;openCenter('inbox')};
(async()=>{await load();badge();schedule();if(N.cfg.on&&N.cfg.url)setTimeout(()=>pull(),1800);
 const n=NP();if(n&&n.LocalNotifications){try{n.LocalNotifications.addListener('localNotificationActionPerformed',()=>openCenter('inbox'))}catch(_){}}
 if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.tm==='open-notifs')openCenter('inbox')})})();
})();

