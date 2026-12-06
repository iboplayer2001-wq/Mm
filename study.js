/* ===== أدوات الدراسة v40: بطاقات، بحث، جرعات، قوالب، مسرد، مؤقت، امتحانات ===== */
(()=>{const DAY=864e5,IV=[0,1,2,4,8,16,32];let S={cards:[],gloss:[],exam:[],time:{},drugs:[],tpl:null},ready=false,tm=null,body=null,msg=null;
const TPL=[['حالة سريرية','النوع/السلالة:\nالعمر والوزن:\nالشكوى:\nالأعراض:\nالفحص السريري:\nالتشخيص التفريقي:\nالتشخيص:\nالعلاج:\nالمتابعة:'],['جدول تطعيمات','المرض | اللقاح | العمر | الجرعة المنشطة\n---------------------------------------\n'],['فترات السحب','الدواء | اللحم (أيام) | الحليب (أيام) | البيض (أيام)\n---------------------------------------------\n'],['دواء','الاسم:\nالمجموعة:\nالجرعة (mg/kg):\nالطريق:\nالتكرار:\nالتحذيرات:\nفترة السحب:']];
const load=async()=>{if(ready)return;try{const v=await io('readonly',o=>o.get('study'));if(v)Object.assign(S,v)}catch(_){}if(!S.tpl)S.tpl=TPL.map(x=>[...x]);ready=true};
const save=()=>io('readwrite',o=>o.put(S,'study')).catch(()=>{});
const E=(t,c,x)=>{const e=el(t,c);if(x!=null)e.textContent=x;return e};
const btn=(t,f,c)=>{const b=E('button',c||'',t);b.onclick=f;return b};
const inp=(ph,type,v)=>{const i=E('input','sin');i.placeholder=ph;if(type)i.type=type;if(v!=null)i.value=v;i.setAttribute('aria-label',ph);return i};
const say=t=>{if(msg)msg.textContent=t};
window.TMS={async card(front,back){await load();front=(front||'').trim();if(!front)return;back=back!=null?back:(prompt('الجواب / المعنى (الوجه الخلفي للبطاقة)')||'').trim();if(!back)return;S.cards.push({id:uid(),f:front,b:back,s:'',box:0,due:Date.now(),t:Date.now()});await save();tell2('أُضيفت بطاقة مراجعة')},
 async term(t){await load();t=(t||'').trim();if(!t)return;const m=(prompt('معنى «'+t.slice(0,40)+'»')||'').trim();if(!m)return;S.gloss.push({id:uid(),t,m});await save();tell2('أُضيف إلى المسرد')}};
async function openStudy(tab='cards'){await load();body=E('div','lbody');msg=E('p','lmsg');const tabs=E('div','ltabs');
 [['cards','🃏 بطاقات'],['search','🔍 بحث'],['dose','💉 جرعات'],['tpl','📋 قوالب'],['gloss','📖 مسرد'],['timer','⏱ مؤقت'],['exam','📅 امتحانات']].forEach(([k,n])=>{const x=E('button','',n);x.setAttribute('aria-pressed',k===tab);x.onclick=()=>openStudy(k);tabs.append(x)});
 openSheet([head('أدوات الدراسة'),tabs,msg,body]);({cards,search,dose,tpl,gloss,timer,exam})[tab]()}
// ---- بطاقات بتكرار متباعد (صندوق 0..6، الفاصل بالأيام) ----
function cards(){const due=S.cards.filter(c=>c.due<=Date.now());
 body.append(E('p','lnote','عدد البطاقات: '+S.cards.length+' — المستحقة الآن: '+due.length+'. يمكنك إضافة بطاقة من أي نص مؤشَّر داخل الدفتر بزر «🃏 بطاقة».'));
 if(due.length)body.append(btn('ابدأ المراجعة ('+due.length+')',()=>review(due.slice().sort(()=>Math.random()-.5)),'main'));
 const f=inp('السؤال / المصطلح'),b=inp('الجواب'),s=inp('المادة (اختياري)');body.append(f,b,s,btn('＋ إضافة بطاقة',async()=>{if(!f.value.trim()||!b.value.trim())return;S.cards.push({id:uid(),f:f.value.trim(),b:b.value.trim(),s:s.value.trim(),box:0,due:Date.now(),t:Date.now()});await save();openStudy('cards')}));
 S.cards.slice().reverse().slice(0,60).forEach(c=>{const r=E('div','srow2');r.append(E('span','','■ '+c.f+' ← '+c.b+(c.s?' ('+c.s+')':'')),btn('✕',async()=>{if(!confirm('حذف البطاقة؟'))return;S.cards=S.cards.filter(x=>x!==c);await save();openStudy('cards')},'sx'));body.append(r)})}
function review(q){body.textContent='';if(!q.length){body.append(E('p','lnote','انتهت المراجعة 🎉'),btn('رجوع',()=>openStudy('cards'),'main'));return}
 const c=q[0],card=E('div','scard');card.append(E('b','',c.f));const ans=E('div','sans',c.b);ans.hidden=true;card.append(ans);body.append(E('p','lnote','المتبقي: '+q.length),card);
 const row=E('div','gbar');const rate=(n,g)=>btn(n,async()=>{c.box=g===0?0:Math.min(6,c.box+g);c.due=Date.now()+(g===0?6e4*10:IV[c.box]*DAY);await save();review(q.slice(1))});
 const show=btn('إظهار الجواب',()=>{ans.hidden=false;row.textContent='';row.append(rate('نسيت',0),rate('صعب',1),rate('جيد',2),rate('سهل',3))},'main');row.append(show);body.append(row,btn('إنهاء',()=>openStudy('cards')))}
// ---- بحث في كل الدفاتر ----
function search(){const i=inp('ابحث في أسماء الدفاتر والنصوص وملفات PDF','search'),out=E('div'),go=btn('بحث',run,'main');i.onkeydown=e=>{if(e.key==='Enter')run()};body.append(i,go,out);
 async function run(){const q=i.value.trim().toLowerCase();if(!q)return;out.textContent='جارٍ البحث…';const res=[];
  for(const bk of books){if(bk.folder||bk.del)continue;if((bk.name||'').toLowerCase().includes(q))res.push([bk,0,'اسم الدفتر: '+bk.name]);
   for(let n=0;n<(bk.pages||[]).length&&res.length<80;n++){const p=bk.pages[n];let txt=(p.s||[]).filter(k=>typeof k.s==='string').map(k=>k.s).join(' ');
    if(p.img){try{const w=await raw('txt:'+p.img);if(Array.isArray(w))txt+=' '+w.map(x=>x.t).join(' ')}catch(_){}}
    const at=txt.toLowerCase().indexOf(q);if(at>=0)res.push([bk,n,'…'+txt.slice(Math.max(0,at-30),at+60).replace(/\s+/g,' ')+'…'])}}
  out.textContent='';if(!res.length){out.append(E('p','lnote','لا نتائج'));return}
  res.slice(0,80).forEach(([bk,n,sn])=>{const r=btn(bk.name+' — صفحة '+(n+1)+'\n'+sn,()=>{closeSheet();open(bk);i0(n)},'sres');out.append(r)})}}
const i0=n=>{if(n>0){i=n;render()}};
// ---- حاسبة الجرعات ----
function dose(){body.append(E('p','lnote','⚠️ للمساعدة في الحساب فقط. راجع دائماً مرجع الدواء والجرعة المعتمدة قبل التطبيق.'));
 const w=inp('وزن الحيوان (kg)','number'),d=inp('الجرعة (mg/kg)','number'),c=inp('تركيز الدواء (mg/mL)','number'),n=inp('اسم الدواء (للحفظ)'),o=E('div','scard');
 const calc=()=>{const W=+w.value,D=+d.value,C=+c.value;o.textContent='';if(!W||!D)return;const mg=W*D;o.append(E('b','','الجرعة الكلية: '+mg.toFixed(2)+' mg'));if(C)o.append(E('div','sans','الحجم: '+(mg/C).toFixed(2)+' mL'))};
 [w,d,c].forEach(x=>x.oninput=calc);body.append(w,d,c,o,n,btn('💾 حفظ الدواء',async()=>{if(!n.value.trim())return;S.drugs.push({n:n.value.trim(),d:+d.value||0,c:+c.value||0});await save();openStudy('dose')}));
 S.drugs.forEach(x=>{const r=E('div','srow2');r.append(btn(x.n+' — '+x.d+' mg/kg'+(x.c?' — '+x.c+' mg/mL':''),()=>{d.value=x.d||'';c.value=x.c||'';calc()},'sres'),btn('✕',async()=>{S.drugs=S.drugs.filter(y=>y!==x);await save();openStudy('dose')},'sx'));body.append(r)})}
// ---- قوالب قابلة للتعديل ----
function tpl(){body.append(E('p','lnote','عدّل القالب واحفظه، ثم انسخه والصقه في الدفتر بأداة النص.'));
 S.tpl.forEach((t,k)=>{const n=inp('اسم القالب','',t[0]),a=E('textarea','sin');a.rows=6;a.value=t[1];a.setAttribute('aria-label','نص القالب');const r=E('div','gbar');
  r.append(btn('نسخ',()=>{try{navigator.clipboard.writeText(a.value);say('تم النسخ')}catch(_){a.select();say('حدّد النص وانسخه')}},'main'),btn('حفظ',async()=>{S.tpl[k]=[n.value||'قالب',a.value];await save();say('تم الحفظ')}),btn('حذف',async()=>{S.tpl.splice(k,1);await save();openStudy('tpl')}));body.append(n,a,r)});
 body.append(btn('＋ قالب جديد',async()=>{S.tpl.push(['قالب جديد','']);await save();openStudy('tpl')},'main'))}
// ---- مسرد المصطلحات ----
function gloss(){const q=inp('ابحث في المسرد','search'),L=E('div'),t=inp('المصطلح (لاتيني/إنجليزي)'),m=inp('المعنى بالعربي');
 const draw=()=>{L.textContent='';S.gloss.filter(x=>(x.t+x.m).toLowerCase().includes(q.value.toLowerCase())).sort((a,b)=>a.t.localeCompare(b.t)).forEach(x=>{const r=E('div','srow2');r.append(E('span','',x.t+' — '+x.m),btn('🃏',async()=>{await TMS.card(x.t,x.m)}),btn('✕',async()=>{S.gloss=S.gloss.filter(y=>y!==x);await save();draw()},'sx'));L.append(r)})};
 q.oninput=draw;body.append(E('p','lnote','أضف مصطلحاً هنا أو من نص مؤشَّر داخل الدفتر بزر «📖 مسرد». زر 🃏 يحوّل المصطلح إلى بطاقة.'),t,m,btn('＋ إضافة',async()=>{if(!t.value.trim()||!m.value.trim())return;S.gloss.push({id:uid(),t:t.value.trim(),m:m.value.trim()});await save();openStudy('gloss')},'main'),q,L);draw()}
// ---- مؤقت مذاكرة وإحصاء الساعات ----
function timer(){const s=inp('المادة (مثال: تشريح)'),min=E('select','sin');[15,25,45,60].forEach(v=>{const o=E('option','',v+' دقيقة');o.value=v;min.append(o)});min.value=25;const o=E('div','scard');
 const upd=()=>{o.textContent='';if(tm){const r=Math.max(0,Math.ceil((tm.end-Date.now())/1e3));o.append(E('b','',String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0')),E('div','sans',tm.s))}else o.append(E('b','','جاهز'))};
 body.append(s,min,o,btn('▶ ابدأ',()=>{if(tm)return;const sub=s.value.trim()||'عام',mn=+min.value;tm={s:sub,end:Date.now()+mn*6e4,id:setInterval(async()=>{if(Date.now()<tm.end){if(body&&body.isConnected)upd();return}clearInterval(tm.id);S.time[tm.s]=(S.time[tm.s]||0)+mn;tm=null;await save();try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(_){}tell2('انتهى وقت المذاكرة 👏');if(body&&body.isConnected)openStudy('timer')},1e3)};upd()},'main'),btn('⏹ إيقاف',()=>{if(tm){clearInterval(tm.id);tm=null}upd()}));upd();
 const tot=Object.entries(S.time);body.append(E('h4','','إجمالي المذاكرة'));if(!tot.length)body.append(E('p','lnote','لا جلسات بعد'));tot.forEach(([k,v])=>body.append(E('div','srow2',k+': '+Math.floor(v/60)+' س '+v%60+' د')))}
// ---- امتحانات ----
function exam(){const n=inp('اسم الامتحان'),d=inp('التاريخ','date');body.append(n,d,btn('＋ إضافة',async()=>{if(!n.value.trim()||!d.value)return;S.exam.push({id:uid(),n:n.value.trim(),d:d.value});await save();openStudy('exam')},'main'));
 S.exam.slice().sort((a,b)=>a.d<b.d?-1:1).forEach(x=>{const left=Math.ceil((new Date(x.d+'T00:00')-Date.now())/DAY),r=E('div','srow2');r.append(E('span','',x.n+' — '+x.d+' — '+(left<0?'انتهى':left===0?'اليوم':'باقي '+left+' يوم')),btn('✕',async()=>{S.exam=S.exam.filter(y=>y!==x);await save();openStudy('exam')},'sx'));body.append(r)})}
// ---- ربط الواجهة ----
const lb=btn('📚 الدراسة',()=>openStudy('cards'),'round study');lb.setAttribute('aria-label','أدوات الدراسة');$('libmenu').before(lb);
const sb=$('selbar');sb.append(btn('🃏 بطاقة',()=>{if(sel)TMS.card(selText())}),btn('📖 مسرد',()=>{if(sel)TMS.term(selText())}))})();


