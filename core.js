const $=id=>document.getElementById(id),W=1200,H=1600;
let shp='rect',pend=null,te=null,tap=null;let db,books=[],b,i=0,tool='hand',color='#111827',penColor=color,hiColor='#facc15',s=null,glide=0,pan=null,zoom=1;
const page=()=>b.pages[i],newPage=(bg='lined')=>({bg,s:[]}),say=t=>$('msg').textContent=t;
let saving=0;function store(){if(b)b.t=Date.now();clearTimeout(saving);saving=setTimeout(flush,400)}
addEventListener('pagehide',()=>{commitText();saving&&flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden){commitText();saving&&flush()}});
function flush(){clearTimeout(saving);saving=0;if(!db)return say('الحفظ غير متاح في هذا المتصفح.');const t=db.transaction('d','readwrite');t.objectStore('d').put(books,'books');t.onerror=t.onabort=()=>alert('تعذّر الحفظ. خذ نسخة احتياطية.')}

// ===== المكتبة: مجلدات + دفاتر + مفضلة + محذوفات =====
let cur=null,filt='all';
// جمل الترحيب: تتغير في كل مرة يُفتح فيها التطبيق. الرقم بجانب كل جملة هو وزنها (احتمال ظهورها)؛ الجمل القديمة وزنها أعلى من الجديدة.
const PHRASES=[['انت احلى بطوط',4],['دنفوشي',4],['أنتِ غيمةٌ ماطرةٌ، وشتاءٌ جميلٌ',1],['بيضاءُ كالقمر',1],['أميرةُ الثلج',1],['جميلةُ العينين',1],['الملكةُ الحسناءُ',1],['الجَنَّةُ والنَّارُ',1]];
let phrase=PHRASES[0][0];
try{let last=-1;try{last=parseInt(localStorage.getItem('daftari-phrase'))}catch(_){}
 const c=PHRASES.map((x,i)=>i).filter(i=>i!==last),tot=c.reduce((t,i)=>t+PHRASES[i][1],0);let r=Math.random()*tot,k=c[c.length-1];
 for(const i of c){r-=PHRASES[i][1];if(r<0){k=i;break}}
 phrase=PHRASES[k][0];try{localStorage.setItem('daftari-phrase',k)}catch(_){}}catch(_){}
// الترحيب حسب الوقت: صباحًا من 5:00 إلى 11:59، وما عدا ذلك مساءً
const greeting=()=>{const h=new Date().getHours();return h>=5&&h<12?'صباحو عيونك الحلوات':'مساؤو'};
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36);
const fo=id=>books.find(y=>y.folder&&y.id===id),nIn=id=>books.filter(y=>!y.folder&&!y.del&&y.f===id).length;
const ar=n=>n.toLocaleString('ar-EG'),fmt=t=>t?new Date(t).toLocaleString('ar-EG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'';
const sv=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const ic={dots:sv('<path d="M5 12h.01M12 12h.01M19 12h.01"/>'),x:sv('<path d="M6 6l12 12M18 6L6 18"/>'),
 file:sv('<path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6"/>'),draw:sv('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7.5 15c2.5-6 4-7 5-5s2 2.5 4-1"/>'),
 cam:sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),scan:sv('<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M9 8h6v8H9z"/>'),
 gal:sv('<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4.5 4.5"/>'),folder:sv('<path d="M3.5 7a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2V17a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>')};
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const sw=$('sheetwrap'),sh=$('sheet');
function closeSheet(){sw.hidden=true;sh.textContent=''}
function openSheet(n){sh.textContent='';sh.append(...n);sw.hidden=false}
$('scrim').onclick=closeSheet;addEventListener('keydown',e=>{if(e.key==='Escape'&&!sw.hidden)closeSheet()});
function head(title){const h=el('div','sh-h'),x=el('button','round',ic.x),t=el('b');x.setAttribute('aria-label','إغلاق');x.onclick=closeSheet;t.textContent=title;h.append(x,t,el('span','sp'));return h}
function menuSheet(title,rows){const l=el('div','list');rows.forEach(([n,fn,bad])=>{const r=el('button','li'+(bad?' bad':'')),t=el('b');t.textContent=n;r.append(t);r.onclick=()=>{closeSheet();fn()};l.append(r)});openSheet([head(title),l])}
function startSheet(){
 const tile=(i,n,sub,fn)=>{const t=el('button','tile',i),s=el('span');s.textContent=n;t.append(s);if(sub){const m=el('small');m.textContent=sub;t.append(m)}t.onclick=()=>{closeSheet();fn()};return t};
 const tiles=el('div','tiles');tiles.append(tile(ic.file,'ملف ومستند','PDF',()=>$('pdf').click()),tile(ic.draw,'لوحة رسم','',newNote));
 const l=el('div','list'),row=(i,n,sub,fn)=>{const r=el('button','li',i),t=el('b'),m=el('small');t.textContent=n;m.textContent=sub;r.prepend(t,m);r.onclick=()=>{closeSheet();fn()};l.append(r)};
 row(ic.cam,'التقاط صورة','التقط صورة فورًا',()=>$('cam').click());row(ic.scan,'مسح','امسح الأوراق والمستندات ضوئيًا',()=>$('scan').click());row(ic.gal,'المعرض','أضف صورة من معرضك',()=>$('gal').click());
 if(!cur){l.append(el('div','hr'));row(ic.folder,'مجلد جديد','نظّم دفاترك بلون أو تصميم تختاره',newFolder)}
 openSheet([head('لنبدأ'),tiles,l])}
function newNote(){const n={id:uid(),name:'دفتر '+(books.filter(x=>!x.folder).length+1),pages:[newPage('blank')],f:cur,t:Date.now()};books.unshift(n);store();open(n)}
const FC=[['#5694f7','#639eff','أزرق'],['#ff7ac6','#ff93d1','وردي'],['#a06bff','#b388ff','بنفسجي'],['#34d399','#4ade80','أخضر'],['#fb923c','#fdba74','برتقالي'],['#f87171','#fca5a5','أحمر'],['#2dd4bf','#5eead4','تركوازي'],['#facc15','#fde047','أصفر']];
const FI=window.FI_DATA,FIN=['قطة سوداء','كتكوت','بطة','باندا','كلب شيبا','أرنب','قط برتقالي','خروف','بطريق','هاسكي','بقرة','ضفدع','خفاش','تنين','ثعلب','قطة رمادية','قطة سوداء بفيونكة','بطة بفيونكة','كتكوت بفيونكة','باندا بفيونكة','شيبا بفيونكة','أرنب بفيونكة','قط برتقالي بفيونكة','خروف بفيونكة','بطريق بفيونكة','خفاش بفيونكة','تنين بفيونكة','ثعلب بفيونكة'];
// حركة كل حيوان: [مركز س%, مركز ص%, نصف عرض%, نصف ارتفاع%, نوع الحركة, المدة بالثواني]
const FM=[[52,30,33,30,'fnod',3.6],[50,32,30,30,'fpeeks',3.6],[52,32,28,32,'fnod',3.2],[57,32,30,33,'fbreath',3.8],[48,36,32,28,'fpeek',2.2],[52,30,28,34,'fbreath',3],[52,34,32,28,'fnod',3.4],[55,34,32,30,'fbreath',4],[50,33,28,34,'fnod',2.8],[55,32,28,32,'fbreath',3.3],[55,32,30,30,'fnod',4],[56,34,30,32,'fpeek',2.6],[50,40,32,26,'fbreath',3.1],[55,35,32,28,'fnod',3.7],[52,36,30,30,'fpeek',2.5],[60,34,30,30,'fbreath',3.5],[54, 22, 27, 24, 'fbreath', 3.6],[58, 28, 26, 27, 'fnod', 3],[54, 22, 24, 24, 'fpeeks', 3.6],[48, 24, 27, 26, 'fbreath', 3.9],[54, 28, 25, 24, 'fnod', 2.9],[55, 26, 22, 28, 'fpeek', 3.4],[52, 28, 24, 25, 'fbreath', 3.3],[53, 28, 27, 25, 'fbreath', 4],[55, 26, 25, 26, 'fpeek', 3.2],[53,28,25,26,'fbreath',3.5],[53, 28, 25, 25, 'fnod', 3.1],[54, 28, 25, 26, 'fpeek', 3.7]];
function fcol(x,e){const c=FC[x.fc]||FC[0];e.style.setProperty('--f1',c[0]);e.style.setProperty('--f2',c[1])}
function folderDlg(title,name,fc,cb,ic){const inp=el('input');inp.value=name;inp.dir='auto';inp.setAttribute('aria-label','اسم المجلد');inp.style.cssText='width:100%;margin-bottom:16px';
 const row=el('div','row');row.style.cssText='justify-content:center;gap:8px;margin-bottom:18px';let pick=fc,pi=ic||0;
 const sws=FC.map((c,n)=>{const bt=el('button','sw');bt.style.cssText='background:'+c[0]+';width:34px;height:34px;min-height:34px';bt.setAttribute('aria-label',c[2]);bt.setAttribute('aria-pressed',!pi&&n===pick);bt.onclick=()=>{pick=n;pi=0;mark()};row.append(bt);return bt});
 const grid=el('div','fgrid'),pics=FI.map((u,n)=>{if(n===16){const lb=el('div','flab');lb.style.gridColumn='1/-1';lb.textContent='تصاميم بفيونكة';lb.style.margin='6px 4px 0';grid.append(lb)}const bt=el('button','fp'),im=document.createElement('img');im.src=u;im.alt='';im.loading='lazy';bt.append(im);bt.setAttribute('aria-label',FIN[n]);bt.setAttribute('aria-pressed',pi===n+1);bt.onclick=()=>{pi=n+1;mark()};grid.append(bt);return bt});
 function mark(){sws.forEach((z,m)=>z.setAttribute('aria-pressed',!pi&&m===pick));pics.forEach((z,m)=>z.setAttribute('aria-pressed',pi===m+1))}
 const l1=el('div','flab'),l2=el('div','flab');l1.textContent='الألوان';l2.textContent='التصاميم';
 const ok=el('button','main');ok.textContent='حفظ';ok.style.cssText='width:100%;min-height:52px;border-radius:26px';
 const done=()=>{closeSheet();cb(inp.value.trim()||name,pick,pi)};ok.onclick=done;inp.onkeydown=e=>{if(e.key==='Enter')done()};
 openSheet([head(title),inp,l1,row,l2,grid,ok]);inp.focus();inp.select()}
function newFolder(){folderDlg('مجلد جديد','مجلد '+(books.filter(x=>x.folder).length+1),0,(n,c,i)=>{const f={id:uid(),folder:true,name:n,fc:c,t:Date.now()};if(i)f.ic=i;books.unshift(f);store();library()})}
function moveSheet(x){const r=[];if(x.f)r.push(['الرئيسية',()=>{delete x.f;store();library()}]);books.filter(y=>y.folder&&!y.del&&y.id!==x.f).forEach(y=>r.push([y.name,()=>{x.f=y.id;store();library()}]));menuSheet('نقل إلى',r)}
function itemMenu(x){const r=[];
 if(x.del){r.push(['استعادة',()=>{delete x.del;store();library()}],['حذف نهائي',()=>{if(!confirm('حذف نهائي؟ لا يمكن التراجع.'))return;books=books.filter(y=>y!==x&&!(x.folder&&y.f===x.id));store();library()},1])}
 else{r.push(['إعادة تسمية',()=>{const n=prompt('الاسم',x.name);if(n&&n.trim()){x.name=n.trim();store();library()}}],[x.fav?'إزالة من المفضلة':'إضافة إلى المفضلة',()=>{x.fav=!x.fav;store();library()}]);
  if(x.folder)r.push(['الشكل والاسم',()=>folderDlg('تعديل المجلد',x.name,x.fc||0,(n,c,i)=>{x.name=n;x.fc=c;if(i)x.ic=i;else delete x.ic;store();library()},x.ic)]);
   if(!x.folder&&(x.f||books.some(y=>y.folder&&!y.del)))r.push(['نقل إلى…',()=>moveSheet(x)]);
  r.push(['حذف',()=>{if(!confirm(x.folder?'نقل المجلد وما بداخله إلى المحذوفات؟':'نقل الدفتر إلى المحذوفات؟'))return;x.del=Date.now();store();library()},1])}
 menuSheet(x.name,r)}
const thumbs=new Map();let lt=0;
async function thumb(x){const key=x.id+':'+(x.t||0)+':'+x.pages.length;if(thumbs.has(key))return thumbs.get(key);
 try{const r=await io('readonly',o=>o.get('th:'+x.id));if(r&&r.k===key){thumbs.set(key,r.u);return r.u}}catch(_){}
 const p=x.pages[0],o=document.createElement('canvas');o.width=300;o.height=400;const q=o.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,300,400);
 q.save();q.scale(.25,.25);if(p.img){const m=new Image();m.src=await image(p.img);await m.decode();q.drawImage(m,0,0,W,H)}else ruled(q,p.bg);q.restore();
 const l=document.createElement('canvas');l.width=300;l.height=400;const t=l.getContext('2d');t.scale(.25,.25);p.s.forEach(k=>draw(t,k));q.drawImage(l,0,0);
 const u=o.toDataURL('image/jpeg',.8);thumbs.set(key,u);io('readwrite',z=>z.put({k:key,u},'th:'+x.id)).catch(()=>{});return u}
function library(){
 books.forEach(x=>{if(!x.id)x.id=uid()});
 if(cur&&(!fo(cur)||fo(cur).del))cur=null;
 const q=$('q').value.trim(),L=$('books'),fol=cur&&fo(cur);L.textContent='';
 const list=books.filter(x=>{if(q&&!x.name.includes(q))return false;if(filt==='trash')return!!x.del;if(x.del)return false;const p=x.f&&fo(x.f);if(p&&p.del)return false;if(filt==='fav')return!!x.fav;if(q)return true;return cur?x.f===cur:!p}).sort((a,z)=>!!z.folder-!!a.folder);
 $('gt').textContent=fol?fol.name:filt==='fav'?'المفضلة':filt==='trash'?'المحذوفات':greeting();
 $('gs').textContent=fol?'مجلد':filt==='all'?phrase:'';
 $('fback').hidden=!fol;
 document.querySelectorAll('#chips button').forEach(e=>e.setAttribute('aria-pressed',e.dataset.f===filt));
 if(!list.length){const p=el('p','empty');p.textContent=q?'لا توجد نتائج.':filt==='trash'?'سلة المحذوفات فارغة.':filt==='fav'?'لم تضف شيئًا إلى المفضلة.':'لا توجد عناصر بعد. اضغط + للبدء.';L.append(p);return}
 const pend=[];
 list.forEach(x=>{const e=el('div',x.folder?'fold':'note'),d=el('button','dots',ic.dots);e.tabIndex=0;e.setAttribute('role','button');d.setAttribute('aria-label','خيارات');
  d.onclick=ev=>{ev.stopPropagation();itemMenu(x)};
  if(x.folder){e.dataset.fid=x.id;fcol(x,e);const h=el('div','fh'),c=el('span'),n=el('b','fn'),k=nIn(x.id);c.textContent=ar(k)+' '+(k===1?'عنصر':'عناصر');n.textContent=(x.fav?'★ ':'')+x.name;h.append(d,c);
   if(x.ic>=1&&x.ic<=FI.length){e.classList.add('pic');const m=FM[x.ic-1],z=el('div','fz'),w=el('div','fw'),a=document.createElement('img'),b=document.createElement('img');a.alt=b.alt='';a.src=b.src=FI[x.ic-1];a.draggable=b.draggable=false;b.className='fa';
    b.style.cssText='--cx:'+m[0]+'%;--cy:'+m[1]+'%;--rx:'+m[2]+'%;--ry:'+m[3]+'%;--py:'+(m[1]+m[3]*.6)+'%;--an:'+m[4]+';--du:'+m[5]+'s;--dl:-'+(Math.random()*m[5]).toFixed(2)+'s';w.append(a,b);z.append(w);e.append(z)}
   e.append(h,n)}
  else{const h=el('div','nh'),t=el('div','nt'),m=el('small'),n=el('b'),im=el('div','np'),pic=document.createElement('img');m.dir=n.dir='auto';m.textContent=(x.fav?'★ ':'')+fmt(x.t);n.textContent=x.name;pic.alt='';t.append(m,n);h.append(d,t);im.append(pic);e.append(h,im);pend.push([x,pic])}
  const go=()=>{if(x.del)return itemMenu(x);if(x.folder){cur=x.id;filt='all';$('q').value='';library();$('lib').scrollTo(0,0)}else open(x)};
  e.onclick=()=>{if(Date.now()-dragEnd<500)return;go()};e.onkeydown=ev=>{if(ev.key==='Enter')go()};if(!x.folder&&!x.del)holdDrag(e,x);L.append(e)});
 const tok=++lt,qu=[...pend];[0,1,2].forEach(async()=>{for(let a;a=qu.shift();){try{const u=await thumb(a[0]);if(tok!==lt)return;a[1].src=u}catch(_){}}})}
function open(x){try{window.TMStats&&TMStats.seen(x)}catch(_){}commitText();endStk();b=x;i=0;sel=null;tool='hand';tools();$('lib').hidden=true;$('ed').hidden=false;$('name').value=b.name;zoom=1;b.pages.slice(0,4).forEach(p=>{if(p.img)image(p.img).catch(()=>{})});render();$('view').scrollTo(0,0)}
function close(){commitText();endStk();b=null;$('ed').hidden=true;$('lib').hidden=false;library()}
function ruled(g,bg){g.strokeStyle=g.fillStyle='#c3cede';g.lineWidth=1.5;
 for(let y=80;y<H;y+=60){if(bg==='lined'||bg==='grid'){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}if(bg==='dots')for(let a=60;a<W;a+=60)g.fillRect(a-2,y-2,4,4)}
 if(bg==='grid')for(let a=60;a<W;a+=60){g.beginPath();g.moveTo(a,0);g.lineTo(a,H);g.stroke()}}

