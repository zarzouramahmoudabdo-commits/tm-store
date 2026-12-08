(()=>{
  const g=document.createElement('div');
  g.style.cssText='position:fixed;inset:0;z-index:99;background:#111418;padding:24px;display:flex;flex-direction:column;justify-content:center;max-width:560px;margin:auto';
  g.innerHTML='<h1>🔐 دخول الأدمن</h1><input id="em" type="email" dir="ltr" placeholder="الإيميل"><input id="pw" type="password" dir="ltr" placeholder="الباسورد"><button class="main" id="lg">دخول</button><p class="muted" id="ge"></p><p class="muted"><a href="./" style="color:#ffb300">رجوع للصفحة العامة</a></p>';
  document.body.appendChild(g);
  const go=()=>g.remove();
  if(sess)(sess.exp>Date.now()+60000?Promise.resolve():refresh()).then(go).catch(()=>{});
  g.querySelector('#lg').onclick=async()=>{
    try{await login(g.querySelector('#em').value.trim(),g.querySelector('#pw').value);go();}
    catch{g.querySelector('#ge').textContent='الإيميل أو الباسورد غلط';}
  };
})();

const baseSettings2=renderSettings;
renderSettings=function(){
  baseSettings2();
  $('#view').insertAdjacentHTML('afterbegin','<button class="main" id="pub">📢 انشر الأسعار للعملاء</button><p class="muted">احفظ الأسعار الأول وبعدين انشرها.</p>');
  $('#view').insertAdjacentHTML('beforeend','<button class="del" id="lo">تسجيل خروج</button>');
  $('#pub').onclick=async()=>{try{
    await sb('/rest/v1/settings?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:1,tiers:db.tiers,subs:db.subs})},true);
    alert('اتنشرت ✅');
  }catch(e){alert('فشل النشر: '+e.message);}};
  $('#lo').onclick=logout;
};

let reqs=[];
const loadReqs=async()=>{reqs=await sb('/rest/v1/requests?select=*&order=created_at.desc',{},true);};
function reqCard(name){
  const r=reqs.find(x=>x.name===name)||{};
  return `<div class="card" data-n="${esc(name)}"><b>${esc(name)}</b>
    <input class="ph" dir="ltr" inputmode="tel" placeholder="رقم التليفون" value="${esc(r.phone||'')}">
    <select class="st">${Object.entries(ST).map(([k,l])=>`<option value="${k}"${(r.status||'review')===k?' selected':''}>${esc(l)}</option>`).join('')}</select>
    <button class="main sv">حفظ</button></div>`;
}
async function renderReq(){
  const v=$('#view');v.innerHTML='<p class="muted">جاري التحميل...</p>';
  try{await loadReqs();}catch(e){v.innerHTML='<p class="muted">فشل التحميل: '+esc(e.message)+'</p>';return;}
  const names=people().map(p=>p.name);
  v.innerHTML=`<input id="rq" placeholder="ابحث بالاسم">${names.map(reqCard).join('')||'<p class="muted">القائمة الرئيسية فاضية</p>'}`;
  $('#rq').oninput=e=>v.querySelectorAll('.card[data-n]').forEach(c=>c.style.display=c.dataset.n.includes(e.target.value.trim())?'':'none');
  v.querySelectorAll('.sv').forEach(b=>b.onclick=async()=>{
    const c=b.closest('.card'),name=c.dataset.n,phone=normPhone(c.querySelector('.ph').value),status=c.querySelector('.st').value;
    if(phone.length<8)return alert('اكتب رقم التليفون صح');
    const old=reqs.find(x=>x.name===name);
    try{
      if(old)await sb('/rest/v1/requests?id=eq.'+old.id,{method:'PATCH',body:JSON.stringify({phone,status})},true);
      else await sb('/rest/v1/requests',{method:'POST',body:JSON.stringify({name,phone,status})},true);
      await loadReqs();alert('اتحفظ ✅');
    }catch(e){alert('فشل: '+e.message);}
  });
}
const baseRender=render;
render=function(){
  if(tab==='req'&&!person){
    document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
    return renderReq();
  }
  baseRender();
};
