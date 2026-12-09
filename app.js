/* ===== НАЛАШТУВАННЯ (можна змінювати) ===== */
const WEEKDAY=[16,19];   // будні: початок запису з 16:00 до 19:00 (до 20:00)
const WEEKEND=[9,20];    // вихідні: будь-який час, з 09:00 до 20:00
const DAYS_AHEAD=90;     // на скільки днів уперед можна записатися
const PHONE_TXT='+380 66 155 78 31';
/* ========================================= */

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const MON=['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
const today=new Date(); today.setHours(0,0,0,0);
const max=new Date(+today+DAYS_AHEAD*864e5);
let view=new Date(today.getFullYear(),today.getMonth(),1), pick=null, hour=null, sending=false;

/* --- сторінки --- */
function route(){
  const id=location.hash.slice(1)||'home', v=document.getElementById(id)&&document.getElementById(id).classList.contains('view')?id:'home';
  $$('.view').forEach(s=>s.hidden=s.id!==v);
  $('#lb').hidden=true; document.body.style.overflow='';
  scrollTo(0,0);
}
addEventListener('hashchange',route); route();

/* --- календар --- */
const isWE=d=>d.getDay()===0||d.getDay()===6;
function cal(){
  const y=view.getFullYear(), m=view.getMonth();
  $('#calT').textContent=MON[m]+' '+y;
  let h='<i></i>'.repeat((view.getDay()+6)%7);
  for(let d=1,n=new Date(y,m+1,0).getDate();d<=n;d++){
    const dt=new Date(y,m,d), off=dt<today||dt>max;
    h+=`<button type="button" data-d="${+dt}" class="${pick&&+dt==+pick?'sel ':''}${+dt==+today?'today ':''}${isWE(dt)?'we':''}"${off?' disabled':''}>${d}</button>`;
  }
  $('#calG').innerHTML=h;
  $('#prev').disabled=view<=new Date(today.getFullYear(),today.getMonth(),1);
  $('#next').disabled=new Date(y,m+1,1)>max;
}
$('#prev').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()-1,1);cal()};
$('#next').onclick=()=>{view=new Date(view.getFullYear(),view.getMonth()+1,1);cal()};
$('#calG').onclick=e=>{
  const b=e.target.closest('button[data-d]'); if(!b)return;
  pick=new Date(+b.dataset.d); hour=null; cal(); slots(); check();
};
function slots(){
  const we=isWE(pick), [a,b]=we?WEEKEND:WEEKDAY, now=new Date();
  let h='';
  for(let i=a;i<=b;i++){
    const past=+pick==+today&&i<=now.getHours();
    h+=`<button type="button" data-h="${i}" class="${hour===i?'sel':''}"${past?' disabled':''}>${String(i).padStart(2,'0')}:00</button>`;
  }
  $('#slots').innerHTML=`<p class="hint">${we?'Вихідний — можна обрати будь-який час.':'У будні запис з 16:00 до 20:00.'}</p><div class="chips">${h}</div>`;
}
$('#slots').onclick=e=>{
  const b=e.target.closest('button[data-h]'); if(!b)return;
  hour=+b.dataset.h; slots(); check();
};
cal();

/* --- контакти --- */
const digits=()=>{
  let d=$('#contact').value.replace(/\D/g,'');
  if(d.startsWith('380'))d=d.slice(3); if(d.startsWith('0'))d=d.slice(1);
  return d.slice(0,9);
};
const RULES={
  'Телефон':{ph:'+380 __ ___ __ __',ok:()=>digits().length===9,err:'Введіть повний номер: після +380 має бути 9 цифр.'},
  'Telegram':{ph:'@username',ok:v=>/^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v),err:'Нікнейм Telegram: 5–32 символи, латиниця, цифри або _.'},
  'Instagram':{ph:'@username',ok:v=>/^@?[A-Za-z0-9._]{1,30}$/.test(v),err:'Нікнейм Instagram: до 30 символів, латиниця, цифри, крапка або _.'}
};
const kind=()=>{const r=$('input[name="Контакт через"]:checked');return r&&r.value};
$$('input[name="Контакт через"]').forEach(r=>r.onchange=()=>{
  const c=$('#contact'), k=RULES[r.value];
  c.disabled=false; c.value=r.value==='Телефон'?'+380 ':''; c.placeholder=k.ph;
  c.inputMode=r.value==='Телефон'?'tel':'text'; c.type=r.value==='Телефон'?'tel':'text';
  $('#cErr').textContent=''; c.focus(); check();
});
$('#contact').oninput=()=>{
  const c=$('#contact');
  if(kind()==='Телефон'){
    const d=digits(), p=[d.slice(0,2),d.slice(2,5),d.slice(5,7),d.slice(7,9)].filter(Boolean).join(' ');
    c.value='+380 '+p;
  }
  check(true);
};
const contactOk=()=>{const k=kind();return !!k&&RULES[k].ok($('#contact').value.trim())};

/* --- референс (стискаємо фото, щоб лист точно дійшов) --- */
$('#file').onchange=async e=>{
  const inp=e.target, f=inp.files[0];
  if(!f)return clearFile();
  let out=f;
  try{
    const bm=await createImageBitmap(f), k=Math.min(1,1600/Math.max(bm.width,bm.height));
    const c=document.createElement('canvas'); c.width=Math.round(bm.width*k); c.height=Math.round(bm.height*k);
    c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));
    out=new File([blob],'reference.jpg',{type:'image/jpeg'});
    const dt=new DataTransfer(); dt.items.add(out); inp.files=dt.files;
  }catch(_){ if(f.size>8e6){clearFile();$('#msg').textContent='Фото завелике. Оберіть інше або надішліть референс в Instagram.';return} }
  $('#msg').textContent='';
  $('#pv img').src=URL.createObjectURL(out); $('#pv').hidden=false; $('#drop').hidden=true; $('#gFile').classList.add('ok');
};
function clearFile(){$('#file').value='';$('#pv').hidden=true;$('#drop').hidden=false;$('#gFile').classList.remove('ok')}
$('#rm').onclick=clearFile;

/* --- перевірка форми --- */
function check(typing){
  const dOk=!!pick&&hour!==null, cOk=contactOk(), k=kind(), v=$('#contact').value.trim();
  $('#gDate').classList.toggle('ok',dOk);
  $('#gContact').classList.toggle('ok',cOk);
  $('#cErr').textContent=(typing&&k&&v&&!cOk&&(k!=='Телефон'||digits().length>=9))?RULES[k].err:'';
  $('#send').disabled=!(dOk&&cOk)||sending;
  if(dOk){
    $('#vDate').value=pick.toLocaleDateString('uk-UA',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    $('#vTime').value=String(hour).padStart(2,'0')+':00';
  }
}

/* --- відправка --- */
$('#f').onsubmit=e=>{
  if($('#send').disabled){e.preventDefault();return}
  const c=$('#contact'); if(kind()!=='Телефон'&&!c.value.trim().startsWith('@'))c.value='@'+c.value.trim();
  $('#vNext').value=new URL('ok.html',location.href).href;
  $('#file').disabled=!$('#file').files.length;
  sending=true; $('#msg').textContent=''; $('#send').disabled=true; $('#send').textContent='Надсилаємо…';
};
$('#sink').onload=()=>{
  if(!sending)return;
  let ok=false;
  try{ok=$('#sink').contentWindow.location.pathname.endsWith('ok.html')}catch(_){}
  sending=false; $('#send').textContent='Відправити заявку'; $('#file').disabled=false;
  if(ok){
    $('#f').reset(); clearFile(); pick=null; hour=null; cal();
    $('#slots').innerHTML='<p class="hint">Спочатку оберіть дату — потім з’явиться вільний час.</p>';
    $('#contact').disabled=true; $('#contact').placeholder='Спочатку оберіть спосіб зв’язку';
    check(); location.hash='#done';
  }else{
    $('#msg').textContent='Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте: '+PHONE_TXT;
    check();
  }
};

/* --- галереї --- */
let L=[],li=0;
function gal(id,list,alt){
  const g=$('#'+id+'-g');
  g.innerHTML=list.map((p,i)=>`<button type="button" data-i="${i}"><img src="${p.t}" width="${p.w}" height="${p.h}" loading="lazy" alt="${alt} ${i+1}"></button>`).join('');
  g.onclick=e=>{const b=e.target.closest('button');if(!b)return;L=list;li=+b.dataset.i;lb();$('#lb').hidden=false;document.body.style.overflow='hidden'};
}
const lb=()=>{$('#lbImg').src=L[li].f};
const step=n=>{li=(li+n+L.length)%L.length;lb()};
const closeLb=()=>{$('#lb').hidden=true;document.body.style.overflow=''};
gal('works',GALLERY.works,'Тату-робота'); gal('ideas',GALLERY.ideas,'Ідея для тату');
$('#lbX').onclick=closeLb; $('#lbP').onclick=()=>step(-1); $('#lbN').onclick=()=>step(1);
$('#lb').onclick=e=>{if(e.target.id==='lb')closeLb()};
let x0=0;
$('#lb').ontouchstart=e=>x0=e.touches[0].clientX;
$('#lb').ontouchend=e=>{const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)step(d<0?1:-1)};
addEventListener('keydown',e=>{
  if($('#lb').hidden)return;
  if(e.key==='Escape')closeLb(); if(e.key==='ArrowLeft')step(-1); if(e.key==='ArrowRight')step(1);
});
