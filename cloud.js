/* Optional cloud snapshot; no guest data is uploaded until the user explicitly confirms.
   Credentials and tokens are kept in memory only. Progress photos remain on this device. */
(() => {
  'use strict';
  const base = 'https://vtkmntdatbqztflpbhdu.supabase.co';
  const key = 'sb_publishable_J--P34NF5h-jaoGgIrX8Dw_p-2Pt00f';
  const site = 'https://mahdialaii935-arch.github.io/tamrin-man/';
  const maxBytes = 500000;
  let session = null, expiryTimer = null, busy = false;
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const object = v => {if (!isObj(v)) throw Error('ساختار نسخه پشتیبان معتبر نیست.'); return v;};
  const array = (v, max=2000) => {if (!Array.isArray(v) || v.length > max) throw Error('فهرست نسخه پشتیبان معتبر نیست.'); return v;};
  const str = (v, max=120) => {if (typeof v !== 'string' || v.length > max) throw Error('متن نسخه پشتیبان معتبر نیست.'); return v;};
  const bool = v => {if(typeof v !== 'boolean') throw Error('مقدار نسخه پشتیبان معتبر نیست.');return v;};
  const num = (v,min,max,integer=false) => {if(typeof v !== 'number' || !Number.isFinite(v) || v<min || v>max || (integer&&!Number.isInteger(v))) throw Error('عدد نسخه پشتیبان معتبر نیست.');return v;};
  const optionalNum = (v,min,max) => v == null ? null : num(v,min,max);
  const numericText = (v,min,max) => {if(v==null||v==='') return '';if(!['string','number'].includes(typeof v)||!/^\d+(?:\.\d+)?$/.test(String(v)))throw Error('مقدار عددی معتبر نیست.');num(Number(v),min,max);return String(v);};
  const one = (v, choices) => {if(!choices.includes(v))throw Error('گزینه نسخه پشتیبان معتبر نیست.');return v;};
  const date = v => {if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v+'T12:00:00Z'))||new Date(v+'T12:00:00Z').toISOString().slice(0,10)!==v)throw Error('تاریخ نسخه پشتیبان معتبر نیست.');return v;};
  const dict = (v, keyCheck, valueCheck, max=2000) => {const e=Object.entries(object(v));if(e.length>max)throw Error('نسخه پشتیبان بیش از حد بزرگ است.');return Object.fromEntries(e.map(([k,x])=>{if(!keyCheck(k)||['__proto__','constructor','prototype'].includes(k))throw Error('کلید نسخه پشتیبان معتبر نیست.');return [k,valueCheck(x)];}));};
  const movement = k => ['wall','lateral','curl','scap','press','row','gymcurl','walk','sitstand','heel'].includes(k);
  const dayKey = k => /^[0-3]-[0-6]$/.test(k);
  const dateKey = k => {try{date(k);return true;}catch{return false;}};
  function snapshot(input) {
    const s = object(input), p = object(s.profile), result = {};
    result.profile = {name:str(p.name??'',120),age:numericText(p.age,18,120),height:numericText(p.height,100,250),weight:numericText(p.weight,20,350)};
    for(const [k,options] of Object.entries(planOptions))result.profile[k]=one(p[k]??defaults.profile[k],Object.keys(options));
    for(const k of ['knee','back','other','clear'])result.profile[k]=bool(p[k]??false);
    result.profile.healthStatus=one(p.healthStatus??null,[null,'none','limited']);
    result.profile.customConditions=array(p.customConditions??[],12).map(c=>{object(c);if(!/^c\d{1,20}$/.test(c.id))throw Error('شناسه محدودیت معتبر نیست.');return {id:c.id,name:str(c.name,80)};});
    result.week=num(s.week??0,0,3,true);result.day=num(s.day??0,0,6,true);result.pacing=num(s.pacing??0,0,3,true);result.mode=one(s.mode??'house',['house','gym']);
    result.done=dict(s.done??{},k=>dayKey(k.slice(0,3))&&k[3]==='-'&&movement(k.slice(4)),bool,1000);
    result.sessionMode=dict(s.sessionMode??{},dayKey,v=>one(v,['house','gym']),28);
    result.logs=array(s.logs??[]).map(l=>{object(l);return {date:date(l.date),weight:optionalNum(l.weight,20,350),waist:optionalNum(l.waist,40,260),...(l.source==='body-report'?{source:'body-report'}:{})};});
    result.bodyLogs=array(s.bodyLogs??[]).map(l=>parseBodyReport(object(l)));
    result.budget=numericText(s.budget,0,1e12);
    result.prices=dict(s.prices??{},k=>/^[0-7]$/.test(k),v=>numericText(v,0,1e12),8);
    result.marketBuy=dict(s.marketBuy??{},k=>market.some(r=>r[0]===k),v=>{object(v);return {qty:numericText(v.qty,0,1e6),price:numericText(v.price,0,1e12)};},market.length);
    result.gymAlternates=dict(s.gymAlternates??{},k=>['press','row','gymcurl'].includes(k),v=>one(v,['wall','rowbench','scap','curl']),3);
    result.check=s.check==null?null:(object(s.check),{date:date(s.check.date),knee:num(s.check.knee,0,10),back:num(s.check.back,0,10),urgent:bool(s.check.urgent),bad:bool(s.check.bad)||s.check.urgent});
    if(s.goal){object(s.goal);result.goal={start:date(s.goal.start),records:dict(s.goal.records??{},dateKey,v=>one(v,['done','excused']),28)};}
    if(s.reward){object(s.reward);result.reward={name:str(s.reward.name??'',120),target:one(Number(s.reward.target),[50,100,150,200]),claimedFor:s.reward.claimedFor==null?null:str(String(s.reward.claimedFor),120)};}
    if(s.moveRewards){object(s.moveRewards);result.moveRewards={legacy:num(s.moveRewards.legacy,0,1e9,true),spent:num(s.moveRewards.spent,0,1e9,true),dates:dict(s.moveRewards.dates??{},dateKey,v=>{object(v);return {mode:one(v.mode,['house','gym']),items:dict(v.items,movement,bool,10)};})};}
    if (new TextEncoder().encode(JSON.stringify(result)).length > maxBytes) throw Error('نسخه پشتیبان متنی بیش از حد بزرگ است؛ اطلاعات گوشی بدون تغییر می‌ماند.');
    return result;
  }
  function status(msg){dialog.querySelector('#cloud-status').textContent=msg;}
  const dialog=document.createElement('dialog');
  dialog.id='cloud-dialog';dialog.setAttribute('dir','rtl');dialog.setAttribute('aria-labelledby','cloud-title');
  dialog.style.cssText='max-width:min(440px,92vw);width:92vw;max-height:85dvh;overflow:auto;background:#182730;color:#eff8f6;border:1px solid #39525d;border-radius:20px;padding:18px;box-sizing:border-box;font-family:inherit';
  dialog.innerHTML='<div class="row spread"><h2 id="cloud-title">پشتیبان ابری</h2><button id="cloud-close" type="button" aria-label="بستن">×</button></div><p class="muted">این قابلیت اختیاری است. اطلاعات به صورت خودکار ارسال نمی‌شوند. عکس‌ها و دوربین روی دستگاه می‌مانند.</p><div id="cloud-auth"><form id="cloud-login"><label for="cloud-email">ایمیل</label><input id="cloud-email" type="email" autocomplete="email" maxlength="254" required dir="ltr"><label for="cloud-pass">رمز عبور</label><input id="cloud-pass" type="password" autocomplete="current-password" maxlength="128" required dir="ltr"><p><button class="primary full" type="submit">ورود</button></p><button id="cloud-signup" class="full" type="button">ساخت حساب با همین ایمیل و رمز</button><small>برای حساب جدید حداقل ۱۲ کاراکتر رمز منحصربه‌فرد انتخاب کن و ایمیلت را تأیید کن.</small></form></div><div id="cloud-actions" hidden><p id="cloud-account" dir="ltr"></p><p class="muted">ورود به حساب محتوای گوشی را تغییر نمی‌دهد. در دستگاه مشترک، پیش از ذخیره یا بازیابی از تعلق داده‌ها و عکس‌های محلی به خودت مطمئن شو.</p><button id="cloud-upload" class="primary full" type="button">ذخیره نسخه ابری</button><p><button id="cloud-restore" class="full" type="button">بازیابی نسخه ابری</button></p><button id="cloud-export" class="full" type="button">خروجی متنی از اطلاعات فعلی گوشی</button><p><button id="cloud-delete" class="full" type="button">حذف نسخه ابری</button></p><button id="cloud-logout" class="full" type="button">خروج از حساب ابری</button></div><p id="cloud-status" role="status" aria-live="polite"></p>';
  document.body.appendChild(dialog);
  const el=id=>dialog.querySelector('#cloud-'+id);
  const launch=document.createElement('button');launch.type='button';launch.textContent='ابر';launch.setAttribute('aria-label','پشتیبان ابری');launch.addEventListener('click',()=>{status('');refreshUI();dialog.showModal();});
  const header=document.querySelector('header .row');
  if(header)header.prepend(launch);
  addEventListener('pagehide',()=>{session=null;clearTimeout(expiryTimer);el('pass').value='';});
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  el('close').addEventListener('click',()=>{if(!busy){el('pass').value='';dialog.close();}});
  function refreshUI(){
    if(session&&session.expires<=Date.now()){session=null;status('زمان ورود تمام شد؛ دوباره وارد شو.');}
    el('auth').hidden=!!session;el('actions').hidden=!session;
    el('account').textContent=session?'حساب: '+session.email:'';
    for(const b of dialog.querySelectorAll('button'))b.disabled=busy;
  }
  async function task(fn){if(busy)return;busy=true;refreshUI();status('در حال ارتباط…');try{await fn();}catch(e){if(e.http===401&&session){session=null;status('زمان ورود تمام شده؛ دوباره وارد شو.');}else status(e.userMessage||'عملیات انجام نشد. اینترنت، اطلاعات ورود یا نسخه پشتیبان را بررسی کن.');}finally{busy=false;refreshUI();}}
  function userError(message){const e=new Error(message);e.userMessage=message;return e;}
  async function request(path,{method='GET',body,token,prefer}={}){
    const headers={'apikey':key,'Accept':'application/json'};
    if(token)headers.Authorization='Bearer '+token;
    if(body!==undefined)headers['Content-Type']='application/json';
    if(prefer)headers.Prefer=prefer;
    const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
    if(!r.ok){const e=Error('Request failed');e.http=r.status;throw e;}
    if(r.status===204)return null;const t=await r.text();return t?JSON.parse(t):null;
  }
  function requireSession(){if(!session||session.expires<=Date.now())throw userError('ابتدا وارد حساب شو.');return session;}
  const filter=s=>'/rest/v1/tamrin_backups?user_id=eq.'+encodeURIComponent(s.id);
  async function current(s){const data=await request(filter(s)+'&select=revision,updated_at,schema_version',{token:s.token});return data[0]??null;}
  async function login(){
    const email=el('email').value.trim(),password=el('pass').value;
    if(!el('login').reportValidity())return status('ایمیل و رمز را کامل وارد کن.');
    el('pass').value='';
    try{
      const data=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
      if(!data?.access_token||!data.user?.email_confirmed_at||data.user.is_anonymous||!/^[-0-9a-f]{36}$/i.test(data.user.id))throw userError('ایمیل باید ابتدا تأیید شود.');
      session={id:data.user.id,email:data.user.email??email,token:data.access_token,expires:Date.now()+Math.max(0,Number(data.expires_in)||0)*1000};
      clearTimeout(expiryTimer);expiryTimer=setTimeout(()=>{session=null;refreshUI();status('زمان ورود تمام شد؛ دوباره وارد شو.');},Math.max(0,session.expires-Date.now()));
      status('وارد شدی. برای ارسال اطلاعات، دکمه ذخیره را خودت انتخاب کن.');
    }catch(e){throw e.userMessage?e:userError('ورود انجام نشد؛ ایمیل، رمز، تأیید ایمیل و اینترنت را بررسی کن.');}
  }
  el('login').addEventListener('submit',e=>{e.preventDefault();task(login);});
  el('signup').addEventListener('click',()=>task(async()=>{
    if(!el('login').reportValidity())return status('ایمیل و رمز را کامل وارد کن.');
    const email=el('email').value.trim(),password=el('pass').value;
    if(password.length<12)throw userError('رمز حساب جدید حداقل ۱۲ کاراکتر باشد.');
    if(!confirm('با این ایمیل یک حساب ابری می‌سازی. اطلاعات تمرینی تا زمان تأیید جداگانه ارسال نمی‌شود. ادامه؟'))return status('ساخت حساب لغو شد.');
    el('pass').value='';
    try{await request('/auth/v1/signup?redirect_to='+encodeURIComponent(site),{method:'POST',body:{email,password}});}
    catch{throw userError('درخواست ساخت حساب انجام نشد. اینترنت را بررسی کن و بعداً دوباره تلاش کن.');}
    status('اگر ایمیل تأیید برایت رسید، آن را باز کن و سپس اینجا وارد شو.');
  }));
  function stamp(v){if(!v)return 'نسخه‌ای وجود ندارد';try{return new Date(v.updated_at).toLocaleString('fa-IR');}catch{return 'زمان نامشخص';}}
  el('upload').addEventListener('click',()=>task(async()=>{
    const s=requireSession(),p=snapshot(state);
    if(!confirm('نسخه متنی پروفایل، اطلاعات سلامتی، وزن و ترکیب بدن، تمرین‌ها و تنظیمات به حساب ابری '+s.email+' ارسال شود؟ عکس‌ها ارسال نمی‌شوند.'))return status('ارسال لغو شد.');
    const prev=await current(s);
    if(prev&&!confirm('نسخه ابری فعلی با تاریخ '+stamp(prev)+' جایگزین شود؟'))return status('ارسال لغو شد.');
    const data={payload:p,schema_version:1,updated_at:new Date().toISOString()};
    const rows=prev?await request(filter(s)+'&revision=eq.'+encodeURIComponent(prev.revision),{method:'PATCH',token:s.token,prefer:'return=representation',body:{...data,revision:prev.revision+1}}):await request('/rest/v1/tamrin_backups',{method:'POST',token:s.token,prefer:'return=representation',body:{...data,user_id:s.id,revision:1}});
    if(!Array.isArray(rows)||rows.length!==1)throw userError('نسخه ابری تغییر کرده؛ دوباره بررسی کن.');
    status('نسخه ابری ذخیره شد.');
  }));
  el('restore').addEventListener('click',()=>task(async()=>{
    const s=requireSession(),rows=await request(filter(s)+'&select=payload,schema_version,updated_at',{token:s.token});
    if(!rows.length)return status('هنوز نسخه ابری نداری.');
    const row=rows[0];if(row.schema_version!==1)throw userError('نسخه پشتیبان با این نسخه برنامه سازگار نیست.');
    let restored;try{restored=snapshot(row.payload);}catch(e){throw userError(e.message||'نسخه ابری معتبر نیست.');}
    if(!confirm('نسخه '+stamp(row)+' جایگزین اطلاعات متنی فعلی این مرورگر شود؟ عکس‌ها دست‌نخورده می‌مانند. بهتر است ابتدا خروجی متنی بگیری.'))return status('بازیابی لغو شد.');
    const old=state, next={...structuredClone(defaults),...restored,photos:old.photos};
    state=next;
    try{if(!save())throw Error('storage');}
    catch{state=old;throw userError('فضای مرورگر کافی نیست؛ اطلاعات قبلی محفوظ است.');}
    bodyDraft=null;applyCurrentDay();render();status('اطلاعات متنی بازیابی شد.');
  }));
  el('export').addEventListener('click',()=>{try{const blob=new Blob([JSON.stringify(snapshot(state),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tamrin-local-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);status('خروجی متنی آماده شد؛ فایل ممکن است اطلاعات حساس سلامت داشته باشد.');}catch{status('خروجی معتبر آماده نشد؛ اطلاعات فعلی بدون تغییر است.');}});
  el('delete').addEventListener('click',()=>task(async()=>{
    const s=requireSession();if(!confirm('نسخه ابری حساب '+s.email+' حذف شود؟ اطلاعات گوشی باقی می‌مانند.'))return status('حذف لغو شد.');
    await request(filter(s),{method:'DELETE',token:s.token});status('درخواست حذف نسخه ابری انجام شد.');
  }));
  el('logout').addEventListener('click',()=>task(async()=>{
    const old=session;session=null;clearTimeout(expiryTimer);el('pass').value='';
    try{if(old)await request('/auth/v1/logout?scope=local',{method:'POST',token:old.token});status('از حساب ابری خارج شدی.');}
    catch{status('از این مرورگر خارج شدی؛ قطع نشست در سرور تأیید نشد.');}
  }));
})();
