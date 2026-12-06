/* v53: بداية الصفحة تتبع ارتفاع الأشرطة الفعلي (الكبسولات + لوحة الملصقات/الأشكال/الخيارات) فلا تغطي النص */
(()=>{const tb=document.getElementById('tb'),ed=document.getElementById('ed');if(!tb||!ed||!window.ResizeObserver)return;
 let raf=0;const set=()=>{raf=0;const h=Math.ceil(tb.getBoundingClientRect().height);if(h>0)ed.style.setProperty('--tbh',h+'px')};
 new ResizeObserver(()=>{if(!raf)raf=requestAnimationFrame(set)}).observe(tb);set()})();
/* v54: الأشرطة تختفي تلقائياً أثناء الكتابة بالقلم وعند تمرير المستند للأسفل، وتعود بعد توقف الكتابة أو بالتمرير للأعلى أو بلمس المقبض الصغير */
(()=>{const ed=$('ed'),v=$('view'),KEY='tm_autohide',DRAW=['pen','brush','hi','er','shp'],down=new Set();let on=true,timer=0,by='',ly=0,touched=0;
 try{on=localStorage.getItem(KEY)!=='0'}catch(_){}
 const hid=()=>ed.classList.contains('focus'),hide=w=>{if(!on||ed.hidden||hid()&&by===w)return;by=w;ed.classList.add('focus')},show=()=>{clearTimeout(timer);by='';ed.classList.remove('focus')};
 v.addEventListener('pointerdown',e=>{touched=Date.now();down.add(e.pointerId);if(on&&DRAW.includes(tool)&&e.target.closest('#pages')){clearTimeout(timer);hide('draw')}},true);
 const up=e=>{touched=Date.now();down.delete(e.pointerId);if(by==='draw'&&hid()&&!down.size){clearTimeout(timer);timer=setTimeout(()=>{if(!down.size)show()},2500)}};
 v.addEventListener('pointerup',up,true);v.addEventListener('pointercancel',up,true);v.addEventListener('wheel',()=>{touched=Date.now()},{passive:true});
 // التمرير: يُخفي فقط إن كان بيد المستخدم (لا عند أزرار التنقل بين الصفحات)
 v.addEventListener('scroll',()=>{const y=v.scrollTop,d=y-ly;ly=y;if(!on||Math.abs(d)<8||by==='draw'&&hid())return;if(Date.now()-touched>1500)return;if(d>0&&y>60)hide('scroll');else if(d<0&&by==='scroll')show()},{passive:true});
 $('peek').onclick=show;
 new MutationObserver(show).observe(ed,{attributes:true,attributeFilter:['hidden']});
 const sw=$('autoHide');if(sw){sw.setAttribute('aria-pressed',on);sw.onclick=()=>{on=!on;sw.setAttribute('aria-pressed',on);try{localStorage.setItem(KEY,on?'1':'0')}catch(_){}if(!on)show()}}})();
