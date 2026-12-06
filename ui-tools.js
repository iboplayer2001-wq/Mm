// ===== أزرار الواجهة الجديدة =====
document.querySelectorAll('#chips button').forEach(e=>e.onclick=()=>{filt=e.dataset.f;cur=null;library()});
$('fback').onclick=()=>{cur=null;library()};
$('home').onclick=()=>{cur=null;filt='all';$('q').value='';$('q').hidden=true;library();$('lib').scrollTo(0,0)};
$('fab').onclick=startSheet;
$('sbtn').onclick=()=>{$('q').hidden=false;$('q').focus()};
$('q').onblur=()=>{if(!$('q').value.trim())$('q').hidden=true};
$('libmenu').onclick=()=>menuSheet('خيارات',[['نسخ احتياطي',doBackup],['استعادة من نسخة',()=>$('file').click()]]);
async function fitImage(file,scan){let m=null;
 try{m=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(_){try{m=await createImageBitmap(file)}catch(__){m=null}}
 if(!m){const u=URL.createObjectURL(file);m=new Image();m.src=u;try{await m.decode()}finally{URL.revokeObjectURL(u)}}
 const g=document.createElement('canvas');g.width=W;g.height=H;const q=g.getContext('2d',{alpha:false});q.fillStyle='#fff';q.fillRect(0,0,W,H);
 const w=m.naturalWidth||m.width,h=m.naturalHeight||m.height,k=Math.min(W/w,H/h);if(scan)q.filter='grayscale(1) contrast(1.35) brightness(1.08)';
 q.drawImage(m,(W-w*k)/2,(H-h*k)/2,w*k,h*k);q.filter='none';if(m.close)m.close();
 const blob=await new Promise(ok=>g.toBlob(ok,'image/jpeg',.85))||g.toDataURL('image/jpeg',.85);g.width=g.height=0;return blob}
async function importImages(files,label,scan){if(!files.length)return;say('جارٍ إضافة الصور…');
 try{const stamp=Date.now(),res=new Array(files.length);let nx=0,done=0;
  await Promise.all(Array.from({length:Math.min(3,files.length)},async()=>{for(;;){const k=nx++;if(k>=files.length)return;res[k]=await fitImage(files[k],scan);if(files.length>1)say('جارٍ إضافة الصور '+ar(++done)+' من '+ar(files.length))}}));
  const pages=res.map((blob,k)=>{const id='img:'+stamp+':'+k;mem[id]=blob;mem['txt:'+id]=[];return{bg:'blank',s:[],img:id}});
  if(db)await io('readwrite',o=>{let q;pages.forEach(p=>{o.put(mem[p.img],p.img);q=o.put([],'txt:'+p.img)});return q});
  const nb={id:uid(),name:label+' '+new Date().toLocaleDateString('ar-EG',{day:'numeric',month:'short'}),pages,f:cur,t:Date.now()};books.unshift(nb);store();say('');open(nb)}
 catch(_){say('تعذّر فتح الصورة.')}}
[['cam','صورة',0],['scan','مسح',1],['gal','صور',0]].forEach(([id,label,scan])=>$(id).onchange=e=>{const f=[...e.target.files];e.target.value='';importImages(f,label,scan)});
async function doBackup(){const d=JSON.parse(JSON.stringify(books));for(const n of d)for(const p of n.pages||[])if(p.img){p.data=await asData(await raw(p.img));p.words=await raw('txt:'+p.img)}
 d.push({name:'stk-library',folder:true,__stk:await Promise.all(lib.map(async it=>({...it,data:await asData(await raw('stk:'+it.id))})))});d.push({name:'stk-groups',folder:true,__grp:grp});download(URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'})),'daftari-backup.json')}
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{let d=JSON.parse(await f.text());const packs=Array.isArray(d)?d.filter(n=>n&&n.__stk):[],gps=Array.isArray(d)?d.filter(n=>n&&n.__grp):[];d=Array.isArray(d)?d.filter(n=>!(n&&(n.__stk||n.__grp))):d;if(!Array.isArray(d)||!d.every(n=>typeof n.name==='string'&&(n.folder||(Array.isArray(n.pages)&&n.pages.length&&n.pages.every(p=>Array.isArray(p.s))))))throw 0;
  const ids={};d.forEach(n=>{const o=n.id;n.id=uid();if(n.folder&&o)ids[o]=n.id});d.forEach(n=>{if(n.f)n.f=ids[n.f]||null});
  for(const n of d)for(const p of n.pages||[]){if(p.data){mem[p.img]=p.data;await io('readwrite',o=>o.put(p.data,p.img));delete p.data}if(p.img&&p.words){mem['txt:'+p.img]=p.words;await io('readwrite',o=>o.put(p.words,'txt:'+p.img));delete p.words}}
  for(const pk of packs)for(const it of pk.__stk){if(!it.data||!it.id)continue;let v=it.data;if(typeof v==='string'){v=await (await fetch(v)).blob()}mem['stk:'+it.id]=v;await io('readwrite',o=>o.put(v,'stk:'+it.id));delete it.data;if(!lib.some(x=>x.id===it.id))lib.push(it)}
  if(packs.length)await saveLib();if(gps.length){for(const pk of gps)for(const g0 of pk.__grp||[]){if(!g0||!g0.id||!Array.isArray(g0.it))continue;const ex=grp.find(x=>x.id===g0.id);if(ex)g0.it.forEach(r=>{if(!ex.it.some(y=>rk(y)===rk(r)))ex.it.push(r)});else grp.push(g0)}await saveGrp()}if(packs.length||gps.length)stkUI();
  books=books.concat(d);store();library();say('تمت إضافة الدفاتر من النسخة.')}catch(_){say('هذا الملف ليس نسخة احتياطية صالحة.')}};

// ===== أدوات الكتابة الجديدة + الملصقات =====
const STK0={
'تنبيه':['⚠️','☣️','☢️','🚫','❗','❓','✅','❌','⭐','📌','💡','⏰','📅','🔴','🟢','🟡'],
'وسوم':[['مهم','#dc2626'],['تحذير','#ea580c'],['جرعة','#2563eb'],['أعراض','#7c3aed'],['تشخيص','#0f766e'],['علاج','#16a34a'],['وقاية','#0891b2'],['تطعيم','#65a30d'],['فترة سحب','#b45309'],['سمّية','#be123c'],['مضاد حيوي','#0d9488'],['مسكّن','#9333ea'],['IM','#1d4ed8'],['IV','#1d4ed8'],['SC','#1d4ed8'],['PO','#1d4ed8'],['mg/kg','#475569'],['mL','#475569'],['q12h','#475569'],['q24h','#475569']]};
let stk=null,mv=null,ske=null,pz=null,ro=false,beforeRo='pen',prevTool='pen',cat='طبي وأدوات';
const mctx=document.createElement('canvas').getContext('2d'),emojiFont='"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif',badgeFont='"Noto Kufi Arabic","Noto Sans Arabic",sans-serif';
function stkHalf(k){if(k.i){const r=k.ar||1,h=k.w/2;return r>=1?[h,h/r]:[h*r,h]}if(k.e)return[k.w*.55,k.w*.55];const h=k.w*.5;mctx.font='700 '+h*.62+'px '+badgeFont;return[(mctx.measureText(k.l).width+h*.9)/2,h/2]}
const hitStk=(k,x,y)=>{const[a,c]=stkHalf(k),r=k.r||0,dx=x-k.x,dy=y-k.y,u=dx*Math.cos(r)+dy*Math.sin(r),v=-dx*Math.sin(r)+dy*Math.cos(r);return Math.abs(u)<a+12&&Math.abs(v)<c+12};
function stkDraw(g,k){g.save();g.textAlign='center';g.textBaseline='middle';g.translate(k.x,k.y);if(k.r)g.rotate(k.r);
 if(k.i){const m=getSI(k.i);if(m){const[a,c]=stkHalf(k);g.drawImage(m,-a,-c,2*a,2*c)}}
 else if(k.e){g.font=k.w+'px '+emojiFont;g.fillText(k.e,0,0)}
 else{const[a,r]=stkHalf(k),x=-a,y=-r,f=r*1.24;g.beginPath();g.moveTo(x+r,y);g.arcTo(x+2*a,y,x+2*a,y+2*r,r);g.arcTo(x+2*a,y+2*r,x,y+2*r,r);g.arcTo(x,y+2*r,x,y,r);g.arcTo(x,y,x+2*a,y,r);g.closePath();g.fillStyle=k.c;g.fill();g.fillStyle='#fff';g.font='700 '+f+'px '+badgeFont;g.fillText(k.l,0,f*.04)}
 g.restore()}
async function flat(p){const g=await sheet(p),l=document.createElement('canvas');l.width=W;l.height=H;const q=l.getContext('2d');p.s.forEach(k=>draw(q,k));g.getContext('2d').drawImage(l,0,0);return g}
async function dropAt(p,x,y){try{const g=await flat(p),d=g.getContext('2d').getImageData(Math.max(0,Math.min(W-1,x)),Math.max(0,Math.min(H-1,y)),1,1).data,v='#'+[d[0],d[1],d[2]].map(n=>n.toString(16).padStart(2,'0')).join('');tool=prevTool;pick(v);$('hint').textContent='تم اختيار اللون';setTimeout(()=>{if($('hint').textContent==='تم اختيار اللون')$('hint').textContent=''},1500)}catch(_){tool=prevTool;tools()}}
