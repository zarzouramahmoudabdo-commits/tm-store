const KEY='tmstore-v1';
const DEF={tiers:[[25000,60],[50000,120],[130000,325],[250000,660]],
subs:[[10000,'20 جنيه'],[25000,'ازدهار أول / برايم'],[75000,'ازدهار تاني'],[125000,'ازدهار تالت']],log:[]};
let db=JSON.parse(localStorage.getItem(KEY)||'null')||structuredClone(DEF);
let tab='add',person=null,q='';
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const n=x=>Number(x).toLocaleString('en-US');
const num=s=>Number(String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,\s]/g,''));

// أحسن تقسيمة للعروض: أكبر عدد شدات، ولو متساويين نستهلك شعبية أقل
function price(pop,tiers){
  const g=(a,b)=>b?g(b,a%b):a, step=tiers.reduce((s,t)=>g(s,t[0]),0);
  if(!step) return {uc:0,used:0};
  const max=Math.floor(pop/step), best=[{uc:0,used:0}];
  for(let i=1;i<=max;i++){
    let b=best[i-1];
    for(const [p,uc] of tiers){const k=p/step;
      if(k<=i){const c={uc:best[i-k].uc+uc,used:best[i-k].used+p};
        if(c.uc>b.uc||(c.uc===b.uc&&c.used<b.used))b=c;}}
    best[i]=b;
  }
  return best[max];
}
function people(){
  const m=new Map();
  for(const e of db.log){
    const p=m.get(e.name)||{name:e.name,got:0,done:0,uc:0,items:[]};
    if(e.type==='in'){ if(e.ok) p.got+=e.pop; } else { p.done+=e.pop; p.uc+=e.uc||0; }
    p.items.push(e); m.set(e.name,p);
  }
  return [...m.values()].map(p=>({...p,open:p.got-p.done})).sort((a,b)=>b.open-a.open);
}
const $=s=>document.querySelector(s);
function render(){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
  const all=people();
  if(person) return renderPerson(all.find(p=>p.name===person));
  if(tab==='add'){
    const got=all.reduce((s,p)=>s+p.got,0), open=all.reduce((s,p)=>s+p.open,0);
    const due=all.reduce((s,p)=>s+price(p.open,db.tiers).uc,0);
    $('#view').innerHTML=`<div class="grid">
      <div class="card">إجمالي المستلم<div class="big">${n(got)}</div></div>
      <div class="card">لسه متحاسبش<div class="big">${n(open)}</div></div></div>
      <div class="card">المطلوب تدفعه (لو الكل أخد شدات)<div class="big">${n(due)} شدة</div></div>
      <h3>استلام شعبية</h3>
      <input id="name" list="names" placeholder="اسم الشخص أو الـ ID" autocomplete="off">
      <datalist id="names">${all.map(p=>`<option value="${esc(p.name)}">`).join('')}</datalist>
      <input id="pop" inputmode="numeric" placeholder="كمية الشعبية (مثلاً 25000)">
      <label class="chk"><input type="checkbox" id="ok"> صوّر من أول اللوبي</label>
      <button class="main" id="addBtn">سجّل</button>`;
    $('#addBtn').onclick=()=>{
      const name=$('#name').value.trim(), pop=num($('#pop').value), ok=$('#ok').checked;
      if(!name||!Number.isInteger(pop)||pop<=0) return alert('اكتب الاسم والكمية صح');
      if(!ok&&!confirm('مصورش من أول اللوبي: هتتسجل ومش هتتحسب. تمام؟')) return;
      db.log.push({id:Date.now(),type:'in',name,pop,ok,date:Date.now()});save();render();
      alert('اتسجلت ✅');
    };
  } else if(tab==='people'){
    $('#view').innerHTML=`<input id="q" placeholder="ابحث بالاسم" value="${esc(q)}"><div id="list"></div>`;
    const list=()=>{
      const f=all.filter(p=>p.name.includes(q));
      $('#list').innerHTML=f.map(p=>`<div class="card row" data-i="${all.indexOf(p)}"><div><b>${esc(p.name)}</b>
        <div class="muted">استلمت منه ${n(p.got)}</div></div><div>ليه: <span class="big">${n(p.open)}</span></div></div>`).join('')||'<p class="muted">مفيش حد</p>';
      document.querySelectorAll('[data-i]').forEach(c=>c.onclick=()=>{person=all[c.dataset.i].name;render();});
    };
    $('#q').oninput=e=>{q=e.target.value.trim();list();};list();
  } else renderSettings();
}
function settle(name,pop,uc,label){
  if(!confirm(`تأكيد: دفعت لـ ${name} ${label} مقابل ${n(pop)} شعبية؟`)) return;
  db.log.push({id:Date.now(),type:'out',name,pop,uc,label,date:Date.now()});save();render();
}
function renderPerson(p){
  if(!p){person=null;return render();}
  const r=price(p.open,db.tiers);
  $('#view').innerHTML=`<button id="back">رجوع</button><h3>${esc(p.name)}</h3>
    <div class="card">رصيده اللي متحاسبش<div class="big">${n(p.open)} شعبية</div>
      <div class="muted">استلمت ${n(p.got)} — اتحاسب على ${n(p.done)} — أخد ${n(p.uc)} شدة</div></div>
    ${r.uc?`<button class="main" id="payUc">ادفع ${n(r.uc)} شدة (مقابل ${n(r.used)})</button>`:'<p class="muted">الرصيد لسه موصلش لأقل عرض شدات</p>'}
    ${db.subs.map((s,i)=>p.open>=s[0]?`<button class="main" data-s="${i}">${esc(s[1])} (مقابل ${n(s[0])})</button>`:'').join('')}
    <h3>السجل</h3>${[...p.items].reverse().map(e=>`<div class="card row"><div>
      ${e.type==='in'?`استلام ${n(e.pop)} ${e.ok?'':'❌ مش محسوبة'}`:`✅ دفعت ${esc(e.label)} مقابل ${n(e.pop)}`}
      <div class="muted">${new Date(e.date).toLocaleString('ar-EG')}</div></div>
      <button class="del" data-d="${p.items.indexOf(e)}">مسح</button></div>`).join('')}`;
  $('#back').onclick=()=>{person=null;render();};
  if(r.uc) $('#payUc').onclick=()=>settle(p.name,r.used,r.uc,n(r.uc)+' شدة');
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const s=db.subs[b.dataset.s];settle(p.name,s[0],0,s[1]);});
  document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{
    if(!confirm('تمسح العملية دي؟'))return;
    db.log.splice(db.log.indexOf(p.items[b.dataset.d]),1);save();render();});
}
function renderSettings(){
  const rows=(a,k)=>a.map((t,i)=>`<div class="grid"><input data-k="${k}" data-i="${i}" data-j="0" value="${t[0]}" inputmode="numeric">
    <input data-k="${k}" data-i="${i}" data-j="1" value="${esc(t[1])}"></div>`).join('');
  $('#view').innerHTML=`<h3>أسعار الشدات (شعبية / شدة)</h3>${rows(db.tiers,'tiers')}
    <h3>الجنيه والاشتراكات (شعبية / المكافأة)</h3>${rows(db.subs,'subs')}
    <button class="main" id="sp">احفظ الأسعار</button>
    <h3>نسخة احتياطية</h3><button class="main" id="ex">نزّل نسخة</button>
    <p class="muted">استرجاع نسخة:</p><input type="file" id="im" accept=".json">`;
  $('#sp').onclick=()=>{
    const c=structuredClone({tiers:db.tiers,subs:db.subs});
    for(const el of document.querySelectorAll('[data-k]')){
      const {k,i,j}=el.dataset, text=k==='subs'&&j==='1', v=text?el.value.trim():num(el.value);
      if(text?!v:!(Number.isInteger(v)&&v>0&&(j==='1'||v%1000===0))) return alert('في قيمة غلط (الشعبية لازم بالآلاف)');
      c[k][i][j]=v;
    }
    Object.assign(db,c);save();alert('اتحفظت ✅');
  };
  $('#ex').onclick=()=>{const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));
    a.download='tm-store-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();};
  $('#im').onchange=async e=>{try{
    const d=JSON.parse(await e.target.files[0].text());
    if(![d.log,d.tiers,d.subs].every(Array.isArray)) throw 0;
    if(confirm('هتستبدل البيانات الحالية. تمام؟')){db=d;save();render();}
  }catch{alert('الملف مش صح');}};
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;person=null;render();});
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
render();

// نسخة احتياطية بالنسخ واللصق (تنزيل الملفات مش شغال جوه الـ APK)
const baseSettings=renderSettings;
renderSettings=function(){
  baseSettings();
  $('#view').insertAdjacentHTML('beforeend',`<button class="main" id="cp">انسخ النسخة الاحتياطية</button>
    <textarea id="tx" rows="4" style="width:100%;margin-top:8px" placeholder="الصق النسخة هنا للاسترجاع"></textarea>
    <button class="main" id="rs">استرجع من النص</button>`);
  $('#cp').onclick=async()=>{const t=JSON.stringify(db);
    try{await navigator.clipboard.writeText(t);alert('اتنسخت ✅ ابعتها لنفسك على واتساب');}
    catch{$('#tx').value=t;$('#tx').select();alert('انسخ النص اللي في المربع');}};
  $('#rs').onclick=()=>{try{
    const d=JSON.parse($('#tx').value);
    if(![d.log,d.tiers,d.subs].every(Array.isArray)) throw 0;
    if(confirm('هتستبدل البيانات الحالية. تمام؟')){db=d;save();render();}
  }catch{alert('النص مش صح');}};
};
// ===== قفل برقم سري + نسيت كلمة السر =====
const LK='tmstore-lock';
const getLock=()=>{try{return JSON.parse(localStorage.getItem(LK)||'null')}catch{return null}};
const setLock=o=>localStorage.setItem(LK,JSON.stringify(o));
const okEmail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e), okPin=p=>/^\d{4,8}$/.test(p);
function showLock(){
  const L=getLock(); if(!L||document.getElementById('lock')) return;
  const d=document.createElement('div'); d.id='lock';
  d.style.cssText='position:fixed;inset:0;background:#111418;z-index:99;padding:70px 20px;text-align:center';
  d.innerHTML=`<h1>🔒 TM Store</h1><input id="lp" type="password" inputmode="numeric" placeholder="الرقم السري" style="text-align:center;margin-top:20px">
    <button class="main" id="lg">دخول</button><button id="fg" style="margin-top:14px;width:100%">نسيت كلمة السر</button>`;
  document.body.append(d);
  const go=()=>{ if($('#lp').value===L.pin) d.remove(); else {alert('الرقم السري غلط'); $('#lp').value='';} };
  $('#lg').onclick=go; $('#lp').onkeydown=e=>{if(e.key==='Enter')go();};
  $('#fg').onclick=()=>{
    if(!confirm('هنفتح الإيميل برسالة فيها الرقم السري، وانت تدوس إرسال. تمام؟')) return;
    const a=document.createElement('a');
    a.href='mailto:'+L.email+'?subject='+encodeURIComponent('الرقم السري لـ TM Store')+'&body='+encodeURIComponent('الرقم السري: '+L.pin);
    document.body.append(a); a.click(); a.remove();
  };
}
const prevSettings=renderSettings;
renderSettings=function(){
  prevSettings();
  const L=getLock(), v=$('#view');
  if(!L){
    v.insertAdjacentHTML('beforeend',`<h3>🔒 تفعيل القفل</h3>
      <input id="lm" type="email" dir="ltr" placeholder="الإيميل (Gmail) اللي يوصله الرقم لو نسيته">
      <input id="n1" type="password" inputmode="numeric" placeholder="الرقم السري (4 إلى 8 أرقام)">
      <input id="n2" type="password" inputmode="numeric" placeholder="أكّد الرقم السري">
      <button class="main" id="ls">فعّل القفل</button>`);
    $('#ls').onclick=()=>{
      const email=$('#lm').value.trim(), a=$('#n1').value.trim(), b=$('#n2').value.trim();
      if(!okEmail(email)) return alert('الإيميل مش صح');
      if(!okPin(a)) return alert('الرقم السري لازم 4 إلى 8 أرقام');
      if(a!==b) return alert('الرقمين مش متطابقين');
      setLock({email,pin:a}); alert('اتفعّل ✅'); renderSettings();
    };
    return;
  }
  v.insertAdjacentHTML('beforeend',`<h3>🔒 تغيير الرقم السري</h3>
    <input id="o" type="password" inputmode="numeric" placeholder="الرقم الحالي">
    <input id="n1" type="password" inputmode="numeric" placeholder="الرقم الجديد">
    <input id="n2" type="password" inputmode="numeric" placeholder="أكّد الرقم الجديد">
    <button class="main" id="cp2">غيّر الرقم</button>
    <h3>📧 إيميل الاسترجاع</h3>
    <input id="lm" type="email" dir="ltr" value="${esc(L.email)}">
    <input id="o2" type="password" inputmode="numeric" placeholder="الرقم الحالي للتأكيد">
    <button class="main" id="ce">غيّر الإيميل</button>
    <button id="lo" style="width:100%;margin-top:14px">شيل القفل</button>`);
  const chk=id=>{ if($(id).value.trim()!==L.pin){alert('الرقم الحالي غلط');return false;} return true; };
  $('#cp2').onclick=()=>{
    if(!chk('#o')) return;
    const a=$('#n1').value.trim(), b=$('#n2').value.trim();
    if(!okPin(a)) return alert('الرقم الجديد لازم 4 إلى 8 أرقام');
    if(a!==b) return alert('الرقمين مش متطابقين');
    setLock({...L,pin:a}); alert('اتغيّر ✅'); renderSettings();
  };
  $('#ce').onclick=()=>{
    if(!chk('#o2')) return;
    const email=$('#lm').value.trim(); if(!okEmail(email)) return alert('الإيميل مش صح');
    setLock({...L,email}); alert('اتغيّر ✅'); renderSettings();
  };
  $('#lo').onclick=()=>{
    const p=prompt('اكتب الرقم السري الحالي عشان تشيل القفل');
    if(p===null) return; if(p.trim()!==L.pin) return alert('الرقم غلط');
    localStorage.removeItem(LK); renderSettings();
  };
};
showLock();
