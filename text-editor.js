(function(){const box=document.getElementById('stars');if(!box)return;
const cols=['#ffffff','#efe6ff','#d4c2ff','#b99cff'];
const spark='<svg viewBox="0 0 24 24"><path d="M12 0c.9 7.2 4.8 11.1 12 12-7.2.9-11.1 4.8-12 12-.9-7.2-4.8-11.1-12-12C7.2 11.1 11.1 7.2 12 0z"/></svg>';
const N=34,g=.618034;let f=document.createDocumentFragment();
for(let i=0;i<N;i++){
 const x=((i*g)%1)*100, y=Math.pow(((i*g*1.7+.13)%1),1.6)*88+2;
 const big=i%5===0, mid=i%3===0&&!big;
 const el=document.createElement('span');
 const sz=big?16+(i%3)*4:mid?9+(i%2)*3:2+(i%3);
 el.className='st'+(big||mid?'':' dot');
 el.style.cssText='left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;width:'+sz+'px;height:'+sz+'px;color:'+cols[i%cols.length]+';--d:'+(2.2+(i*7%10)/3).toFixed(1)+'s;--l:-'+((i*13%30)/10).toFixed(1)+'s';
 if(big||mid)el.innerHTML=spark;
 f.appendChild(el)}
const sh=document.createElement('i');sh.className='shoot';f.appendChild(sh);
box.appendChild(f)})();
if('serviceWorker' in navigator){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}

let dragEnd=0;
let holdOn=false;
// يمنع المتصفح من تحويل السحب إلى تمرير بعد بدء الضغط المطوّل (مسجَّل مرة واحدة وغير سلبي)
document.addEventListener('touchmove',ev=>{if(holdOn&&ev.cancelable)ev.preventDefault()},{passive:false,capture:true});
function holdDrag(e,x){let t=0,sx=0,sy=0,act=false;const stop=()=>clearTimeout(t);
 e.addEventListener('contextmenu',ev=>ev.preventDefault());
 e.addEventListener('dragstart',ev=>ev.preventDefault());
 e.addEventListener('pointerdown',ev=>{if(ev.button||ev.target.closest('.dots'))return;sx=ev.clientX;sy=ev.clientY;stop();t=setTimeout(start,380)});
 e.addEventListener('pointermove',ev=>{if(!act&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>10)stop()});
 e.addEventListener('pointerup',()=>{if(!act)stop()});e.addEventListener('pointercancel',()=>{if(!act)stop()});
 function start(){if(act)return;act=true;holdOn=true;
  const r=e.getBoundingClientRect(),g=e.cloneNode(true);g.className='note dg';g.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';document.body.append(g);e.classList.add('dragging');navigator.vibrate&&navigator.vibrate(18);say('اسحب إلى مجلد ثم أفلت');
  const ox=sx-r.left,oy=sy-r.top;let px=sx,py=sy,tg=null,raf=0,done=false;
  const hit=()=>{g.style.display='none';const z=document.elementFromPoint(px,py);g.style.display='';const h=z&&(z.closest('.fold')||z.closest('#fback')||z.closest('#home'));return h&&!h.hidden&&h.dataset.fid!==x.f?h:null};
  const upd=(cx,cy)=>{px=cx;py=cy;g.style.left=px-ox+'px';g.style.top=py-oy+'px';const h=hit();if(h!==tg){tg&&tg.classList.remove('drop');tg=h;tg&&tg.classList.add('drop')}};
  const pm=ev=>upd(ev.clientX,ev.clientY);
  const tm=ev=>{const c=ev.touches[0];if(c)upd(c.clientX,c.clientY)};
  const tick=()=>{const L=$('lib');if(py<90)L.scrollBy(0,-14);else if(py>innerHeight-90)L.scrollBy(0,14);raf=requestAnimationFrame(tick)};tick();
  const finish=ok=>{if(done)return;done=true;act=false;holdOn=false;cancelAnimationFrame(raf);
   document.removeEventListener('pointermove',pm);document.removeEventListener('pointerup',pu);document.removeEventListener('touchmove',tm);document.removeEventListener('touchend',te);document.removeEventListener('touchcancel',tc);window.removeEventListener('blur',tc);
   g.remove();e.classList.remove('dragging');tg&&tg.classList.remove('drop');dragEnd=Date.now();say('');
   if(ok&&tg){if(tg.dataset.fid){const f=fo(tg.dataset.fid);x.f=tg.dataset.fid;store();library();say('نُقل إلى «'+f.name+'»');setTimeout(()=>say(''),2500)}else if(x.f){delete x.f;store();library();say('نُقل إلى الرئيسية');setTimeout(()=>say(''),2500)}}};
  const pu=()=>finish(true),te=()=>finish(true),tc=()=>finish(false);
  // pointercancel يُتجاهل أثناء السحب (المتصفح يطلقه عند بدء التمرير)؛ الإنهاء عبر pointerup/touchend
  document.addEventListener('pointermove',pm);document.addEventListener('pointerup',pu);document.addEventListener('touchmove',tm,{passive:false});document.addEventListener('touchend',te);document.addEventListener('touchcancel',tc);window.addEventListener('blur',tc)}}
document.querySelectorAll('.shb').forEach(e=>e.onclick=()=>{shp=e.dataset.sh;tools()});
// ===== محرّر النص: اضغط لإضافة نص، اسحب المقبض العلوي للتحريك، الزوايا للتحجيم، والشريط للتنسيق =====
let backTool=null;function reveal(){if(!te)return;const v=$('view'),vr=v.getBoundingClientRect(),br=te.frame.getBoundingClientRect();v.scrollTop+=br.top-(vr.top+270)}
let tstyle={f:'def',z:42,b:0,u:0,i:0};const TP=10,TCOLS=['#111827','#2563eb','#dc2626','#16a34a','#f97316','#facc15','#9333ea'],pt2=z=>Math.round(z/3);
TCOLS.forEach(v=>{const e=document.createElement('button');e.className='sw';e.style.background=e.dataset.c=v;e.setAttribute('aria-label','لون '+v);e.onclick=()=>setT({c:v});$('tcols').append(e)});
FONTS.forEach(([id,n,f])=>{const x=el('button','tfi');x.textContent=n;x.dataset.f=id;x.style.fontFamily=f+',"Noto Sans Arabic",system-ui,sans-serif';x.setAttribute('role','option');x.onclick=()=>{$('tfonts').hidden=true;$('tfont').setAttribute('aria-expanded',false);setT({f:id});te&&te.ta.focus()};$('tfonts').append(x)});
function layoutText(){if(!te)return;const{k,el:sh0,frame,ta,mi}=te,r=sh0.clientWidth/W,st=frame.style;st.left=(k.x*r-TP)+'px';st.top=(k.y*r-TP)+'px';st.fontSize=(k.z*r)+'px';
 [ta,mi].forEach(n=>{const q=n.style;q.fontFamily=fam(k);q.fontWeight=k.b?700:400;q.fontStyle=k.i?'italic':'normal';q.textDecoration=k.u?'underline':'none'});ta.style.color=k.c;mi.textContent=ta.value+'​'}
function refreshBar(){if(!te)return;const k=te.k;$('tbold').setAttribute('aria-pressed',!!k.b);$('titl').setAttribute('aria-pressed',!!k.i);$('tund').setAttribute('aria-pressed',!!k.u);
 if(document.activeElement!==$('tsize'))$('tsize').value=pt2(k.z);[...$('tcols').children].forEach(e=>e.setAttribute('aria-pressed',e.dataset.c===k.c));
 $('tfontn').textContent=(FONTS.find(f=>f[0]===k.f)||FONTS[0])[1];[...$('tfonts').children].forEach(e=>e.setAttribute('aria-pressed',e.dataset.f===k.f))}
// يغيّر خصائص النص المفتوح ويتذكرها للنصوص الجديدة
function setT(o){if(!te)return;Object.assign(te.k,o);['f','z','b','u','i'].forEach(n=>{if(n in o)tstyle[n]=o[n]});layoutText();refreshBar();if('f' in o||'b' in o||'i' in o)document.fonts&&document.fonts.load(tfont({...te.k,z:20}),te.k.s||'أ').then(layoutText,()=>{})}
const placeBar=()=>{};
function startText(sh0,p,k,isNew){commitText();
 if(k.v!==2){const q=tbox(k);k.x=Math.round(q.x);k.v=2;k.f='def';k.b=1;k.u=k.u||0;k.i=k.i||0}
 const frame=el('div','tbox',''),grab=el('div','tgrab','<i></i><i></i><i></i>'),grow=el('div','tgrow'),mi=el('div','tmir'),ta=el('textarea','tta');
 grab.setAttribute('aria-label','تحريك النص');ta.setAttribute('dir','auto');ta.setAttribute('wrap','off');ta.setAttribute('rows','1');ta.setAttribute('spellcheck','false');ta.setAttribute('autocomplete','off');ta.setAttribute('autocapitalize','off');ta.setAttribute('aria-label','النص');ta.value=k.s;
 grow.append(mi,ta);frame.append(grab,grow);['nw','ne','sw','se'].forEach(c=>{const d=el('span','tdot c'+c);d.dataset.c=c;frame.append(d)});
 $('hint').textContent='';te={k,p,el:sh0,isNew,frame,ta,mi,grow,back:backTool};backTool=null;$('view').style.paddingBottom='70vh';sh0.append(frame);layoutText();$('txtbar').hidden=false;refreshBar();placeBar();paint(sh0);
 setTimeout(reveal,80);setTimeout(reveal,500);
 ta.oninput=()=>{k.s=ta.value;mi.textContent=ta.value+'​'};
 // التحريك (حتى إلى صفحة أخرى) والتحجيم
 let d=null,stopAuto=null;const V=$('view'),r=()=>te.el.clientWidth/W;
 const adopt=tgt=>{const ni=sheets().indexOf(tgt),np=b.pages[ni];if(ni<0||!np)return;
  if(!te.isNew){const n=te.p.s.indexOf(k);if(n>=0)te.p.s.splice(n,1);redos.set(te.p,[]);te.isNew=true}
  te.p=np;te.el=tgt;i=ni;tgt.append(frame);buttons()};
 const moveT=()=>{const tg=sheetAt(d.px,d.py,te.el);if(tg!==te.el)adopt(tg);const R=te.el.getBoundingClientRect(),q=R.width/W;
  k.x=Math.max(0,Math.min(W-40,Math.round((d.px+d.ox-R.left)/q)));k.y=Math.max(0,Math.min(H-40,Math.round((d.py+d.oy-R.top)/q)));layoutText()};
 const stop=()=>{d=null;if(stopAuto)stopAuto();stopAuto=null;V.removeEventListener('pointermove',mv);V.removeEventListener('pointerup',up);V.removeEventListener('pointercancel',up)};
 te.stop=stop;
 frame.onpointerdown=e=>{const t=e.target,c=t.dataset&&t.dataset.c;if(t===ta)return;e.preventDefault();if(d)stop();const g=grow.getBoundingClientRect(),R=te.el.getBoundingClientRect(),q=R.width/W;
  d={id:e.pointerId,c,sx:e.clientX,sy:e.clientY,px:e.clientX,py:e.clientY,x:k.x,y:k.y,z:k.z,w:g.width,h:g.height,ox:R.left+k.x*q-e.clientX,oy:R.top+k.y*q-e.clientY,moved:false};
  try{V.setPointerCapture(e.pointerId)}catch(_){try{frame.setPointerCapture(e.pointerId)}catch(_){}}
  V.addEventListener('pointermove',mv);V.addEventListener('pointerup',up);V.addEventListener('pointercancel',up)};
 function mv(e){if(!d||pz||e.pointerId!==d.id)return;const dx=e.clientX-d.sx,dy=e.clientY-d.sy,q=r();d.px=e.clientX;d.py=e.clientY;
  if(!d.c){if(!d.moved&&Math.hypot(dx,dy)<4)return;d.moved=true;
   if(!stopAuto)stopAuto=autoScroll(()=>d&&d.moved&&!d.c?[d.px,d.py]:null,()=>{if(d&&!d.c)moveT()});
   moveT();return}
  const hx=d.c.includes('e')?1:-1,hy=d.c.includes('s')?1:-1,f=Math.max(.15,1+((hx*dx)/d.w+(hy*dy)/d.h)/2),z=Math.max(9,Math.min(360,Math.round(d.z*f))),g=z/d.z;
  k.z=z;if(hx<0)k.x=Math.round(d.x+d.w/q*(1-g));if(hy<0)k.y=Math.round(d.y+d.h/q*(1-g));tstyle.z=z;refreshBar();layoutText()}
 function up(e){if(!d||e.pointerId!==d.id)return;const id=d.id;stop();try{V.releasePointerCapture(id)}catch(_){}ta.focus()}
 // الكتابة تبدأ بعد انتهاء اللمس حتى لا يسحب المتصفح التركيز
 document.addEventListener('click',()=>{te&&te.ta.focus()},{once:true,capture:true});setTimeout(()=>te&&te.ta===ta&&document.activeElement!==ta&&ta.focus(),60)}
function commitText(leave,keep){if(!te)return;const te0=te,{k,p,el:sh0,isNew,frame}=te;te0.stop&&te0.stop();te=null;frame.remove();$('view').style.paddingBottom='';$('txtbar').hidden=true;$('tfonts').hidden=true;$('tfont').setAttribute('aria-expanded',false);
 k.s=k.s.replace(/\s+$/,'');const has=k.s.trim().length>0;
 if(isNew){if(has){p.s.push(k);redos.set(p,[])}}else if(!has){const n=p.s.indexOf(k);if(n>=0)p.s.splice(n,1);redos.set(p,[])}
 paint(sh0);if(b)buttons();store();if(!keep&&tool==='txt'){if(te0.back){tool=te0.back;color=tool==='hi'?hiColor:penColor;tools()}else if(leave)leaveTool('txt')}}
$('txtbar').addEventListener('mousedown',e=>{if(!/INPUT|SELECT/.test(e.target.tagName))e.preventDefault()});
$('tbold').onclick=()=>te&&setT({b:te.k.b?0:1});$('titl').onclick=()=>te&&setT({i:te.k.i?0:1});$('tund').onclick=()=>te&&setT({u:te.k.u?0:1});
const bump=d=>{if(te)setT({z:Math.max(9,Math.min(360,(pt2(te.k.z)+d)*3))})};$('tdec').onclick=()=>bump(-1);$('tinc').onclick=()=>bump(1);
$('tsize').onchange=e=>{const v=parseFloat(e.target.value);if(te&&v>0)setT({z:Math.max(9,Math.min(360,Math.round(v*3)))});else refreshBar();te&&te.ta.focus()};
$('tcustom').oninput=e=>setT({c:e.target.value});
$('tfont').onclick=()=>{const o=$('tfonts').hidden;$('tfonts').hidden=!o;$('tfont').setAttribute('aria-expanded',o);placeBar()};
$('tdel').onclick=()=>{if(!te)return;te.k.s='';commitText(true)};$('tok').onclick=()=>commitText(true);

// ===== مساعدات نقل النص والملصق بين الصفحات =====
// الصفحة التي تحت الإصبع (وإن كان بين صفحتين تبقى الحالية)
function sheetAt(cx,cy,cur){const L=sheets();for(const e of L){const r=e.getBoundingClientRect();if(cy>=r.top&&cy<=r.bottom)return e}return cur}
// تمرير تلقائي عند سحب العنصر قرب أعلى أو أسفل الشاشة؛ get() تعيد [x,y] أو null
function autoScroll(get,after){let raf=0,on=true;const v=$('view');
 const tick=()=>{if(!on)return;const p=get();if(p){const vr=v.getBoundingClientRect(),vb=Math.min(vr.bottom,window.visualViewport?visualViewport.offsetTop+visualViewport.height:innerHeight),top=vr.top+200,bot=vb-120,y=p[1];let dy=0;
  if(y<top)dy=-Math.min(14,(top-y)/8+2);else if(y>bot)dy=Math.min(14,(y-bot)/8+2);
  if(dy){const b0=v.scrollTop;v.scrollTop+=dy;if(v.scrollTop!==b0)after()}}
  raf=requestAnimationFrame(tick)};
 raf=requestAnimationFrame(tick);return()=>{on=false;cancelAnimationFrame(raf)}}
// الخروج من وضع النص/الملصق إلى الأداة السابقة
function leaveTool(from,back){if(tool!==from)return;let t=back||toolBefore;if(!t||t==='txt'||t==='stk'||t==='dp'||t==='sel')t='hand';tool=t;color=t==='hi'?hiColor:penColor;tools()}
// الضغط على الخلفية (خارج الصفحات) يثبّت النص أو الملصق ويخرج من وضعه
$('view').addEventListener('pointerdown',e=>{if(e.target.closest('.sheet'))return;
 if(te){const bk=te.back;commitText(false,true);leaveTool('txt',bk)}else if(ske){const bk=ske.back;endStk();if(!bk)leaveTool('stk')}});
// ===== تحريك الملصقات وتغيير حجمها: اسحب الملصق للتحريك، الدوائر في الزوايا أو الشريط للحجم =====
const clampN=(v,a,z)=>Math.max(a,Math.min(z,v)),SKMIN=24,SKMAX=900;let skRaf=0;
function layoutStk(){if(!ske)return;const{k,el:sh0,frame}=ske,r=sh0.clientWidth/W,[a,c]=stkHalf(k),st=frame.style;
 st.left=(k.x-a)*r+'px';st.top=(k.y-c)*r+'px';st.width=2*a*r+'px';st.height=2*c*r+'px';st.transform=k.r?'rotate('+k.r+'rad)':'';$('skrange').value=Math.round(k.w)}
function skDirty(){layoutStk();if(!skRaf)skRaf=requestAnimationFrame(()=>{skRaf=0;if(ske&&b)paint(ske.el)})}
// يمرّر الصفحة بحيث لا يختبئ الملصق تحت الأشرطة
function skReveal(){if(!ske)return;const v=$('view'),vr=v.getBoundingClientRect(),br=ske.frame.getBoundingClientRect(),top=vr.top+215,bot=vr.bottom-110;
 if(br.top<top)v.scrollTop-=top-br.top;else if(br.bottom>bot)v.scrollTop+=Math.min(br.bottom-bot,br.top-top)}
function startStk(sh0,p,k){const keep=ske?ske.back:null;endStk(false);
 const frame=el('div','skf');['nw','ne','sw','se','rot'].forEach(c=>{const d=el('span','skd c'+c);d.dataset.c=c;frame.append(d)});
 sh0.append(frame);ske={k,p,el:sh0,frame,back:backTool||keep};backTool=null;$('hint').textContent='اسحب الملصق لتحريكه (حتى إلى صفحة أخرى)، الدوائر للحجم، والدائرة العلوية للتدوير';$('skbar').hidden=false;$('ed').classList.add('stksel');layoutStk();skReveal();
 let d=null,stopAuto=null;const V=$('view');
 const adoptS=tgt=>{const ni=sheets().indexOf(tgt),np=b.pages[ni];if(ni<0||!np)return;const old=ske.el,op=ske.p,n=op.s.indexOf(k);
  if(n>=0)op.s.splice(n,1);np.s.push(k);redos.set(op,[]);redos.set(np,[]);ske.p=np;ske.el=tgt;i=ni;tgt.append(frame);paint(old);paint(tgt);buttons()};
 const moveS=()=>{const tg=sheetAt(d.px,d.py,ske.el);if(tg!==ske.el)adoptS(tg);const R=ske.el.getBoundingClientRect(),q=R.width/W;
  k.x=clampN(Math.round((d.px+d.ox-R.left)/q),0,W);k.y=clampN(Math.round((d.py+d.oy-R.top)/q),0,H);skDirty()};
 const stop=()=>{d=null;if(stopAuto)stopAuto();stopAuto=null;V.removeEventListener('pointermove',mv);V.removeEventListener('pointerup',up);V.removeEventListener('pointercancel',up)};
 ske.stop=stop;
 frame.onpointerdown=e=>{if(pz)return;e.preventDefault();e.stopPropagation();if(d)stop();const q=ske.el.getBoundingClientRect(),r=q.width/W,cx=q.left+k.x*r,cy=q.top+k.y*r;
  d={id:e.pointerId,a0:Math.atan2(e.clientY-cy,e.clientX-cx),r0:k.r||0,c:e.target.dataset&&e.target.dataset.c,sx:e.clientX,sy:e.clientY,px:e.clientX,py:e.clientY,x:k.x,y:k.y,w:k.w,r,cx,cy,ox:cx-e.clientX,oy:cy-e.clientY,moved:false,d0:Math.max(10,Math.hypot(e.clientX-cx,e.clientY-cy))};
  try{V.setPointerCapture(e.pointerId)}catch(_){try{frame.setPointerCapture(e.pointerId)}catch(_){}}
  V.addEventListener('pointermove',mv);V.addEventListener('pointerup',up);V.addEventListener('pointercancel',up)};
 function mv(e){if(!d||pz||e.pointerId!==d.id)return;d.px=e.clientX;d.py=e.clientY;
  if(d.c==='rot'){let r=d.r0+Math.atan2(e.clientY-d.cy,e.clientX-d.cx)-d.a0;r=Math.atan2(Math.sin(r),Math.cos(r));const q=Math.PI/4,n=Math.round(r/q);if(Math.abs(r-n*q)<.05)r=n*q;k.r=Math.round(r*1000)/1000||0;if(!k.r)delete k.r;skDirty()}
  else if(!d.c){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<4)return;d.moved=true;
   if(!stopAuto)stopAuto=autoScroll(()=>d&&d.moved&&!d.c?[d.px,d.py]:null,()=>{if(d&&!d.c)moveS()});
   moveS()}
  else{k.w=clampN(Math.round(d.w*Math.hypot(e.clientX-d.cx,e.clientY-d.cy)/d.d0),SKMIN,SKMAX);skDirty()}}
 function up(e){if(!d||e.pointerId!==d.id)return;const id=d.id;stop();try{V.releasePointerCapture(id)}catch(_){}store()}
 paint(sh0)}
function endStk(restore=true){if(!ske)return;const{el:sh0,frame,back,stop}=ske;if(stop)stop();ske=null;frame.remove();$('skbar').hidden=true;$('ed').classList.remove('stksel');if($('hint').textContent.startsWith('اسحب الملصق'))$('hint').textContent='';
 if(b){paint(sh0);store()}if(restore&&back&&tool==='stk'){tool=back;color=tool==='hi'?hiColor:penColor;tools()}}
const skSize=f=>{if(!ske)return;ske.k.w=clampN(Math.round(ske.k.w*f),SKMIN,SKMAX);skDirty();store()};
$('skinc').onclick=()=>skSize(1.15);$('skdec').onclick=()=>skSize(1/1.15);
$('skrange').oninput=e=>{if(!ske)return;ske.k.w=clampN(+e.target.value,SKMIN,SKMAX);skDirty()};$('skrange').onchange=()=>store();
$('skdel').onclick=()=>{if(!ske)return;const{k,p}=ske,n=p.s.indexOf(k);if(n>=0)p.s.splice(n,1);redos.set(p,[]);endStk();buttons()};
$('skok').onclick=()=>endStk();
$('skbar').addEventListener('mousedown',e=>{if(!/INPUT|SELECT/.test(e.target.tagName))e.preventDefault()});
// ===== تكبير وتصغير بسحب الإصبعين (وCtrl+عجلة الفأرة على الحاسوب) =====
(()=>{const V=$('view'),P=$('pages');
 const two=e=>[...e.touches].filter(t=>V.contains(t.target)&&t.touchType!=='stylus');
 const mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2],gap=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 V.addEventListener('touchstart',e=>{if(!b||pz)return;const t=two(e);if(t.length<2)return;
  // الإصبع الثاني يلغي أي رسمة أو سحب بدأ بالإصبع الأول
  if(s){const x=s.el;s=null;x.querySelector('canvas.live')?.remove();paint(x)}
  mv=null;pan=null;tap=null;drop();cancelAnimationFrame(glide);
  const[cx,cy]=mid(t),pr=P.getBoundingClientRect();
  pz={d0:Math.max(24,gap(t)),k:1,cx,cy,x0:cx,y0:cy,sl:V.scrollLeft,st:V.scrollTop,a:anchorAt(cx,cy)};
  P.style.transformOrigin=(cx-pr.left)+'px '+(cy-pr.top)+'px';P.style.willChange='transform'},{passive:true});
 V.addEventListener('touchmove',e=>{if(!pz)return;const t=two(e);if(t.length<2)return;const[cx,cy]=mid(t);
  pz.k=clampN(gap(t)/pz.d0,ZMIN/zoom,ZMAX/zoom);pz.cx=cx;pz.cy=cy;
  // إن كان المتصفح يمرّر الصفحة بنفسه نخصم تمريره حتى لا تتحرك مرتين
  P.style.transform='translate('+(cx-pz.x0+V.scrollLeft-pz.sl)+'px,'+(cy-pz.y0+V.scrollTop-pz.st)+'px) scale('+pz.k+')';
  if(e.cancelable)e.preventDefault()},{passive:false});
 const end=e=>{if(!pz||two(e).length>=2)return;const q=pz;pz=null;P.style.transform=P.style.transformOrigin=P.style.willChange='';
  let z=clampN(zoom*q.k,ZMIN,ZMAX);if(Math.abs(z-1)<.07)z=1;setZoom(z,q.a,q.cx,q.cy)};
 V.addEventListener('touchend',end);V.addEventListener('touchcancel',end);
 V.addEventListener('wheel',e=>{if(!e.ctrlKey||!b)return;e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.004),anchorAt(e.clientX,e.clientY),e.clientX,e.clientY)},{passive:false})})();
// ===== شاشة الترحيب: تظهر عند كل فتح للتطبيق =====
(()=>{const sp=$('splash');let seen=false;try{seen=sessionStorage.getItem('daftari-welcome')==='1'}catch(_){}
 if(seen)return;sp.hidden=false;let done=false;
 const go=()=>{if(done)return;done=true;try{sessionStorage.setItem('daftari-welcome','1')}catch(_){}sp.classList.add('out');setTimeout(()=>sp.remove(),800)};
 $('splashGo').onclick=go;setTimeout(go,9000)})();
tools();

