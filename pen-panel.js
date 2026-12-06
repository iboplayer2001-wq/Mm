// ===== لوحة القلم: ضغطة مطوّلة على القلم / قلم الحبر / التأشير تفتح الحجم واللون وعمق اللون =====
(()=>{
const NAMES={pen:'القلم',brush:'قلم الحبر',hi:'التأشير'},PEN_COLORS=['#111827','#2563eb','#dc2626','#16a34a','#f97316','#facc15','#9333ea'],HI_COLORS=['#facc15','#4ade80','#f472b6','#60a5fa'];
let panel=null,owner=null;
const hexOf=()=>tool==='hi'?hiColor:penColor;
function build(){
 panel=el('div','ppanel');panel.id='penpanel';panel.hidden=true;panel.setAttribute('role','dialog');
 panel.innerHTML='<div class="pp-h"><span id="ppt"></span><span class="pp-b"><button class="pp-dp" id="ppdp" aria-label="قطّارة اللون">'+'<svg viewBox="0 0 24 24" aria-hidden="true"><path style="stroke:none" fill="currentColor" fill-opacity=".16" d="M5 19l1-3.5 8-8 2.5 2.5-8 8z"/><path d="M14 5l5 5M5 19l1-3.5 8-8 2.5 2.5-8 8zM16 4l1.5-1.5a2 2 0 013 3L19 7"/></svg></button><button class="pp-x" aria-label="إغلاق">✕</button></span></div>'
  +'<div class="pp-prev"><svg viewBox="0 0 280 64" preserveAspectRatio="none" aria-hidden="true"><path id="ppv" d="M14 44C46 6 72 6 100 34S168 58 204 24S250 14 268 30"/></svg></div>'
  +'<label class="pp-row"><span>الحجم</span><input type="range" id="psize" min="1" max="20" step="1" aria-label="الحجم"><output id="psizev"></output></label>'
  +'<div class="pp-row col"><span>اللون</span><div class="pp-cols" id="pcols"></div></div>'
  +'<label class="pp-row"><span>عمق اللون</span><input type="range" id="pdepth" min="10" max="100" step="1" aria-label="عمق اللون"><output id="pdepthv"></output></label>';
 document.body.append(panel);
 panel.querySelector('.pp-x').onclick=close;panel.querySelector('#ppdp').onclick=()=>{close();$('dp').click()};
 const sz=panel.querySelector('#psize'),dp=panel.querySelector('#pdepth');
 sz.oninput=()=>{$('size').value=sz.value;tools();sync()};
 dp.oninput=()=>{depth[tool]=dp.value/100;sync()};
 const cu=document.createElement('input');cu.type='color';cu.id='pcustom';cu.setAttribute('aria-label','لون آخر');cu.oninput=()=>{pick(cu.value);sync()};panel.querySelector('#pcols').append(cu);
 // clicks inside never reach the page
 panel.addEventListener('pointerdown',e=>e.stopPropagation());
}
function fillColors(){const box=panel.querySelector('#pcols'),cu=panel.querySelector('#pcustom');[...box.querySelectorAll('.sw')].forEach(x=>x.remove());
 (tool==='hi'?HI_COLORS:PEN_COLORS).forEach(v=>{const b=el('button','sw');b.style.background=b.dataset.c=v;b.setAttribute('aria-label','لون '+v);b.onclick=()=>{pick(v);sync()};box.insertBefore(b,cu)})}
function sync(){if(!panel)return;const c=hexOf(),d=depth[tool],z=+$('size').value;
 panel.style.setProperty('--pc',c);
 const sz=panel.querySelector('#psize'),dp=panel.querySelector('#pdepth');sz.value=z;dp.value=Math.round(d*100);
 panel.querySelector('#psizev').textContent=z;panel.querySelector('#pdepthv').textContent=Math.round(d*100)+'%';
 const v=panel.querySelector('#ppv');v.style.strokeWidth=Math.max(1.2,z*(tool==='hi'?3.2:tool==='brush'?.95:.7));v.style.strokeOpacity=d;
 panel.querySelector('#pcustom').value=/^#[0-9a-f]{6}$/i.test(c)?c:'#111827';
 panel.querySelectorAll('.sw').forEach(x=>x.setAttribute('aria-pressed',x.dataset.c.toLowerCase()===String(c).toLowerCase()));
 document.querySelectorAll('.ib[data-t]').forEach(b=>{const k=b.dataset.t;if(depth[k]!==undefined){if(depth[k]!==(k==='hi'?.35:1))b.dataset.d=1;else delete b.dataset.d}})}
function open(btn,r){if(!panel)build();owner=btn;
 panel.querySelector('#ppt').textContent=NAMES[btn.dataset.t];fillColors();sync();panel.hidden=false;
 // place under the pressed button, keep inside the screen, caret points at the button
 const pw=panel.offsetWidth,vw=document.documentElement.clientWidth,cx=r.left+r.width/2;
 const left=Math.max(10,Math.min(vw-pw-10,cx-pw/2));
 panel.style.left=left+'px';panel.style.top=(r.bottom+12)+'px';const ax=Math.max(22,Math.min(pw-22,cx-left));panel.style.setProperty('--ax',ax+'px');panel.style.setProperty('--ox',ax+'px');
 panel.style.animation='none';void panel.offsetWidth;panel.style.animation='';}
function close(){if(panel)panel.hidden=true;owner=null}
document.addEventListener('pointerdown',e=>{if(!panel||panel.hidden)return;if(!e.target.closest('#penpanel'))close()},true);
addEventListener('keydown',e=>{if(e.key==='Escape')close()});addEventListener('resize',close);
// switching tool or leaving the editor closes it
const tsel='.ib[data-t]';
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest(tsel);if(lpFired&&b&&!lpBusy){lpFired=false;e.stopImmediatePropagation();e.preventDefault();return}if(panel&&!panel.hidden&&b&&b!==owner)close()},true);
// long press
let lpT=0,lpFired=false,lpBusy=false,lpX=0,lpY=0,lpR=null;
document.querySelectorAll('.ib[data-t="pen"],.ib[data-t="brush"],.ib[data-t="hi"]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{if(e.button)return;lpFired=false;lpX=e.clientX;lpY=e.clientY;lpR=b.getBoundingClientRect();clearTimeout(lpT);
  lpT=setTimeout(()=>{lpBusy=true;b.click();lpBusy=false;lpFired=true;try{navigator.vibrate&&navigator.vibrate(14)}catch(_){}open(b,lpR);setTimeout(()=>{lpFired=false},1200)},430)});
 b.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-lpX,e.clientY-lpY)>10)clearTimeout(lpT)});
 ['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,()=>clearTimeout(lpT)));
 b.addEventListener('contextmenu',e=>e.preventDefault())});
// the first tap on a tool shows how to reach the panel (once)
let told=false;try{told=localStorage.getItem('tm-pp-hint')==='1'}catch(_){}
document.querySelectorAll('.ib[data-t="pen"]').forEach(b=>b.addEventListener('click',()=>{if(told||lpFired||lpBusy)return;told=true;try{localStorage.setItem('tm-pp-hint','1')}catch(_){}setTimeout(()=>{const t='نصيحة: اضغط مطوّلاً على القلم لتغيير الحجم واللون وعمق اللون';$('hint').textContent=t;setTimeout(()=>{if($('hint').textContent===t)$('hint').textContent=''},4500)},50)}));
window.TMpen={close};
})();

