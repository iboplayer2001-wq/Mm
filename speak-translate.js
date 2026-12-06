// ===== قراءة النص المؤشَّر بصوت عالٍ وترجمته =====
const selText=()=>picked().map(w=>w.t).join(' ').replace(/\s+/g,' ').trim();
const isAr=t=>{const a=(t.match(/[؀-ۿ]/g)||[]).length;return a>t.replace(/\s/g,'').length*.3};
const tell2=m=>$('hint').textContent=m;
// يقسّم النص عند نهايات الجمل بحيث لا تزيد القطعة عن الحد (الأصوات والمترجمات تتعثر مع النصوص الطويلة)
function chunks(t,max){const out=[];let cur='';t.split(/(?<=[.!?؟۔…:;؛])\s+/).forEach(x=>{while(x.length>max){let k=x.lastIndexOf(' ',max);if(k<max*.4)k=max;if(cur){out.push(cur);cur=''}out.push(x.slice(0,k));x=x.slice(k).trim()}
  if(cur&&(cur+' '+x).length>max){out.push(cur);cur=x}else cur=cur?cur+' '+x:x});if(cur)out.push(cur);return out.filter(Boolean)}
let spkId=0;
const NP=()=>{const C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()?C.Plugins:null};
const readBtns=()=>[[$('read'),'🔊 قراءة'],[$('trread'),'🔊 قراءة الترجمة']];
function setReading(on,which){readBtns().forEach(([b,t])=>{b.textContent=on&&b===which?'⏹ إيقاف':t})}
function stopSpeak(){spkId++;try{const n=NP();if(n&&n.TextToSpeech)n.TextToSpeech.stop().catch(()=>{});window.speechSynthesis&&speechSynthesis.cancel()}catch(_){}setReading(false)}
async function speakNative(T,text,lang,btn){const id=++spkId,parts=chunks(text,300);setReading(true,btn);
 try{for(const q of parts){if(id!==spkId)return;await T.speak({text:q,lang,rate:.95,pitch:1,volume:1,category:'playback',queueStrategy:1})}}
 catch(e){if(id===spkId)tell2('تعذّرت القراءة. تأكد من تثبيت صوت هذه اللغة في إعدادات الجهاز (تحويل النص إلى كلام)')}
 if(id===spkId)setReading(false)}
function speak(text,lang,btn){const n=NP(),ss=window.speechSynthesis;
 if(btn.textContent.startsWith('⏹')){stopSpeak();return}
 if(n&&n.TextToSpeech){stopSpeak();if(text)speakNative(n.TextToSpeech,text,lang,btn);return}
 if(!ss||!window.SpeechSynthesisUtterance)return tell2('القراءة الصوتية غير مدعومة في هذا الجهاز');
 stopSpeak();if(!text)return;const id=++spkId,voices=ss.getVoices?ss.getVoices():[],short=lang.slice(0,2),
  v=voices.find(x=>x.lang.replace('_','-').toLowerCase()===lang.toLowerCase())||voices.find(x=>x.lang.toLowerCase().startsWith(short));
 if(voices.length&&!v)tell2('لا يوجد صوت لهذه اللغة. ثبّت صوتها من إعدادات الجهاز (تحويل النص إلى كلام)');
 const parts=chunks(text,220);setReading(true,btn);
 parts.forEach((q,n)=>{const u=new SpeechSynthesisUtterance(q);u.lang=v?v.lang:lang;if(v)u.voice=v;u.rate=.95;
  const fin=()=>{if(id===spkId&&n===parts.length-1)setReading(false)};u.onend=fin;u.onerror=e=>{if(id!==spkId)return;if(e.error!=='interrupted'&&e.error!=='canceled'){tell2('تعذّرت القراءة على هذا الجهاز');setReading(false)}};ss.speak(u)})}
const LANGTAG={ar:'ar-SA',en:'en-US',tr:'tr-TR',fa:'fa-IR',ku:'ckb-IQ',fr:'fr-FR',de:'de-DE',es:'es-ES',ru:'ru-RU'};
$('read').onclick=()=>{if(!sel)return;const t=selText();speak(t,isAr(t)?'ar-SA':'en-US',$('read'))};
// ---- الترجمة: Google أولاً ثم MyMemory احتياطياً ----
async function getJson(u){const n=NP();if(n&&n.CapacitorHttp){const r=await n.CapacitorHttp.get({url:u,responseType:'json'});if(r.status!==200)throw new Error('HTTP '+r.status);return typeof r.data==='string'?JSON.parse(r.data):r.data}
 const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function viaGoogle(q,tl){const j=await getJson('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+tl+'&dt=t&q='+encodeURIComponent(q));return j[0].map(x=>x[0]).join('')}
async function viaMyMemory(q,sl,tl){const j=await getJson('https://api.mymemory.translated.net/get?q='+encodeURIComponent(q)+'&langpair='+sl+'|'+tl);if(j.responseStatus&&+j.responseStatus!==200)throw new Error('MyMemory '+j.responseStatus);return j.responseData.translatedText}
async function translate(t,tl){const sl=isAr(t)?'ar':'en';
 try{return(await Promise.all(chunks(t,1200).map(q=>viaGoogle(q,tl)))).join(' ')}
 catch(e1){try{return(await Promise.all(chunks(t,450).map(q=>viaMyMemory(q,sl,tl)))).join(' ')}catch(e2){e2.first=e1;throw e2}}}
let trRun=0,trText='';
async function runTrans(){if(!sel)return;const t=selText();if(!t)return;const id=++trRun,tl=$('trl').value,o=$('trout');
 stopSpeak();$('tr').hidden=false;o.className='';o.textContent='جارٍ الترجمة…';trText='';
  if(!navigator.onLine){o.className='err';o.textContent='الترجمة تحتاج اتصالاً بالإنترنت';return}
 try{const r=await translate(t,tl);if(id!==trRun)return;trText=r;o.textContent=r}
 catch(e){if(id!==trRun)return;o.className='err';o.textContent='تعذّرت الترجمة داخل التطبيق ('+((e&&e.message)||'خطأ')+'). اضغط «📲 تطبيق ترجمة» لإرسال النص إلى تطبيق الترجمة في جهازك'}}
// داخل تطبيق الأندرويد: يُرسل النص إلى تطبيق الترجمة في الجهاز (نافذة منبثقة من Google Translate) كما يفعل Notewise
$('trans').onclick=async()=>{if(!sel)return;const t=selText(),n=NP();
 if(n&&n.TextActions){try{await n.TextActions.translate({text:t});return}catch(_){tell2('لم أجد تطبيق ترجمة في الجهاز، سأترجم داخل التطبيق')}}
 transInApp()};
$('srch').onclick=async()=>{if(!sel)return;const t=selText(),n=NP();
 if(n&&n.TextActions){try{await n.TextActions.search({text:t});return}catch(_){}}
 window.open('https://www.google.com/search?q='+encodeURIComponent(t.slice(0,300)),'_blank','noopener')};
function transInApp(){if(!sel)return;const t=selText();let pref='';try{pref=localStorage.getItem('trl')||''}catch(_){}
 $('trl').value=isAr(t)?(pref&&pref!=='ar'?pref:'en'):(pref||'ar');runTrans()};
$('trl').onchange=()=>{try{if($('trl').value!=='ar'||!isAr(selText()))localStorage.setItem('trl',$('trl').value)}catch(_){}runTrans()};
$('trread').onclick=()=>{if(trText)speak(trText,LANGTAG[$('trl').value]||'en-US',$('trread'))};
$('trcopy').onclick=()=>{if(!trText)return;if(navigator.clipboard)navigator.clipboard.writeText(trText).then(()=>tell2('تم نسخ الترجمة'),()=>tell2('تعذّر النسخ'));else tell2('تعذّر النسخ')};
$('trapp').onclick=async()=>{if(!sel)return;const t=selText(),n=NP(),tl=$('trl').value;
 try{if(n&&n.Share){await n.Share.share({text:t,dialogTitle:'اختر تطبيق الترجمة'})}
  else if(navigator.share){await navigator.share({text:t})}
  else window.open('https://translate.google.com/?sl=auto&tl='+tl+'&op=translate&text='+encodeURIComponent(t.slice(0,3000)),'_blank','noopener')}
 catch(_){}};
$('trx').onclick=()=>{trRun++;stopSpeak();$('tr').hidden=true};
$('done').onclick=()=>{tool=before;if(tool==='hi')color=hiColor;tools()};
['#facc15','#4ade80','#f472b6','#60a5fa'].forEach(v=>{const e=document.createElement('button');e.className='sw';e.style.background=v;e.setAttribute('aria-label','لون التأشير '+v);e.onclick=()=>{hiColor=color=v;$('mark').onclick();tools()};$('hl').append(e)});
['#111827','#2563eb','#dc2626','#16a34a','#f97316','#facc15','#9333ea'].forEach(v=>{const e=document.createElement('button');e.className='sw';e.style.background=e.dataset.c=v;e.setAttribute('aria-label','لون '+v);e.onclick=()=>pick(v);$('colors').append(e)});
$('straight').onclick=e=>e.target.setAttribute('aria-pressed',e.target.getAttribute('aria-pressed')!=='true');
$('num').onchange=e=>go((parseInt(e.target.value)||1)-1);
addEventListener('keydown',e=>{if(!b||/INPUT|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowLeft')go(i+1);if(e.key==='ArrowRight')go(i-1)});
$('custom').oninput=e=>pick(e.target.value);
$('penOnly').onclick=e=>{seenPen=true;e.target.setAttribute('aria-pressed',!on('penOnly'))};
$('zoom').onclick=()=>{const L=[1,1.5,2,3],z=L.find(v=>v>zoom+.01)||1,r=$('view').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;setZoom(z,anchorAt(cx,cy),cx,cy)};
$('undo').onclick=()=>{commitText();endStk();const P=page(),R=redoOf(P),q=P.s.pop();R.push(q);if(q&&q.sg)while(P.s.length&&P.s[P.s.length-1].sg===q.sg)R.push(P.s.pop());paint();buttons();store()};
$('redo').onclick=()=>{commitText();endStk();const P=page(),R=redoOf(P),q=R.pop();P.s.push(q);if(q&&q.sg)while(R.length&&R[R.length-1].sg===q.sg)P.s.push(R.pop());paint();buttons();store()};
$('prev').onclick=()=>go(i-1);$('next').onclick=()=>go(i+1);
$('addPage').onclick=()=>{b.pages.splice(i+1,0,newPage(page().bg));i++;store();render()};
$('delPage').onclick=()=>{if(!confirm('حذف هذه الصفحة؟'))return;b.pages.splice(i,1);if(!b.pages.length)b.pages=[newPage()];i=Math.min(i,b.pages.length-1);store();render()};
$('delBook').onclick=()=>{if(!confirm('نقل الدفتر إلى المحذوفات؟'))return;b.del=Date.now();store();close()};
$('bg').onchange=e=>{page().bg=e.target.value;const el=sheets()[i];unload(el);load(el);store()};
$('name').oninput=e=>{b.name=e.target.value;store()};
$('back').onclick=close;$('q').oninput=library;
function download(url,name){
 const C=window.Capacitor,P=C&&C.Plugins;
 if(C&&C.isNativePlatform&&C.isNativePlatform()&&P&&P.Filesystem&&P.Share){
  (async()=>{try{const b=await (await fetch(url)).blob();
   const d=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
   const w=await P.Filesystem.writeFile({path:name,data:d,directory:'CACHE'});
   await P.Share.share({title:name,url:w.uri,dialogTitle:'حفظ الملف'})}catch(e){if(!(e&&/cancel/i.test(String(e.message||e))))say('تعذّر حفظ الملف.')}})();return}
 const a=document.createElement('a');a.href=url;a.download=name;a.click()}
$('png').onclick=async()=>{commitText();const g=await flat(page());download(g.toDataURL(),'page-'+(i+1)+'.png')};
const menu=o=>{$('menu').hidden=!o;$('more2').setAttribute('aria-expanded',o)};$('more2').onclick=()=>menu($('menu').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu,#more2'))menu(false)});$('back').addEventListener('click',()=>menu(false));
addEventListener('resize',()=>{if(b){fit();near()}});

