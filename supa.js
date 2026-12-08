const SB_URL='https://xcwzzwwyeafzesewivwo.supabase.co',SB_KEY='sb_publishable_-xSFv3uJO7lvQDMsIkNLog_nSN7ENCQ',SB_SK='tm-sess';
const ST={review:'تتم المراجعة',reviewed:'تمت المراجعة وبانتظار التسليم',delivered:'تم التسليم',not_delivered:'لم يتم التسليم (لم يتم التصوير من اللوبي)'};
let sess=JSON.parse(localStorage.getItem(SB_SK)||'null');
const normPhone=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');
function setSess(d){sess={access_token:d.access_token,refresh_token:d.refresh_token,exp:Date.now()+d.expires_in*1000};localStorage.setItem(SB_SK,JSON.stringify(sess));}
async function tokenCall(grant,body){
  const r=await fetch(SB_URL+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json();if(!r.ok)throw new Error(d.msg||d.error_description||'error');setSess(d);
}
const login=(email,password)=>tokenCall('password',{email,password});
async function refresh(){try{await tokenCall('refresh_token',{refresh_token:sess.refresh_token});}catch(e){sess=null;localStorage.removeItem(SB_SK);throw e;}}
const logout=()=>{sess=null;localStorage.removeItem(SB_SK);location.reload();};
async function sb(path,opt={},auth=false){
  if(auth&&sess&&sess.exp-Date.now()<60000)await refresh();
  const h={apikey:SB_KEY,'Content-Type':'application/json',...(opt.headers||{})};
  if(auth&&sess)h.Authorization='Bearer '+sess.access_token;
  const r=await fetch(SB_URL+path,{...opt,headers:h});
  const t=await r.text();if(!r.ok)throw new Error(t||r.status);
  return t?JSON.parse(t):null;
}
