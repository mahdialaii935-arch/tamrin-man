const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const elements=new Map(),storage=new Map(),requests=[],warnings=[];if(process.env.CORRUPT)storage.set('tamrin-v1',JSON.stringify({logs:null,photos:null,profile:null,week:99,day:'bad',done:null,prices:null,pacing:-1}));let answer=true, cloudRecord=null;
class Element{
 constructor(){this.style={};this.handlers={};this.classList={add(){},remove(){},toggle(){}};this.innerHTML='';this.value='';this.dataset={};this.clientWidth=380;}
 addEventListener(name,fn){this.handlers[name]=fn;}
 querySelector(x){return get(x)} querySelectorAll(){return [];}
 setAttribute(){} prepend(){} appendChild(){} showModal(){} close(){} scrollIntoView(){} reportValidity(){return true;}
 getContext(){return new Proxy({},{get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)})}
}
function get(x){if(!elements.has(x))elements.set(x,new Element());return elements.get(x);}
const context={console,TextEncoder,AbortSignal,URL,Blob,structuredClone,FormData,devicePixelRatio:1,Date,document:{querySelector:get,createElement:()=>new Element(),body:new Element(),addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},cancelAnimationFrame(){},requestAnimationFrame:()=>0,addEventListener(){},scrollTo(){},confirm:()=>answer,navigator:{},window:null};
context.window=context;
context.fetch=async (url,options)=>{
 const u=new URL(url), body=options.body?JSON.parse(options.body):null;requests.push({path:u.pathname,method:options.method,body,headers:options.headers});
 let data=null;
 if(u.pathname==='/auth/v1/token') data={access_token:'test-token',expires_in:3600,user:{id:'eeeeeeee-0000-4000-8000-000000000001',email:'test@example.invalid',email_confirmed_at:'confirmed',is_anonymous:false}};
 else if(u.pathname==='/auth/v1/logout')data=null;
 else if(u.pathname==='/rest/v1/tamrin_backups'){
  if(options.method==='POST'||options.method==='PATCH'){cloudRecord={...cloudRecord,...body};data=[cloudRecord];}
  else if(options.method==='DELETE'){cloudRecord=null;}
  else data=cloudRecord?[cloudRecord]:[];
 }
 return {ok:true,status:200,text:async()=>JSON.stringify(data)};
};
vm.createContext(context);
const run=x=>vm.runInContext(x,context);
const source=fs.readFileSync('index.html','utf8');const blocks=[...source.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].slice(0,5);assert.equal(blocks.length,5);for(const block of blocks)run(block[1]);
(async()=>{
 if(process.env.CORRUPT){assert([...storage.keys()].some(k=>k.startsWith('tamrin-v1-recovery-'))); assert.equal(run('state.logs.length'),0);assert.equal(run('state.week'),0); console.log('PASS: corrupted local structure preserved and recovered');}
 for(const p of ['home','profile','workout','food','progress','goal','safety','camera','home']){
  run('show('+JSON.stringify(p)+')');assert(get('#'+p).innerHTML.length>100,p+' did not render');
 }
 run("state.profile.name='تست';state.profile.healthStatus='none';state.photos=[{id:'p',date:today(),angle:'روبه‌رو',src:'data:image/jpeg;base64,abc'}];state.logs=[{date:today(),weight:80,waist:90}];save()");
 const code=fs.readFileSync('cloud.js','utf8').replace(/\}\)\(\);\s*$/,'globalThis.__snapshot=snapshot;})();');
 run(code);
 const s=run('__snapshot(state)');
 assert.equal(s.profile.name,'تست');assert(!Object.hasOwn(s,'photos'));
 assert.throws(()=>run("__snapshot({...state,logs:[{date:\"bad'\",weight:80}]})"));
 assert.throws(()=>run("__snapshot({...state, profile:{...state.profile,customConditions:[{id:\"bad'\",name:'x'}]}})"));
 get('#cloud-email').value='test@example.invalid';get('#cloud-pass').value='passwordtest123';
 get('#cloud-login').handlers.submit({preventDefault(){}});await new Promise(r=>setImmediate(r));
 assert.equal(get('#cloud-pass').value,'');
 assert.equal(get('#cloud-actions').hidden,false);
 answer=false;await get('#cloud-upload').handlers.click();assert.equal(cloudRecord,null);
 answer=true;await get('#cloud-upload').handlers.click();assert.equal(cloudRecord.payload.logs[0].weight,80);assert(!('photos' in cloudRecord.payload));assert.equal(cloudRecord.revision,1);
 run("state.logs[0].weight=77");
 await get('#cloud-restore').handlers.click();assert.equal(run('state.logs[0].weight'),80);assert.equal(run('state.photos.length'),1);
 await get('#cloud-upload').handlers.click();assert.equal(cloudRecord.revision,2);
 await get('#cloud-delete').handlers.click();assert.equal(cloudRecord,null);
 await get('#cloud-logout').handlers.click();assert.equal(get('#cloud-actions').hidden,true);
 assert(!Array.from(storage.values()).some(v=>v.includes('test-token')||v.includes('passwordtest123')));
 console.log('PASS: 9 sections, validation, consent, login mock, upload, update, restore/photos retained, delete, sign-out, no credential persistence');
})().catch(e=>{console.error(e);process.exit(1)});
