/* Sample Trace – main site: sign-in, customer dashboard, shop, registration, lab. Admin screens are in admin.js. */
const SB_URL='https://kqixujrtmhnsnaqyxnrm.supabase.co',SB_KEY='sb_publishable_aLmy3N9YNRqSWYUhZcPaig_LccGsCd3';
const SITE='sampletrace.co.uk',FN='clever-processor',BUILD=87,VERSION='1.'+Math.floor(BUILD/10)+'.'+BUILD%10;
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=s=>document.querySelector(s),qp=new URLSearchParams(location.search);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=x=>JSON.stringify(String(x)).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); // safe JS string inside an onclick="…"
const gbp=p=>'£'+((p||0)/100).toFixed(2).replace(/\.00$/,'');
const pxHtml=p=>{const v=Math.round(p||0),l=Math.floor(v/100),c=v%100;return `<span class="px" aria-label="${gbp(v)}"><span class="pc" aria-hidden="true">£</span><span aria-hidden="true">${l}</span>${c?`<span class="pp" aria-hidden="true">${String(c).padStart(2,'0')}</span>`:''}</span>`};
const fmtD=t=>t?new Date(t).toLocaleDateString('en-GB'):'–';
const fmtDT=t=>t?new Date(t).toLocaleString('en-GB'):'–';
const LBL={unsold:'Not registered',awaiting_payment:'Awaiting payment',registered:'Registered',received:'Received at lab',analysis:'In analysis',ready:'Results ready',problem:'Sample problem',refunded:'Refunded'};
const IDX={awaiting_payment:-1,registered:0,received:1,analysis:2,ready:3};
const CHN={amazon:'Amazon',web:'Website',shop:'B&Q',free:'Free (agencies / other)'};
const tag=k=>`<span class="tag ${k.status==='ready'?'ready':k.status==='awaiting_payment'?'warn':''}">${LBL[k.status]}</span>`;
const steps=k=>`<div class="steps" aria-label="Progress">${[0,1,2,3].map(i=>`<i class="${i<=IDX[k.status]?'d':''}"></i>`).join('')}</div>`;

let sess=null,pend=null,msg='',view=null,draft=null,pg=null,printing=null,regDone=false,regPay=false,NEWREG=null,ready=false;
let MODE='test',SET={shipping_pence:0},PRICE={0:1500,1:2900,2:4900,3:6900,4:8900,5:10900};
let CK=[],CORD=[],PROFILE={},LQ=[],LN=[],TL=[],LV=null,cf='all',ctab='kits';
const BASETITLE=document.title;
let CART={0:0,1:0,2:0,3:0,4:0,5:0},VOUCHER=(qp.get('voucher')||'').toUpperCase(),VBAD='',QUOTE=null,qT=null,DEL={email:'',name:'',phone:'',house:'',line1:'',line2:'',town:'',postcode:''},shopMsg='',busy=false,AGREE=false;
const ORDERED=qp.get('ordered'),CANCELLED=qp.get('cancelled'),PAID=qp.get('paid'),UNPAID=qp.get('unpaid');
let OPENKIT=normCode(qp.get('kit')||''),QCODE=normCode(qp.get('code')||''),tried=false,DLINK=null;
const ROUTES=['register','how','kits','faq','about','contact','signin','cart'];
const routeFromPath=()=>{const m=(location.pathname.split('/')[1]||'').toLowerCase();if(ROUTES.includes(m))return m;if(m==='lab'||m==='admin')return 'signin';if(m&&m!=='index.html')return 'notfound';if(qp.get('kit')||qp.get('account'))return 'signin';return(location.hash==='#register'||qp.get('code'))?'register':'main'};
let route=routeFromPath(),THANKS=!!ORDERED;
try{if(CANCELLED){const sv=JSON.parse(sessionStorage.getItem('stcart')||'null');if(sv){Object.assign(CART,sv.CART);Object.assign(DEL,sv.DEL);VOUCHER=sv.VOUCHER||'';route='cart'}}}catch(e){}

function normCode(s){s=String(s||'').toUpperCase().replace(/\s/g,'');if(/^[A-Z0-9]{3}-?[A-Z0-9]{3}$/.test(s)){s=s.replace('-','').replace(/[IL]/g,'1');return s.slice(0,3)+'-'+s.slice(3)}return s}
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',t.length>40?8000:2600)}
const LIBS={};function loadLib(src){return LIBS[src]||(LIBS[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src+'?v='+BUILD;s.onload=ok;s.onerror=()=>{delete LIBS[src];no(new Error('Could not load '+src))};document.head.appendChild(s)}))}
async function rpc(fn,a){const r=await sb.rpc(fn,a);if(r.error){toast(r.error.message);return null}return{d:r.data}}
async function fetchAll(q){let out=[],i=0;for(;;){const r=await q().range(i,i+999);if(r.error){toast(r.error.message);return out}out=out.concat(r.data);if(r.data.length<1000)return out;i+=1000}}
async function opsCall(body){const r=await sb.functions.invoke('ops',{body});if(r.error){let m='Something went wrong. Please try again.';try{const b=await r.error.context.json();m=b.error||m}catch(e){}return{error:m}}return r.data?.error?{error:r.data.error}:{data:r.data}}
async function fnCall(body){const r=await sb.functions.invoke(FN,{body});if(r.error){let m='Something went wrong. Please try again.';try{const b=await r.error.context.json();m=b.error||m}catch(e){}return{error:m}}return r.data?.error?{error:r.data.error}:{data:r.data}}

/* ---------- dates (shared by lab and admin) ---------- */
const MONTHS=n=>{const a=[],d=new Date();for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);a.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'))}return a};
const mk=t=>{if(!t)return null;const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const mLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'});

/* ---------- footer pages ---------- */
const PAGES={
 privacy:['Privacy policy','<p>We collect your email address, name, phone number, delivery address, sample locations and results so we can deliver your kit and your test. Results are shown only to the person who registered the kit. The laboratory sees your kit code, your sample details and your name. We email your results to you ourselves. If you register a kit bought elsewhere we also keep your address, only so we can post a free replacement kit if a sample can’t be tested. Payments are handled by Stripe; we never see or store your card details. You can ask us to delete your data at any time.</p>'],
 terms:['Terms and conditions','<h3>Taking and handling samples</h3><p>You decide whether to take a sample. You collect it, handle it and post it yourself. By ordering a kit you accept that you do all of this at your own risk.</p><p>Sample Trace accepts no responsibility or liability for you collecting, handling or disturbing any material that may contain asbestos. Please read the safety instructions in your kit before you begin. Protective equipment is sold separately.</p><h3>Returns</h3><p>You can return a kit within 14 days if it is unopened.</p><p>Nothing in these terms limits any right you have by law that cannot be limited.</p><p class="hint">The remaining sections (delivery, vouchers, refunds and the limits of the service) are still to be added.</p>'],
 cookies:['Cookies','<p>This site only uses browser storage that is needed to keep you signed in. It does not use advertising or analytics cookies.</p>']};
const page=()=>{const p=PAGES[pg];return `<div class="panel"><button class="s" onclick="pg=null;render()">Back</button><h2 style="margin-top:12px">${p[0]}</h2>${p[1]}<div class="note">Check this wording before launch.</div></div>`};

/* ---------- boot, sign-in ---------- */
async function boot(){
 try{const s=await sb.rpc('site_settings');if(s.data){MODE=s.data.mode;SET=s.data;if(s.data.ppe_pence)PRICE[0]=s.data.ppe_pence}}catch(e){}
 try{const pr=await sb.from('prices').select('size,pence');(pr.data||[]).forEach(p=>{if(p.size>0)PRICE[p.size]=p.pence})}catch(e){}
 try{const {data}=await sb.auth.getSession();if(data.session)await setUser(data.session.user);else{ready=true;render()}}catch(e){ready=true;render()}
 sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&sess){sess=null;render()}});
 if(ORDERED||CANCELLED||PAID||UNPAID)try{history.replaceState(null,'','/')}catch(e){}
}
let idleT;function bump(){clearTimeout(idleT);if(sess&&sess.role!=='customer')idleT=setTimeout(()=>{toast('You were signed out after 30 minutes of inactivity.');signOut()},30*60*1000)}
['click','keydown','touchstart'].forEach(e=>addEventListener(e,bump,{passive:true}));
async function setUser(u){try{await sb.rpc('claim_staff')}catch(e){}const r=await sb.from('staff').select('role').eq('user_id',u.id).maybeSingle();if(r.error)toast('Role check failed: '+r.error.message);sess={id:u.id,email:u.email,role:r.data?.role||'customer'};
 if(sess.role!=='customer'&&SET.mfa){try{const a=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(a.data&&a.data.currentLevel!=='aal2'){await mfaStart();ready=true;return render()}}catch(e){}}
 MFA.gate=false;bump();await load()}
/* ---------- two-step sign-in for staff ---------- */
var MFA={gate:false,id:'',qr:'',secret:'',enrol:false,err:''};
async function mfaStart(){MFA.err='';MFA.gate=true;const l=await sb.auth.mfa.listFactors();const all=(l.data&&l.data.all)||[];
 for(const f of all.filter(f=>f.status==='unverified'))await sb.auth.mfa.unenroll({factorId:f.id});
 const ok=(l.data&&l.data.totp)||[];
 if(ok.length){MFA.enrol=false;MFA.id=ok[0].id;return}
 const e=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Sample Trace '+Date.now()});
 if(e.error){MFA.err=e.error.message;return}MFA.enrol=true;MFA.id=e.data.id;{const q=e.data.totp.qr_code||'';MFA.qr=q.startsWith('data:')&&q.includes('base64')?q:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(q.replace(/^data:image\/svg\+xml;utf-8,/,''))}MFA.secret=e.data.totp.secret}
async function mfaVerify(){const code=($('#mfc').value||'').replace(/\D/g,'');MFA.err='';
 const r=await sb.auth.mfa.challengeAndVerify({factorId:MFA.id,code});if(r.error){MFA.err='That code isn’t right. Check your authenticator app and try again.';return render()}
 MFA.gate=false;toast('Two-step sign-in complete');await load();render()}
function mfaPage(){return `<div class="panel loginbox"><h2>Two-step sign-in</h2>${MFA.enrol?`<p class="sub">Staff accounts can see customer data, so we ask for a second step. Scan this QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password or similar), then type the 6-digit code it shows.</p><p style="text-align:center"><img src="${esc(MFA.qr)}" alt="QR code for your authenticator app" width="180" height="180"></p><p class="hint">Can’t scan it? Type this key into the app: <b style="word-break:break-all">${esc(MFA.secret)}</b></p>`:`<p class="sub">Open your authenticator app and type the 6-digit code for Sample Trace.</p>`}<label for="mfc">6-digit code</label><input id="mfc" inputmode="numeric" maxlength="8" autocomplete="one-time-code" onkeydown="if(event.key==='Enter')mfaVerify()"><button class="p" onclick="mfaVerify()">Continue</button> <button class="s" onclick="signOut()">Sign out</button><div class="err">${esc(MFA.err)}</div></div>`}
async function signOut(){await sb.auth.signOut();sess=null;VIEWAS=null;RES=null;NEWREG=null;LV=null;route='main';try{history.pushState(null,'','/')}catch(e){}ctab='kits';view=null;draft=null;pg=null;printing=null;msg='';CK=[];CORD=[];LQ=[];render()}
function login(){
 return `<div class="panel loginbox">${OPENKIT?`<p><b>Sign in to see your results</b> for kit ${esc(OPENKIT)}.</p>`:''}<p class="sub" style="margin-bottom:8px">No password needed. We email you a 6-digit code.</p>${pend?`<p>We sent a code to <b>${esc(pend)}</b>. It can take a minute to arrive.</p><label for="o">6-digit code</label><input id="o" inputmode="numeric" maxlength="8" autocomplete="one-time-code" onkeydown="if(event.key==='Enter')verifyCode()"><button class="p" onclick="verifyCode()">Sign in</button> <button class="s" onclick="pend=null;msg='';render()">Use a different email</button>`:`<label for="em">Email address</label><input id="em" type="email" autocomplete="email" onkeydown="if(event.key==='Enter')sendCode()"><button class="p" onclick="sendCode()">Email me a code</button>`}<div class="err">${esc(msg)}</div></div>`}
async function sendCode(){const e=$('#em').value.trim().toLowerCase();msg='';
 if(!/^\S+@\S+\.\S+$/.test(e)){msg='Enter a valid email address.';return render()}
 const {error}=await sb.auth.signInWithOtp({email:e,options:{shouldCreateUser:true}});
 if(error)msg='We couldn’t send the code. Please try again in a minute.';else pend=e;render()}
async function verifyCode(){const {data,error}=await sb.auth.verifyOtp({email:pend,token:$('#o').value.trim(),type:'email'});
 if(error){msg='That code isn’t right or has expired.';return render()}
 pend=null;msg='';await setUser(data.user);if(route==='signin'){const toCart=INTENT==='checkout'&&cartUnits()>0;INTENT='';route=toCart?'cart':'main';try{history.pushState(null,'','/'+(toCart?'cart':''))}catch(e){}if(toCart)requote(true);render()}toast('Signed in')}
function setRoute(r){NAVOPEN=false;NEWREG=null;LV=null;RES=null;QCODE='';route=r;regDone=false;draft=null;msg='';view=null;pg=null;try{history.pushState(null,'','/'+(r==='main'?'':r))}catch(e){}render()}
addEventListener('popstate',()=>{route=routeFromPath();NAVOPEN=false;render()});

/* ---------- loading data ---------- */
let VIEWAS=null;const vrole=()=>sess?(sess.role==='admin'&&VIEWAS)||sess.role:null;
function matChg(i){const s=$('#m'+i),o=$('#mo'+i);const on=s.value.startsWith('Other');o.style.display=on?'block':'none';if(on)o.focus()}
function goArea(){if(VIEWAS)setView(null);else setRoute('main')}
const staffUI=()=>!!sess&&!pg&&(vrole()==='lab'||vrole()==='admin')&&(route==='main'||route==='signin');
function setView(v){VIEWAS=v||null;NEWREG=null;LV=null;route='main';ctab='kits';view=null;draft=null;msg='';NAVOPEN=false;window.scrollTo(0,0);load()}
async function load(){
 if(sess){try{
  if(vrole()==='customer'){
   const[k,o,p]=await Promise.all([
    sb.from('kits').select('code,size,status,registered_at,order_id,samples(sample_no,location,material,asbestos_found,asbestos_type,problem_reason,problem_detail),reports(storage_path)').eq('owner_id',sess.id).order('registered_at',{ascending:false,nullsFirst:true}),
    sb.from('orders').select('id,ref,status,lines,units,subtotal_pence,discount_pence,shipping_pence,total_pence,voucher_code,created_at,paid_at,dispatched_at,replacement_for').eq('user_id',sess.id).in('status',['paid','dispatched','awaiting_address']).order('created_at',{ascending:false}),
    sb.from('customers').select('full_name,phone,line1,line2,town,postcode').eq('user_id',sess.id).maybeSingle()]);
   CORD=o.data||[];if(OPENKIT){const f=(k.data||[]).find(x=>x.code===OPENKIT);if(f)view=f.code;OPENKIT='';try{history.replaceState(null,'','/')}catch(e){}}const waiting=new Set(CORD.filter(x=>x.status==='awaiting_address').map(x=>x.id));CK=(k.data||[]).filter(x=>!waiting.has(x.order_id));ADDR=CORD.filter(x=>x.status==='awaiting_address');CORD=CORD.filter(x=>x.status!=='awaiting_address');PROFILE=p.data||{};
   if(!DEL.name&&PROFILE.full_name)DEL.name=PROFILE.full_name;if(!DEL.phone&&PROFILE.phone)DEL.phone=PROFILE.phone;
  }else if(vrole()==='lab'){
   const[r,n,tl]=await Promise.all([sb.from('lab_queue').select('*'),sb.from('lab_notes').select('*').order('created_at'),sb.rpc('lab_timeline')]);
   LQ=r.data||[];LN=n.data||[];TL=tl.data||[];{const pp=await sb.rpc('lab_pending_pdfs');PP={};(pp.data||[]).forEach(x=>PP[x.code]=x)}
  }else await loadAdmin();
 }catch(e){toast('Could not load your data. Please refresh.')}}
 ready=true;
 if(sess&&route==='register'&&QCODE&&!tried)await prefill();
 render();
 if((ORDERED||PAID)&&sess&&!load.polled){load.polled=true;setTimeout(load,4000);setTimeout(load,12000)}}

/* ---------- page shell ---------- */
function render(){
 $('#banner').textContent=MODE==='test'?'TEST MODE: payments are not real. Test data will be cleared before launch.':'';
 $('#nav-host').innerHTML=siteNav();
 const dash=sess&&(route==='main'||route==='signin'),mk=!pg&&!printing&&ready&&route!=='register'&&!dash;
 $('#app').className=mk?'site':sess&&(vrole()==='admin'||vrole()==='lab')&&!pg&&!printing?'wide':'';
 if(!printing)document.title=BASETITLE;
 $('#app').innerHTML=sess&&MFA.gate?mfaPage():pg?page():printing?sheet():!ready?'<p class="sub" style="padding:24px">Loading…</p>':route==='register'?regPage():dash?({customer,admin,lab})[vrole()]():sitePage(route);
 $('#foot').innerHTML=staffUI()?`<div class="sfoot">Sample Trace · version ${VERSION}</div>`:siteFoot();
 if(printing&&!pg)drawQR();
 if(typeof adminPost==='function')adminPost();
}
function drawQR(){document.querySelectorAll('.qr').forEach(e=>{try{const q=qrcode(0,'M');q.addData(e.dataset.u);q.make();e.innerHTML=q.createSvgTag({cellSize:2,margin:0,scalable:true})}catch(x){e.textContent='QR'}})}

/* ---------- customer dashboard ---------- */
const n=(f)=>CK.filter(f).length;
const unsent=k=>k.status==='unsold'&&CORD.some(o=>o.id===k.order_id&&o.status==='paid');
function chipOf(k){if(unsent(k))return '<span class="cchip grey">Being prepared</span>';const m={unsold:['Needs registering','warn'],awaiting_payment:['Awaiting payment','warn'],registered:['Registered','grey'],received:['At the lab','blue'],analysis:['Being tested','blue'],ready:['Results ready','ok'],problem:['Replacement on its way','warn'],refunded:['Refunded','grey']}[k.status]||[LBL[k.status]||k.status,'grey'];return `<span class="cchip ${m[1]}">${m[0]}</span>`}
function barOf(k){const n=unsent(k)?0:{unsold:1,awaiting_payment:0,registered:2,received:3,analysis:3,ready:5,problem:5,refunded:0}[k.status]||0;
 return `<div class="cbar" aria-hidden="true">${[1,2,3,4,5].map(i=>`<i class="${i<=n?(k.status==='ready'&&i===5?'g':'d'):(k.status==='analysis'&&i===4?'y':'')}"></i>`).join('')}</div><div class="cbl"><span>Dispatched</span><span>Registered</span><span>At the lab</span><span>Tested</span><span>Results</span></div>`}
function kitCard(k){
 const msg={unsold:unsent(k)?'We are preparing your kit. We will email you when it has been posted. You can register it once it arrives.':'Your kit is on its way. When it arrives, please register it so we know where each sample was taken.',awaiting_payment:'This kit is waiting for payment before it can be registered.',registered:'Follow the leaflet in your kit, collect your samples and post them to the lab. Postage is free.',received:'The lab has your '+(k.size>1?'samples':'sample')+'. Results appear here 24 hours after '+(k.size>1?'they':'it')+' arrived.',analysis:'The lab is testing your '+(k.size>1?'samples':'sample')+' now.',ready:'Your results are ready to view and download.',problem:'We couldn’t test your samples. A free replacement kit is on its way.',refunded:'This kit has been refunded, so it can no longer be registered or tested.'}[k.status]||'';
 const btn=unsent(k)?'':k.status==='unsold'?`<button class="cbtn y" onclick="regKit(${A(k.code)})">Register this kit</button>`:k.status==='awaiting_payment'?`<button class="cbtn y" onclick="payNow(${A(k.code)})">Pay now</button>`:k.status==='ready'?`<button class="cbtn g" onclick="view=${A(k.code)};render()">View results</button>`:`<button class="cbtn" onclick="view=${A(k.code)};render()">${k.status==='registered'?'See your next steps':'View kit'}</button>`;
 const when='';
 return `<article class="kcard"><div class="kh"><span class="code">${esc(k.code)}</span>${chipOf(k)}</div><div class="km">${k.size}-sample kit${when}</div>${barOf(k)}<p class="kmsg">${msg}</p>${btn}</article>`}
function customer(){
 const v=view&&CK.find(k=>k.code===view);if(v)return detail(v);
 const first=(PROFILE.full_name||'').split(' ')[0],ready=CK.filter(k=>k.status==='ready');
 const ord={unsold:0,awaiting_payment:1,registered:2,received:3,analysis:3,problem:3,ready:4,refunded:5},mine=[...CK].sort((a,b)=>(ord[a.status]??9)-(ord[b.status]??9));
 const need=CK.filter(k=>k.status==='unsold'&&!unsent(k)).length;
 const tabs=[['kits','My kits',CK.length],...(CORD.length?[['orders','Orders',CORD.length]]:[]),['results','Results',ready.length]];if(ctab==='orders'&&!CORD.length)ctab='kits';
 const nextBox=draft?regForm():`<section class="cnext"><div class="cnt1"><div class="ceye">YOUR NEXT STEP</div><h2>${need?'Register your kit when it arrives':'Register a kit'}</h2><p>Scan the QR code on the kit label, or type the code in. It takes a minute and tells the lab where each sample comes from.</p></div><div class="cfm"><label for="c">Kit code</label><div class="crow"><input id="c" value="${esc(QCODE)}" placeholder="e.g. WZY-BGM" autocapitalize="characters" autocomplete="off" onkeydown="if(event.key==='Enter')check()"><button class="cgo" onclick="check()">Register</button></div><div class="err">${esc(msg)}</div></div></section>`;
 let body;
 if(ctab==='shop')body=shopPanel();
 else if(ctab==='orders')body=CORD.length?CORD.map(orderCard).join(''):emptyCat('sleep','No orders yet.');
 else if(ctab==='results')body=ready.length?`<div class="kgrid">${ready.map(kitCard).join('')}</div>`:emptyCat('think','No results yet. We’ll show them here as soon as the lab has finished testing your samples.');
 else body=mine.length?`<div class="kgrid">${mine.map(kitCard).join('')}</div>`:emptyCat('sleep','No kits yet. Order some below, or register one you already have.');
 return `<div class="cwrap"><h1 class="chello">${first?'Hello, '+esc(first):'Your account'}</h1><p class="csub">Here is where your kits are, and what to do next.</p>${banner()}${nextBox}
 <div class="ctabs" role="tablist">${tabs.map(([k,l,c])=>`<button role="tab" aria-selected="${ctab===k}" class="ct${ctab===k?' on':''}" onclick="ctab=${A(k)};render()">${l} <span class="cn">${c}</span></button>`).join('')}<span style="flex:1"></span><button class="cord${ctab==='shop'?' on':''}" onclick="ctab='shop';render()">Order more kits</button></div>${body}
 <p class="csub" style="margin-top:18px">Questions about a kit? Email hello@sampletrace.co.uk and quote the kit code.</p></div>`}
async function regKit(c){QCODE=c;msg='';await prefill();render();window.scrollTo({top:0,behavior:'smooth'})}
function addrCards(){return ADDR.map(o=>{const a=ADR[o.id]||(ADR[o.id]={name:PROFILE.full_name||'',phone:PROFILE.phone||'',line1:'',line2:'',town:'',postcode:'',err:''});const f=(k,l,ac)=>`<label>${l}</label><input autocomplete="${ac}" value="${esc(a[k])}" oninput="ADR[${A(o.id)}].${k}=this.value">`;
 return `<section class="cinfo" style="margin:0 0 14px;border-left:6px solid #F5B301"><b>Where should we send your free replacement kit?</b><p>One of your samples couldn’t be tested, so we’re sending you a free replacement. Tell us where to post it.</p>${f('name','Full name','name')}${f('phone','Phone number','tel')}${f('line1','Address line 1','address-line1')}${f('line2','Address line 2 (optional)','address-line2')}${f('town','Town or city','address-level2')}${f('postcode','Postcode','postal-code')}<div class="err">${esc(a.err)}</div><button class="cbtn y" onclick="sendAddr(${A(o.id)})">Send my free kit</button></section>`}).join('')}
async function sendAddr(id){const a=ADR[id];a.err='';const r=await sb.rpc('customer_set_address',{p_order:id,p_name:a.name,p_phone:a.phone,p_line1:a.line1,p_line2:a.line2,p_town:a.town,p_postcode:a.postcode});if(r.error){a.err=r.error.message;return render()}delete ADR[id];toast('Thank you. Your free kit will be posted soon.');await load()}
function banner(){
 if(ORDERED)return `<div class="note ok" style="margin:0 0 12px;"><div>Thank you for your order. We’re confirming your payment and have emailed you a receipt. It will appear under My orders in a few seconds.</div></div>`;
 if(CANCELLED)return `<div class="note" style="margin:0 0 12px">Your payment wasn’t completed and you haven’t been charged. Your basket is below if you’d like to try again.</div>`;
 if(PAID)return `<div class="note ok" style="margin:0 0 12px">Thank you. Your payment is being confirmed and your kit status will update in a few seconds.<br><b>What to do next:</b> follow the leaflet in your kit, collect your samples and post them to our laboratory. Postage to the lab is free. Open your kit below to see the full steps.</div>`;
 if(UNPAID)return `<div class="note" style="margin:0 0 12px">Payment wasn’t completed. You can pay any time from My kits.</div>`;
 return ''}
function orderCard(o){
 const st=o.status==='dispatched'?`<span class="tag ready">Dispatched ${fmtD(o.dispatched_at)}</span>`:`<span class="tag warn">Being prepared</span>`;
 return `<div class="order"><h3>Order placed ${fmtD(o.paid_at||o.created_at)} ${st}</h3><div>${(o.lines||[]).map(l=>`${l.qty} × ${lineName(l)}`).join('<br>')}</div>
 <dl class="kv"><dt>Total</dt><dd>${gbp(o.total_pence)}${o.discount_pence>0?` (voucher ${esc(o.voucher_code)} saved ${gbp(o.discount_pence)})`:''}</dd></dl>
 ${orderKits(o)}${o.status==='dispatched'?'<p class="hint">Your kit is on its way. When it arrives, register it so we know where each sample was taken.</p>':'<p class="hint">We’ll email you as soon as it’s dispatched.</p>'}</div>`}
function orderKits(o){const L=CK.filter(k=>k.order_id===o.id);if(!L.length)return '';
 return `<div class="scroll"><table><tr><th>Kit code</th><th>Samples</th><th>Status</th><th></th></tr>${L.map(k=>`<tr><td class="code">${esc(k.code)}</td><td>${k.size}</td><td>${unsent(k)?'<span class="tag">Being prepared</span>':k.status==='unsold'?'<span class="tag warn">Needs registering</span>':tag(k)}</td><td>${k.status==='unsold'&&!unsent(k)?`<button class="p" style="margin:0" onclick="regKit(${A(k.code)})">Register kit</button>`:`<button class="s" onclick="view=${A(k.code)};render()">Open</button>`}</td></tr>`).join('')}</table></div>`}

/* register */
function regStart(){return `<div class="panel"><h2>Register a kit</h2><p class="sub">Scan the QR code on your kit label, or type the code in.</p><label for="c">Kit code</label><input id="c" value="${esc(QCODE)}" placeholder="e.g. 1A4-4GE" autocapitalize="characters" autocomplete="off" onkeydown="if(event.key==='Enter')check()"><button class="p" onclick="check()">Continue</button><div class="err">${esc(msg)}</div></div>`}
async function check(){const c=normCode($('#c').value);QCODE=c;msg='';const r=await sb.rpc('kit_info',{p_code:c});
 if(r.error)msg='Something went wrong. Please try again.';
 else if(r.data?.[0]?.locked)msg='Too many attempts. Please wait 15 minutes and try again, or contact us.';
 else if(!r.data?.length)msg='That code isn’t valid. Check the code on your kit label.';
 else draft={code:c,size:r.data[0].size,ch:r.data[0].channel};render()}
async function prefill(){tried=true;const r=await sb.rpc('kit_info',{p_code:QCODE});
 if(!r.error&&r.data?.[0]?.locked)msg='Too many attempts. Please wait 15 minutes and try again, or contact us.';
 else if(!r.error&&r.data?.length)draft={code:QCODE,size:r.data[0].size,ch:r.data[0].channel};
 else msg='That code isn’t valid or has already been registered. Check the code on your kit label.'}
function regForm(){const k=draft,shop=k.ch==='free';
 return `<div class="panel"><h2>Kit <span class="code">${esc(k.code)}</span></h2><p class="sub">${k.size} sample${k.size>1?'s':''}. Tell us where each one was taken.</p>
 <label for="nm">Your full name</label><input id="nm" autocomplete="name" value="${esc(PROFILE.full_name||'')}"><label for="ph">Phone number</label><input id="ph" type="tel" autocomplete="tel" value="${esc(PROFILE.phone||'')}"><label for="ee">Email</label><input id="ee" value="${esc(sess.email)}" disabled>
 ${k.ch!=='web'?`<fieldset style="border:1px solid var(--line);border-radius:6px;margin:10px 0"><legend>Your address</legend><p class="hint" style="margin-top:0">We only use this to post you a free replacement kit if one of your samples can’t be tested.</p><label for="ad1">Address line 1</label><input id="ad1" autocomplete="address-line1" value="${esc(PROFILE.line1||'')}"><label for="ad2">Address line 2 (optional)</label><input id="ad2" autocomplete="address-line2" value="${esc(PROFILE.line2||'')}"><div class="two" style="gap:0 12px"><div><label for="adt">Town or city</label><input id="adt" autocomplete="address-level2" value="${esc(PROFILE.town||'')}"></div><div><label for="adp">Postcode</label><input id="adp" autocomplete="postal-code" value="${esc(PROFILE.postcode||'')}"></div></div></fieldset>`:''}
 ${Array.from({length:k.size},(_,i)=>`<fieldset style="border:1px solid var(--line);border-radius:6px;margin:10px 0"><legend>Sample ${i+1}</legend><label for="l${i}">Location</label><input id="l${i}" placeholder="e.g. Kitchen floor tiles"><label for="m${i}">Material</label><select id="m${i}" onchange="matChg(${i})"><option value="" disabled selected>Choose a material</option><option>Floor tile</option><option>Vinyl or lino flooring</option><option>Floor adhesive or bitumen</option><option>Ceiling board</option><option>Textured coating (Artex)</option><option>Ceiling tile</option><option>Wall panel or board</option><option>Cement sheet</option><option>Roof sheet or corrugated cement</option><option>Soffit or fascia</option><option>Gutter or downpipe</option><option>Pipe lagging</option><option>Pipe insulation board</option><option>Boiler or flue</option><option>Loose fill insulation</option><option>Fire door or fire board</option><option>Roofing felt</option><option>Sealant, putty or mastic</option><option>Gasket, rope or tape</option><option>Plaster</option><option>Other (please describe)</option></select><input id="mo${i}" maxlength="80" placeholder="Type the material" style="display:none;margin-top:8px" aria-label="Material (other)"></fieldset>`).join('')}
 <div class="note">${shop?`This kit was free. Pay ${gbp(PRICE[k.size])} now to register it. You’ll be taken to a secure Stripe payment page next.`:'No payment is needed to register this kit.'}</div>
 <button class="p" onclick="finish()">${shop?'Continue to payment':'Register kit'}</button> <button class="s" onclick="draft=null;msg='';render()">Cancel</button><div class="err">${esc(msg)}</div></div>`}
async function finish(){const k=draft,sm=[],nm=$('#nm').value.trim(),ph=$('#ph').value.trim();
 if(nm.length<2||ph.replace(/\D/g,'').length<7){msg='Enter your full name and a phone number.';return render()}
 let ad=null;if(k.ch!=='web'){ad={l1:$('#ad1').value.trim(),l2:$('#ad2').value.trim(),t:$('#adt').value.trim(),p:$('#adp').value.trim()};
  if(ad.l1.length<3||ad.t.length<2){msg='Enter your address, so we can post a free replacement if a sample can’t be tested.';return render()}
  if(!/^[A-Za-z]{1,2}[0-9][A-Za-z0-9]? ?[0-9][A-Za-z]{2}$/.test(ad.p)){msg='Enter a valid UK postcode.';return render()}}
 for(let i=0;i<k.size;i++){const l=$('#l'+i).value.trim();if(!l){msg='Enter a location for every sample.';return render()}let m=$('#m'+i).value;if(!m){msg='Choose the material for sample '+(i+1)+'.';return render()}if(m.startsWith('Other')){m=$('#mo'+i).value.trim();if(!m){msg='Type the material for sample '+(i+1)+'.';return render()}}sm.push({location:l,material:m})}
 const r=await rpc('register_kit',{p_code:k.code,p_samples:sm,p_name:nm,p_phone:ph});if(!r)return;
 if(ad&&r.d!=='invalid'&&r.d!=='locked'){const a=await sb.rpc('save_my_address',{p_line1:ad.l1,p_line2:ad.l2,p_town:ad.t,p_postcode:ad.p});if(a.error)toast('Your kit is registered, but we could not save your address: '+a.error.message)}
 if(r.d==='invalid'){draft=null;msg='That code isn’t valid or has already been registered.';return render()}
 if(r.d==='locked'){draft=null;msg='Too many attempts. Please wait 15 minutes and try again.';return render()}
 regPay=r.d==='awaiting_payment';draft=null;msg='';QCODE='';regDone=true;if(regPay){await load();return payNow(k.code)}
 NEWREG=k.code;regDone=false;route='main';try{history.pushState(null,'','/')}catch(e){}view=k.code;window.scrollTo(0,0);await load()}
function regPage(){
 if(!sess)return `<h2>Register your kit</h2>${login()}`;
 return `<h2>Register your kit</h2><p class="sub">Signed in as ${esc(sess.email)}. ${sess.role!=='customer'?`<button class="s" onclick="goArea()">Go to the ${sess.role} area</button>`:''}</p>${regDone?`<div class="panel"><h2>Kit registered</h2><p>${regPay?'Thank you. Your kit is registered. Taking you to secure payment now. If nothing happens, choose Track my kits and then Pay now.':'Thank you. Post your samples to the lab. You can follow progress from your account.'}</p><button class="p" onclick="setRoute('main')">Track my kits</button></div>`:''}${draft?regForm():regStart()}`}
async function payNow(c){toast('Taking you to secure payment…');const r=await fnCall({action:'shop',code:c});if(r.error)return toast(r.error);location.assign(r.data.url)}
function nextSteps(k){return `<section class="cnextsteps"><h2>What to do next</h2><ol class="cnl"><li><b>Follow the leaflet in your kit.</b> It explains how to collect your ${k.size>1?k.size+' samples':'sample'} safely. Please read it all before you start.</li><li><b>Collect your ${k.size>1?'samples':'sample'}</b> from the ${k.size>1?'places':'place'} you told us about, and seal ${k.size>1?'each one':'it'} as the leaflet shows.</li><li><b>Post ${k.size>1?'them':'it'} to our laboratory.</b> Postage to the lab is free.</li><li><b>See your results here.</b> Come back to this page and sign in. Your results appear here 24 hours after your ${k.size>1?'samples arrive':'sample arrives'} at the lab.</li></ol><p class="hint">Keep your kit code <b class="code">${esc(k.code)}</b> safe.</p></section>`}
function detail(k){const S=[...(k.samples||[])].sort((a,b)=>a.sample_no-b.sample_no),rp=Array.isArray(k.reports)?k.reports[0]:k.reports;
 const fresh=NEWREG===k.code,st=k.status,n={unsold:0,awaiting_payment:0,registered:1,received:2,analysis:3,ready:4}[st]||0;
 const prog=[['Registered',k.registered_at],['Received at the lab',null],['Being tested',null],['Results ready',null]].map(([l,d],i)=>`<div class="pr"><span class="pd${i<n?' d':''}"></span><div><b>${l}</b><div class="ps">${i<n?(d?fmtD(d):'Done'):'Not yet'}</div></div></div>`).join('');
 const res=S.map(s=>{if(s.problem_reason)return `<article class="rcard warn"><div class="rh"><b>Sample ${s.sample_no}: ${esc(s.location)}</b><span>${esc(s.material)}</span></div><div class="rr">Could not be tested</div><div class="rd">${esc(s.problem_reason)}${s.problem_detail?': '+esc(s.problem_detail):''}. We are sending you a free replacement kit.</div></article>`;
  const done=s.asbestos_found!==null&&s.asbestos_found!==undefined,bad=done&&s.asbestos_found;
  return `<article class="rcard ${!done?'':bad?'bad':'ok'}"><div class="rh"><b>Sample ${s.sample_no}: ${esc(s.location)}</b><span>${esc(s.material)}</span></div><div class="rr">${!done?'Pending':bad?'Asbestos detected'+(s.asbestos_type?': '+esc(s.asbestos_type):''):'No asbestos detected'}</div>${done?`<div class="rd">${bad?'The lab found '+(s.asbestos_type?esc(s.asbestos_type.toLowerCase())+' ':'')+'asbestos in this sample.':'The lab did not find asbestos in this sample.'}</div>`:''}</article>`}).join('');
 const anyBad=S.some(s=>!s.problem_reason&&s.asbestos_found);
 const meaning=anyBad?`<section class="cinfo cadv"><b>What your result means, and what to do next</b><p>Finding asbestos does not mean you are in immediate danger. Asbestos is usually safe while it is in good condition and left alone. The risk comes from breathing in the fibres when it is disturbed or damaged.</p><ul><li><b>Do not disturb it.</b> Do not drill, sand, scrape, saw, scrub or sweep it, and do not try to remove it yourself.</li><li><b>If it is damaged or crumbling,</b> keep people and pets away, close the door, and do not vacuum or dry-dust. Wash your hands and wipe your shoes afterwards.</li><li><b>Get a professional’s advice</b> before any building work, repair or removal. Some asbestos work must by law be done by a licensed contractor.</li><li><b>Tell others.</b> If you rent, tell your landlord. Tell any builder or tradesperson before they start.</li><li><b>Do not put it in your household bin.</b> Your council or a licensed contractor can tell you how to dispose of it.</li><li>If you think you breathed in dust, try not to worry: a single short exposure is low risk. Mention it to your GP so it is on your record.</li></ul><p>Official guidance: <a href="https://www.hse.gov.uk/asbestos/" target="_blank" rel="noopener">hse.gov.uk/asbestos</a></p></section>`:`<section class="cinfo"><b>What your result means</b><p>No asbestos was found in the ${S.length>1?'samples':'sample'} we tested. If you are planning work on other materials you are unsure about, you can order another kit at any time.</p></section>`;
 const main=st==='ready'?`${res}${meaning}<div class="cinfo"><b>Please note</b><p>Each result applies only to the sample submitted. It does not confirm that a building is free of asbestos.</p></div><p class="noprint"><button class="cbtn" onclick="window.print()">Print these results</button></p>`
  :st==='problem'?`${res}<div class="cinfo"><b>We are sending you a free replacement kit</b><p>We will email you as soon as it is posted.</p></div>`
  :st==='registered'?nextSteps(k):st==='awaiting_payment'?`<div class="cinfo"><b>This kit is waiting for payment</b><p>Pay to finish registering it.</p><button class="cbtn y" onclick="payNow(${A(k.code)})">Pay now</button></div>`:`<div class="cinfo"><b>We’ll update this page as your samples are tested.</b></div>`;
 const side=(st==='ready'&&rp?`<section class="cside dark"><h3>Your lab report</h3><p>The full report from our lab, as a PDF.</p><button class="cbtn y" onclick="dl(${A(rp.storage_path)})">Download the PDF report</button><button class="cbtn" style="margin-top:8px" onclick="resendRes(${A(k.code)})">Email me my results again</button>${DLINK&&DLINK.code===k.code?`<p class="ps"><a href="${esc(DLINK.url)}">Tap here if the download didn’t start</a></p>`:''}</section>`:'')
  +`<section class="cside"><h3>Where we are</h3>${prog}</section>`+(S.length&&st!=='ready'?`<section class="cside"><h3>Your samples</h3>${S.map(s=>`<div class="ps2"><b>Sample ${s.sample_no}</b><br><span>${esc(s.location)} · ${esc(s.material)}</span></div>`).join('')}</section>`:'')
  +`<section class="cside soft"><h3>Need a hand?</h3><p>Email hello@sampletrace.co.uk and quote kit ${esc(k.code)}.</p></section>`;
 return `<div class="cwrap"><button class="cback" onclick="NEWREG=null;view=null;render()">&larr; Back to my kits</button>
 ${fresh?`<section class="cthanks"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1E6B40" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 12.5l3 3 5-6"/></svg><div><h2>Thank you for registering your kit</h2><p>Kit <b class="code">${esc(k.code)}</b> is registered. We have the details of where each sample will be taken from.</p></div></section>`:`<div class="chead"><h1 class="code">${esc(k.code)}</h1>${chipOf(k)}</div><p class="csub">${k.size}-sample kit</p>`}
 <div class="cgrid2"><div class="cmain">${main}</div><aside class="cside-col">${side}</aside></div></div>`}
async function resendRes(c){const r=await opsCall({action:'resend_results',code:c});toast(r.error?r.error:'Sent. Check your inbox.')}
async function dl(p){const r=await sb.storage.from('reports').createSignedUrl(p,300,{download:'SampleTrace-'+view+'.pdf'});if(r.error)return toast('Could not open the report');DLINK={code:view,url:r.data.signedUrl};render();location.assign(DLINK.url)}

/* ---------- shop (order more kits) ---------- */
const cartUnits=()=>[1,2,3,4,5].reduce((a,s)=>a+CART[s],0);
const lineName=l=>l.size===0?'protective equipment pack':l.size+'-sample kit';
const cartLines=()=>[1,2,3,4,5,0].filter(s=>CART[s]>0).map(s=>({size:s,qty:CART[s]}));
const cartKey=()=>JSON.stringify(cartLines())+'|'+VOUCHER;
function localQuote(){const sub=cartLines().reduce((a,l)=>a+PRICE[l.size]*l.qty,0);return{subtotal_pence:sub,discount_pence:0,shipping_pence:sub>0?(SET.shipping_pence||0):0,total_pence:sub+(sub>0?(SET.shipping_pence||0):0),voucher_code:null,voucher_message:null}}
function cartSet(s,d){CART[s]=Math.max(0,Math.min(20,CART[s]+d));shopMsg='';requote()}
function requote(now){clearTimeout(qT);render();qT=setTimeout(async()=>{
 const lines=cartLines(),v=VOUCHER&&VOUCHER!==VBAD?VOUCHER:null;if(!lines.length&&!v){QUOTE=null;return render()}
 const r=await sb.rpc(sess?'quote_order':'quote_order_guest',{p_lines:lines,p_voucher:v});
 if(r.error){QUOTE=null;shopMsg=r.error.message}else{QUOTE=r.data;QUOTE.key=cartKey();if(v&&!QUOTE.voucher_code)VBAD=VOUCHER}render()},now?0:250)}
function shopPanel(){
 const k=cartKey(),q=QUOTE&&QUOTE.key===k?QUOTE:localQuote(),u=cartUnits();
 const vmsg=VOUCHER&&QUOTE&&QUOTE.key===k&&QUOTE.voucher_message?`<div class="${QUOTE.voucher_code?'note ok':'note bad'}" style="margin-top:8px">${esc(QUOTE.voucher_message)}</div>`:'';
 return `<div class="panel" id="shop">${route==="cart"?'<h2>Your cart</h2><p class="sub">Choose how many of each, then enter your details to pay. No account needed.</p>':'<h2>Order more kits</h2><p class="sub">Delivered to your door. Choose how many of each.</p>'}
 <table style="min-width:0">${[1,2,3,4,5].map(s=>`<tr><td>${s}-sample kit<br><span class="hint">${gbp(PRICE[s])} each</span></td><td class="n"><span class="qty"><button onclick="cartSet(${s},-1)" aria-label="Remove one ${s}-sample kit" ${CART[s]<1?'disabled':''}>−</button><output aria-live="polite">${CART[s]}</output><button onclick="cartSet(${s},1)" aria-label="Add one ${s}-sample kit" ${CART[s]>=20?'disabled':''}>+</button></span></td></tr>`).join('')}</table>
 <div class="ppe"><img src="ppe-pack.svg?v=${BUILD}" alt="A respirator mask, a glove and a hooded coverall" width="180" height="560"><div class="ppe-b"><h3>Add a protective equipment pack</h3><p class="ppe-p">${gbp(PRICE[0])} per pack</p><p>Protective clothing (PPE) keeps dust and fibres off your clothes. A respirator (RPE) stops you breathing in airborne asbestos fibres. Wear both when you take your sample.</p><p><b>In the pack:</b></p><ul><li>Disposable coverall</li><li>FFP3 respirator mask</li><li>Single-use gloves</li></ul><span class="qty"><button onclick="cartSet(0,-1)" aria-label="Remove one protective equipment pack" ${CART[0]<1?'disabled':''}>−</button><output aria-live="polite">${CART[0]}</output><button onclick="cartSet(0,1)" aria-label="Add one protective equipment pack" ${CART[0]>=20?'disabled':''}>+</button></span></div></div>
 <label for="vc">Voucher code</label><div class="row"><input id="vc" class="grow" value="${esc(VOUCHER)}" placeholder="Enter code" autocapitalize="characters" autocomplete="off" oninput="VOUCHER=this.value.trim().toUpperCase().replace(/\\s/g,'')" onkeydown="if(event.key==='Enter')applyVoucher()"><button class="s" onclick="applyVoucher()">Apply</button></div>${vmsg}
 ${u>0?`<table class="sum" style="min-width:0;margin-top:10px"><tr><td>Subtotal</td><td class="n">${gbp(q.subtotal_pence)}</td></tr>${q.discount_pence>0?`<tr><td style="color:var(--ok)">Voucher ${esc(q.voucher_code)}</td><td class="n" style="color:var(--ok)">−${gbp(q.discount_pence)}</td></tr>`:''}${q.shipping_pence>0?`<tr><td>Delivery</td><td class="n">${gbp(q.shipping_pence)}</td></tr>`:''}<tr class="tot"><td>Total</td><td class="n">${gbp(q.total_pence)}</td></tr></table>
 <h3 style="margin-top:14px">Your details</h3>
 ${sess?'':`<label for="d0">Email address</label><input id="d0" type="email" autocomplete="email" value="${esc(DEL.email)}" oninput="DEL.email=this.value"><p class="hint">We email your order confirmation here. You do not need an account to buy.</p>`}
 <label for="d1">Full name</label><input id="d1" autocomplete="name" value="${esc(DEL.name)}" oninput="DEL.name=this.value">
 <label for="d2">Phone number</label><input id="d2" type="tel" autocomplete="tel" value="${esc(DEL.phone)}" oninput="DEL.phone=this.value">
 <label for="d3h">House number or name</label><input id="d3h" autocomplete="off" placeholder="For example 14, or Flat 2" value="${esc(DEL.house)}" oninput="DEL.house=this.value">
 <label for="d3">Street</label><input id="d3" autocomplete="address-line1" value="${esc(DEL.line1)}" oninput="DEL.line1=this.value">
 <label for="d4">Address line 2 (optional)</label><input id="d4" autocomplete="address-line2" value="${esc(DEL.line2)}" oninput="DEL.line2=this.value">
 <div class="two" style="gap:0 12px"><div><label for="d5">Town or city</label><input id="d5" autocomplete="address-level2" value="${esc(DEL.town)}" oninput="DEL.town=this.value"></div><div><label for="d6">Postcode</label><input id="d6" autocomplete="postal-code" value="${esc(DEL.postcode)}" oninput="DEL.postcode=this.value"></div></div>
 <button class="p" id="paybtn" onclick="checkoutWeb()" ${busy?'disabled':''}>${q.total_pence>0?'Pay '+gbp(q.total_pence):'Place order'}</button><p class="hint">UK delivery only. Payments are taken securely by Stripe.</p>`:'<p class="hint" style="margin-top:10px">Choose at least one kit to continue.</p>'}
 <div class="err">${esc(shopMsg)}</div></div>`}

const KDESC={1:'One material, such as a ceiling',2:'A ceiling and floor tiles',3:'A ceiling, floor tiles and a garage roof',4:'Four different materials',5:'Five different materials'};
let CMORE=false;
function cartPage(){
 const k=cartKey(),q=QUOTE&&QUOTE.key===k?QUOTE:localQuote(),u=cartUnits(),lines=cartLines();
 const vmsg=VOUCHER&&QUOTE&&QUOTE.key===k&&QUOTE.voucher_message?`<div class="${QUOTE.voucher_code?'note ok':'note bad'}" style="margin-top:8px">${esc(QUOTE.voucher_message)}</div>`:'';
 const more=CMORE||CART[4]>0||CART[5]>0;
 const row=s=>{const on=CART[s]>0;return `<div class="krow${on?' on':''}"><span class="kn">${s}</span><span class="kt"><span><b>${s} ${s>1?'samples':'sample'}</b>${s===2?' <em class="kpop">Popular</em>':''}</span><small>${KDESC[s]}</small></span><span class="kp">${pxHtml(PRICE[s])}</span>${on?`<span class="qty"><button onclick="cartSet(${s},-1)" aria-label="Remove one ${s}-sample kit">−</button><output aria-live="polite">${CART[s]}</output><button onclick="cartSet(${s},1)" aria-label="Add one ${s}-sample kit" ${CART[s]>=20?'disabled':''}>+</button></span>`:`<button class="kadd" onclick="cartSet(${s},1)" aria-label="Add a ${s}-sample kit">Add</button>`}</div>`};
 const sumRows=lines.map(l=>`<div class="srow"><span>${l.qty} × ${esc(lineName(l))}</span><span>${gbp(PRICE[l.size]*l.qty)}</span></div>`).join('')||'<p class="hint">Your cart is empty. Choose a kit to begin.</p>';
 const ppeOn=CART[0]>0;
 return `<section class="cartp"><div class="wrap">
 <div class="chd"><h1>Your cart</h1><span class="csteps"><b>1</b> Choose kits <i>›</i> <b>2</b> Your details <i>›</i> <b>3</b> Pay securely</span></div>
${banHtml()}
 <div class="cgrid"><div class="ccol">
 <div class="cbox"><h2>1. Choose your kits</h2>${[1,2,3].map(row).join('')}${more?[4,5].map(row).join(''):`<button class="kmore" onclick="CMORE=true;render()">Show 4 and 5 samples ▾</button>`}</div>
 <div class="cbox ppe2"><img src="ppe-pack.svg?v=${BUILD}" alt="A respirator mask, a glove and a hooded coverall" width="180" height="560"><div class="ppe-b"><h3>Protective equipment pack <span>${gbp(PRICE[0])}</span></h3><p>Protective clothing (PPE) keeps dust and fibres off your clothes. A respirator (RPE) stops you breathing in airborne asbestos fibres. Wear both when you take your sample. Not included in the kit.</p><ul><li>Disposable coverall</li><li>FFP3 respirator mask</li><li>Single-use gloves</li></ul></div><button class="pbtn${ppeOn?' on':''}" onclick="cartSet(0,${ppeOn?-1:1})" aria-pressed="${ppeOn}">${ppeOn?'Added ✓':'Add to cart'}</button></div>
 <div class="cbox"><h2>2. Your details <span>${sess?'':'· no account needed'}</span></h2>
 ${sess?'':`<label for="d0">Email address</label><input id="d0" type="email" autocomplete="email" value="${esc(DEL.email)}" oninput="DEL.email=this.value"><p class="hint">We email your order confirmation here.</p>`}
 <div class="two" style="gap:0 12px"><div><label for="d1">Full name</label><input id="d1" autocomplete="name" value="${esc(DEL.name)}" oninput="DEL.name=this.value"></div><div><label for="d2">Phone number</label><input id="d2" type="tel" autocomplete="tel" value="${esc(DEL.phone)}" oninput="DEL.phone=this.value"></div></div>
 <div class="two" style="gap:0 12px"><div><label for="d3h">House number or name</label><input id="d3h" autocomplete="off" placeholder="For example 14, or Flat 2" value="${esc(DEL.house)}" oninput="DEL.house=this.value"></div><div><label for="d3">Street</label><input id="d3" autocomplete="address-line1" value="${esc(DEL.line1)}" oninput="DEL.line1=this.value"></div></div>
 <label for="d4">Address line 2 (optional)</label><input id="d4" autocomplete="address-line2" value="${esc(DEL.line2)}" oninput="DEL.line2=this.value">
 <div class="two" style="gap:0 12px"><div><label for="d5">Town or city</label><input id="d5" autocomplete="address-level2" value="${esc(DEL.town)}" oninput="DEL.town=this.value"></div><div><label for="d6">Postcode</label><input id="d6" autocomplete="postal-code" value="${esc(DEL.postcode)}" oninput="DEL.postcode=this.value"></div></div>
 </div></div>
 <aside class="csum"><h2>Order summary</h2>${sumRows}
 <details class="vbox" ${VOUCHER?'open':''}><summary>Have a voucher code?</summary><div class="row"><input id="vc" class="grow" aria-label="Voucher code" value="${esc(VOUCHER)}" placeholder="Enter code" autocapitalize="characters" autocomplete="off" oninput="VOUCHER=this.value.trim().toUpperCase().replace(/\\s/g,'')" onkeydown="if(event.key==='Enter')applyVoucher()"><button class="s" onclick="applyVoucher()">Apply</button></div>${vmsg}</details>
 ${u>0?`${q.discount_pence>0?`<div class="srow ok"><span>Voucher ${esc(q.voucher_code)}</span><span>−${gbp(q.discount_pence)}</span></div>`:''}<div class="srow mute"><span>Delivery</span><span>${q.shipping_pence>0?gbp(q.shipping_pence):'Free'}</span></div><div class="srow tot"><span>Total</span><span>${gbp(q.total_pence)}</span></div>`:''}
 ${u>0?`<label class="agree"><input type="checkbox" id="agr" ${AGREE?'checked':''} onchange="AGREE=this.checked;shopMsg=''"><span>I accept the <a href="#" onclick="pg='terms';render();window.scrollTo(0,0);return false">Terms and conditions</a> and understand that I take and handle every sample at my own risk. Sample Trace accepts no liability for collecting, handling or disturbing materials that may contain asbestos.</span></label>`:''}
 <button class="paybig" id="paybtn" onclick="${u>0?'checkoutWeb()':"shopMsg='Choose at least one kit to continue.';render()"}" ${busy?'disabled':''}>${u>0?(q.total_pence>0?'Pay '+gbp(q.total_pence):'Place order'):'Choose a kit'}</button>
 <div class="err">${esc(shopMsg)}</div><div class="pm"><h3>Payment methods</h3><div class="pmi"><img src="/pay/visa.png" alt="Visa"><img src="/pay/mastercard.png" alt="Mastercard"><img src="/pay/amex.png" alt="American Express"><img src="/pay/apple.png" alt="Apple Pay"><img src="/pay/klarna.png" alt="Klarna"><img src="/pay/revolut.png" alt="Revolut Pay"></div><p>Secure card checkout powered by Stripe</p></div>
 <ul class="perks"><li>1st class postage to you, UK delivery only</li><li>Free postage to our lab</li><li>14-day returns on unopened kits</li></ul></aside></div></div>${u>0?`<div class="fpay"><button onclick="mobPay()" ${busy?'disabled':''}><span>Pay securely</span><b>${gbp(q.total_pence)}</b></button></div>`:''}</section>`}
const CUTOFF_H=12; /* orders placed before midday (UK time), any day, go out for next-day delivery */
function dispatchInfo(){const D=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'long',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date()).map(x=>[x.type,x.value])),now=(+p.hour%24)*60+(+p.minute),wd=D.indexOf(p.weekday),before=now<CUTOFF_H*60,left=before?CUTOFF_H*60-now:1440-now+CUTOFF_H*60,e=before?wd:(wd+1)%7,dl=e<=3?e+1:0,tom=(wd+1)%7,hh=Math.floor(left/60),mm=left%60;
 return{day:(before&&wd<=3)?'':D[dl],hh:String(hh).padStart(2,'0'),mm:String(mm).padStart(2,'0')}}
const VAN='<svg class="vn" width="118" height="50" viewBox="-24 0 108 46" fill="none" aria-hidden="true"><g class="vst"><path d="M-22 14H-6M-18 22H-2M-22 30H-8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g><g stroke="#20252B" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="2" y="6" width="48" height="29" rx="4" fill="#FF0A0A"/><path d="M10 28L20 13M20 28L30 13M30 28L40 13" stroke-width="3"/><path d="M50 14H63C65 14 66 14.8 67 16L75 25C75.7 25.8 76 26.6 76 27.6V35H50Z" fill="#FF0A0A"/><path d="M55 18H62L68.5 25.5H55Z" fill="#fff" stroke-width="1.6"/></g><circle cx="73.5" cy="29.5" r="1.7" fill="#fff"/>'+[16,62].map(c=>`<g class="whl"><circle cx="${c}" cy="37" r="5.5" fill="#20252B"/><circle cx="${c}" cy="37" r="2.5" fill="#fff"/><path d="M${c-4.3} 37H${c+4.3}M${c} 32.7V41.3" stroke="#8D96A0" stroke-width="1"/></g>`).join('')+'</svg>';
function banHtml(){const d=dispatchInfo();return `<div class="dban"><div class="dtx"><div class="dh">${d.day?`Need it by <b class="yl">${d.day}</b>?`:'Need it <b class="yl">tomorrow</b>?'}</div><div class="ds">Order within</div></div><div class="dcl"><div class="dgs"><div><span class="dg" id="cdh">${d.hh}</span><i>HRS</i></div><b class="dco">:</b><div><span class="dg" id="cdm">${d.mm}</span><i>MINS</i></div></div></div><span class="dvan">${VAN}</span></div>`}
setInterval(()=>{const h=document.getElementById('cdh'),m=document.getElementById('cdm');if(h&&m){const d=dispatchInfo();h.textContent=d.hh;m.textContent=d.mm}},15000);
function mobPay(){if(!AGREE){shopMsg='Please tick the box to accept the terms and conditions.';render();setTimeout(()=>{const e=document.getElementById('agr');e&&e.scrollIntoView({block:'center',behavior:'smooth'})},60);return}checkoutWeb();setTimeout(()=>{const e=document.querySelector('.csum .err');if(e&&e.textContent)e.scrollIntoView({block:'center',behavior:'smooth'})},250)}
function applyVoucher(){VBAD='';shopMsg='';requote(true)}
async function checkoutWeb(){
 const d=DEL;shopMsg='';
 if(!sess&&!/^\S+@\S+\.\S+$/.test(d.email.trim()))shopMsg='Enter a valid email address.';
 else if(d.name.trim().length<2||d.phone.replace(/\D/g,'').length<7)shopMsg='Enter your full name and a phone number.';
 else if(d.house.trim().length<1)shopMsg='Enter your house number or name.';
 else if(d.line1.trim().length<3||d.town.trim().length<2)shopMsg='Enter your street and town or city.';
 else if(!/^[A-Za-z]{1,2}[0-9][A-Za-z0-9]? ?[0-9][A-Za-z]{2}$/.test(d.postcode.trim()))shopMsg='Enter a valid UK postcode.';
 else if(!AGREE)shopMsg='Please tick the box to accept the terms and conditions.';
 if(shopMsg)return render();
 busy=true;render();toast('Taking you to secure payment…');
 const k=cartKey(),vOk=QUOTE&&QUOTE.key===k&&QUOTE.voucher_code?QUOTE.voucher_code:'';
 try{sessionStorage.setItem('stcart',JSON.stringify({CART,DEL,VOUCHER}))}catch(e){}
 const r=await fnCall({action:'web',email:d.email.trim(),lines:cartLines(),voucher:vOk,delivery:{...d,line1:d.house.trim()+' '+d.line1.trim()}});busy=false;
 if(r.error){shopMsg=r.error;return render()}
 if(r.data.free){THANKS=true;CART={0:0,1:0,2:0,3:0,4:0,5:0};QUOTE=null;toast('Thank you. Your order is confirmed.');route='main';try{history.pushState(null,'','/')}catch(e){}await load();return}
 location.assign(r.data.url)}

/* ---------- lab ---------- */
/* ---------- lab: queue ---------- */
let ADDR=[],PRB=null,PP={},ADR={},LTAB=null,LSEL=new Set(),RECENT=[],RES=null,SHOWC=false;
const H24=864e5,STG=[['registered','To receive'],['received','Received'],['analysis','In analysis'],['ready','Completed']];
const shortName=n=>{const p=String(n||'').trim().split(/\s+/).filter(Boolean);return p.length<2?(p[0]||'–'):p[0]+' '+p[p.length-1][0].toUpperCase()+'.'};
const fmtDur=ms=>{const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h>0?h+'h '+String(m).padStart(2,'0')+'m':m+'m'};
const fmtShort=t=>t?new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'–';
function labKits(){const g={},T={};TL.forEach(t=>T[t.code]=t);
 LQ.forEach(r=>{const k=g[r.code]=g[r.code]||{code:r.code,status:r.status,name:r.customer_name,n:0};k.n++});
 return Object.values(g).map(k=>{const t=T[k.code]||{};return{...k,reg:t.registered_at,rec:t.received_at,ana:t.analysis_at,done:t.completed_at}})}
function dueState(k){if(!(k.status==='received'||k.status==='analysis')||!k.rec)return null;const ms=new Date(k.rec).getTime()+H24-Date.now();
 return ms<0?{c:'red',t:'Overdue by '+fmtDur(-ms),ms}:ms<4*36e5?{c:'amb',t:fmtDur(ms)+' left',ms}:{c:'grn',t:fmtDur(ms)+' left',ms}}
const chipH=k=>{const d=dueState(k);return d?`<span class="dchip ${d.c}">${d.t}</span>`:''};
function lab(){if(LV)return labDetail();
 const ks=labKits(),by={registered:[],received:[],analysis:[],ready:[]};ks.forEach(k=>by[k.status]&&by[k.status].push(k));
 const srt=(x,f)=>x.sort((p,q)=>(p[f]?new Date(p[f]).getTime():9e15)-(q[f]?new Date(q[f]).getTime():9e15));
 srt(by.registered,'reg');srt(by.received,'rec');srt(by.analysis,'rec');by.ready.sort((p,q)=>new Date(q.done||0)-new Date(p.done||0));
 const tab=LTAB||['analysis','received','registered'].find(s=>by[s].length)||'ready',list=by[tab].slice(0,100);
 const dl=[...by.received,...by.analysis].map(dueState).filter(Boolean),over=dl.filter(d=>d.c==='red').length,soon=dl.filter(d=>d.c==='amb').length,ok=dl.filter(d=>d.c==='grn').length;
 const bulk=tab==='registered'||tab==='received',selN=list.filter(k=>LSEL.has(k.code)).length;
 const act=k=>k.status==='registered'?`<button class="s" onclick="advMany([${A(k.code)}])">Confirm receipt</button>`:k.status==='received'?`<button class="s" onclick="advMany([${A(k.code)}])">Start analysis</button> <button class="p" style="margin:0" onclick="openKit(${A(k.code)})">Open kit</button>`:`<button class="p" style="margin:0" onclick="openKit(${A(k.code)})">Open kit</button>`;
 const when=k=>fmtShort(tab==='registered'?k.reg:tab==='ready'?k.done:k.rec);
 const rows=list.map(k=>`<tr>${bulk?`<td style="width:34px"><input type="checkbox" aria-label="Select ${esc(k.code)}" ${LSEL.has(k.code)?'checked':''} onchange="selK(${A(k.code)},this.checked)"></td>`:''}<td class="code"><a href="#" onclick="openKit(${A(k.code)});return false">${esc(k.code)}</a></td><td>${esc(shortName(k.name))}</td><td>${k.n} sample${k.n>1?'s':''}</td><td>${when(k)}</td><td>${chipH(k)}</td><td style="text-align:right;white-space:nowrap">${act(k)}</td></tr>`).join('');
 const cards=list.map(k=>{const d=dueState(k);return `<div class="lcard ${d?d.c:''}"><div class="lch"><a class="code" href="#" onclick="openKit(${A(k.code)});return false">${esc(k.code)}</a>${chipH(k)}</div><div>${esc(shortName(k.name))}</div><div class="hint" style="margin:2px 0 12px">${k.n} sample${k.n>1?'s':''} · ${tab==='registered'?'registered':tab==='ready'?'completed':'received'} ${when(k)}</div>${act(k)}</div>`}).join('');
 return `<h2 class="ptitle">Lab queue</h2><p class="psub">Receive parcels, track the 24-hour deadline and upload results.</p>
 <div class="rcv"><label for="rc">Receive a parcel: scan or type the kit code, then press Enter</label><div class="row"><input id="rc" class="grow" placeholder="e.g. AB2-V9S" autocomplete="off" autocapitalize="characters" onkeydown="if(event.key==='Enter')receiveCode()"><button class="p" style="margin:0" onclick="receiveCode()">Receive</button></div>${RECENT.length?`<p class="ok">✓ Received: ${RECENT.map(r=>esc(r.code)+' at '+r.t).join(' · ')}</p>`:''}</div>
 <div class="row noprint" style="margin:0 0 12px"><button class="s" style="margin:0" onclick="worklist()">Print today’s worklist</button><label class="s filebtn" for="mp" style="margin:0">Upload several PDFs</label><input id="mp" type="file" multiple accept="application/pdf" onchange="multiPdf(this)" style="position:absolute;left:-9999px"><span class="hint" style="margin:0">Name each PDF with its kit code (e.g. WZY-BGM.pdf) and we attach it to the right kit.</span></div>
 <div class="dls"><div class="dl red"><b>${over}</b>Overdue (past 24 hours)</div><div class="dl amb"><b>${soon}</b>Due within 4 hours</div><div class="dl grn"><b>${ok}</b>On track</div></div>
 <div class="chips" role="tablist" aria-label="Stage" style="margin-bottom:12px">${STG.map(([s,l])=>`<button class="chip ${tab===s?'on':''}" role="tab" aria-selected="${tab===s}" onclick="LTAB=${A(s)};LSEL.clear();render()">${l} <span class="cnt">${by[s].length}</span></button>`).join('')}</div>
 ${bulk&&list.length?`<p style="margin:0 0 10px"><button class="s" onclick="selAll(${A(tab)})">${selN===list.length?'Clear selection':'Select all'}</button> <button class="p" style="margin:0" ${selN?'':'disabled'} onclick="advMany([...LSEL])">${tab==='registered'?'Confirm receipt':'Start analysis'} for ${selN} selected</button></p>`:''}
 ${list.length?`<div class="panel ltab"><div class="scroll"><table style="min-width:760px"><tr>${bulk?'<th></th>':''}<th>Kit</th><th>Customer</th><th>Samples</th><th>${tab==='registered'?'Registered':tab==='ready'?'Completed':'Received'}</th><th>Time left (24 hours)</th><th></th></tr>${rows}</table></div></div><div class="lcards">${cards}</div>`:'<div class="panel"><p>Nothing here.</p></div>'}
 <p class="hint">${tab==='ready'?'Showing the latest 100 completed kits. ':''}Names only here. Phone and email are on the kit page.</p>${monthlyPanel()}`}
function selK(c,on){on?LSEL.add(c):LSEL.delete(c);render()}
function selAll(t){const codes=labKits().filter(k=>k.status===t).map(k=>k.code),all=codes.every(c=>LSEL.has(c));codes.forEach(c=>all?LSEL.delete(c):LSEL.add(c));render()}
async function advMany(codes){let n=0;for(const c of codes){const r=await rpc('lab_advance',{p_code:c});if(!r)break;n++}LSEL.clear();if(n)toast(n+(n>1?' kits':' kit')+' updated');await load();if(LV)await reloadKit()}
async function receiveCode(){const el=$('#rc'),c=normCode(el.value);if(!c)return;const k=labKits().find(x=>x.code===c);
 if(!k){toast('Kit '+c+' is not in the queue. Check the code, and that the customer has registered it.');return el.select()}
 if(k.status!=='registered'){toast(c+' is already marked as '+LBL[k.status].toLowerCase());return el.select()}
 const r=await rpc('lab_advance',{p_code:c});if(!r)return;RECENT.unshift({code:c,t:new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})});RECENT=RECENT.slice(0,5);
 await load();setTimeout(()=>{const e=$('#rc');if(e)e.focus()},30)}
function labMonthly(nm){return MONTHS(nm).map(m=>{const c=f=>TL.filter(k=>mk(k[f])===m),d=c('completed_at');return{month:m,registered:c('registered_at').length,received:c('received_at').length,analysis:c('analysis_at').length,completed:d.length,samples:d.reduce((a,k)=>a+k.samples,0),detected:d.reduce((a,k)=>a+k.detected,0)}})}
function monthlyPanel(){const R=labMonthly(12).reverse();
 return `<div class="panel"><h2>Monthly summary</h2><p class="sub">Each column counts the kits whose step happened in that month. “Samples completed” is the number of tests with results delivered, which is the usual basis for invoicing.</p><div class="scroll"><table><tr><th>Month</th><th class="n">Kits registered</th><th class="n">Received at lab</th><th class="n">Analysis started</th><th class="n">Results completed</th><th class="n">Samples completed</th></tr>${R.map(r=>`<tr><td>${mLabel(r.month)}</td><td class="n">${r.registered}</td><td class="n">${r.received}</td><td class="n">${r.analysis}</td><td class="n">${r.completed}</td><td class="n"><b>${r.samples}</b></td></tr>`).join('')}</table></div><button class="p" onclick="labXlsx()">Download Excel</button></div>`}
async function labXlsx(){try{await loadLib('vendor/xlsx.min.js')}catch(e){return toast('Excel export is unavailable right now')}
 const wb=XLSX.utils.book_new(),add=(nm,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r.length?r:[{}]),nm);
 add('Monthly summary',labMonthly(24).reverse().map(r=>({Month:mLabel(r.month),'Kits registered':r.registered,'Received at lab':r.received,'Analysis started':r.analysis,'Results completed (kits)':r.completed,'Samples completed':r.samples,'Samples with asbestos detected':r.detected})));
 add('Completed tests',TL.filter(k=>k.completed_at).map(k=>({'Kit code':k.code,Samples:k.samples,'Samples with asbestos detected':k.detected,Registered:fmtD(k.registered_at),Received:fmtD(k.received_at),Completed:fmtD(k.completed_at),'Month completed':mLabel(mk(k.completed_at))})));
 XLSX.writeFile(wb,'lab-summary-'+new Date().toISOString().slice(0,10)+'.xlsx')}

/* ---------- lab: one kit with its audit trail ---------- */
async function openKit(c){const r=await rpc('lab_kit_detail',{p_code:c});if(!r)return;if(!r.d)return toast('Kit not found');LV=r.d;window.scrollTo(0,0);render()}
async function reloadKit(){if(!LV)return;const r=await rpc('lab_kit_detail',{p_code:LV.kit.code});if(r&&r.d){LV=r.d;render()}}
async function openPdf(p){const w=window.open('','_blank');const r=await sb.storage.from('reports').createSignedUrl(p,300);if(r.error){if(w)w.close();return toast('Could not open the PDF')}if(w)w.location=r.data.signedUrl;else location.assign(r.data.signedUrl)}
async function addNoteD(){const v=($('#dn').value||'').trim();if(!v)return toast('Type a note first');if(await rpc('lab_add_note',{p_code:LV.kit.code,p_note:v})){toast('Note added');await reloadKit()}}
const NOTE_T=['Package damp','Package damaged on arrival','Sample too small','Sample bag open','Label unreadable','Extra material in the bag','Customer contacted by phone'];
const PROBS=['Package damaged or leaking','Sample too small','No sample in the bag','Label missing or unreadable','Contaminated or mixed with other material','Not a suitable material to test','Bag open or torn'];
function openProblem(){PRB={code:LV.kit.code,rows:{},busy:false};render()}
function probPanel(d){const rows=(d.samples||[]).filter(s=>!s.problem&&s.found===null||false).map(s=>{const r=PRB.rows[s.no]||{on:false,reason:'',detail:''};
 return `<div class="pbrow ${r.on?'on':''}"><label class="ckl"><input type="checkbox" ${r.on?'checked':''} onchange="PRB.rows[${s.no}]=Object.assign(PRB.rows[${s.no}]||{reason:'',detail:''},{on:this.checked});render()"><span><b>Sample ${s.no}</b>: ${esc(s.location)} · ${esc(s.material)}</span></label>${r.on?`<label>Reason</label><select onchange="PRB.rows[${s.no}].reason=this.value;render()"><option value="">Choose a reason…</option>${PROBS.concat(['Other']).map(x=>`<option ${r.reason===x?'selected':''}>${esc(x)}</option>`).join('')}</select>${r.reason==='Other'?`<label>Describe the problem</label><input maxlength="200" value="${esc(r.detail)}" oninput="PRB.rows[${s.no}].detail=this.value">`:`<label>Extra detail (optional)</label><input maxlength="200" value="${esc(r.detail)}" oninput="PRB.rows[${s.no}].detail=this.value">`}`:''}</div>`}).join('');
 const sel=Object.entries(PRB.rows).filter(([n,r])=>r.on),ok=sel.length&&sel.every(([n,r])=>r.reason&&(r.reason!=='Other'||r.detail.trim().length>=3));
 return `<div class="panel" style="border-left:6px solid #F5B301"><h3>Sample problem</h3><p class="hint" style="margin-top:0">Tick each sample that cannot be tested and choose the reason. We email the customer and add a free replacement kit (${sel.length||'…'}-sample) to their account for dispatch.</p>${rows||'<p class="hint">No samples left to mark.</p>'}<p><button class="p" ${ok&&!PRB.busy?'':'disabled'} onclick="sendProblem()">Report ${sel.length||''} problem${sel.length===1?'':'s'} and send the replacement</button> <button class="s" onclick="PRB=null;render()">Cancel</button></p></div>`}
async function sendProblem(){const P=PRB;P.busy=true;render();const list=Object.entries(P.rows).filter(([n,r])=>r.on).map(([n,r])=>({sample_no:+n,reason:r.reason,detail:r.detail.trim()}));
 const r=await rpc('lab_report_problem',{p_code:P.code,p_problems:list});if(!r){P.busy=false;return render()}
 const em=await opsCall({action:'problem_email',code:P.code});PRB=null;
 toast(em.error||!em.data.sent?'Problem recorded and the replacement created, but the email could not be sent.':'Problem recorded. The customer has been emailed and a free kit is ready to dispatch.');await load();await reloadKit()}
function worklist(){printing={type:'worklist'};render();window.scrollTo(0,0)}
async function multiPdf(el){const fs=[...el.files];el.value='';if(!fs.length)return;const kits=labKits().filter(k=>k.status==='received'||k.status==='analysis'),codes=kits.map(k=>k.code);let ok=0,bad=[];
 for(const f of fs){const n=f.name.toUpperCase().replace(/[^A-Z0-9]/g,'');const hits=codes.filter(c=>n.includes(c.replace(/-/g,'')));
  if(f.type!=='application/pdf'||f.size>1e7||hits.length!==1){bad.push(f.name+(hits.length>1?' (matches several kits)':hits.length?'':' (no kit code found in the name)'));continue}
  const path=`${hits[0]}/${Date.now()}-${ok}.pdf`;const u=await sb.storage.from('reports').upload(path,f,{contentType:'application/pdf'});if(u.error){bad.push(f.name+' ('+u.error.message+')');continue}
  const r=await sb.rpc('lab_pending_pdf_set',{p_code:hits[0],p_path:path,p_name:f.name});if(r.error){bad.push(f.name+' ('+r.error.message+')');continue}ok++}
 await load();toast(ok+' PDF'+(ok===1?'':'s')+' matched and attached'+(bad.length?'. Not matched: '+bad.join(', '):''))}
const VKIND={results:'Original results PDF',replacement:'Replacement PDF (correction)'};
function resInit(d){const c=d.kit.code;if(RES&&RES.code===c)return;const v={};(d.samples||[]).filter(s=>!s.problem).forEach(s=>v[s.no]={found:null,type:''});RES={code:c,mode:'new',v,file:null,reason:'',ok:false}}
function startFix(){const d=LV,v={};(d.samples||[]).filter(s=>!s.problem).forEach(s=>v[s.no]={found:s.found,type:s.type||''});RES={code:d.kit.code,mode:'fix',v,file:null,reason:'',ok:false};render()}
function setFound(n,f){RES.v[n]={found:f,type:f?RES.v[n].type:''};RES.ok=false;render()}
function setType(n,t){RES.v[n].type=t;RES.ok=false;render()}
function pickFile(el){const f=el.files[0];if(!f)return;if(f.type!=='application/pdf'||f.size>1e7){el.value='';return toast('Choose the lab’s PDF report (under 10 MB)')}RES.file=f;RES.ok=false;render()}
function nameOk(){return !!RES.file&&RES.file.name.toUpperCase().replace(/[^A-Z0-9]/g,'').includes(RES.code.replace(/-/g,''))}
function canUp(){if(!RES)return false;const vs=Object.values(RES.v);if(!vs.length||vs.some(x=>x.found===null||(x.found&&!x.type)))return false;
 if(RES.mode==='new'&&!RES.file&&!PP[RES.code])return false;if(RES.mode==='fix'&&RES.reason.trim().length<3)return false;return RES.ok}
function syncUp(){const b=$('#upb');if(b)b.disabled=!canUp()}
async function submitRes(){if(!canUp())return;const R=RES,res=Object.entries(R.v).map(([n,x])=>({sample_no:+n,found:x.found,type:x.found?x.type:null}));let path=null;
 if(!R.file&&R.mode==='new'&&PP[R.code])path=PP[R.code].storage_path;
 if(R.file){path=`${R.code}/${Date.now()}.pdf`;const u=await sb.storage.from('reports').upload(path,R.file,{contentType:'application/pdf'});if(u.error)return toast(u.error.message)}
 const r=R.mode==='new'?await rpc('lab_submit_results',{p_code:R.code,p_results:res,p_pdf_path:path}):await rpc('lab_correct_results',{p_code:R.code,p_results:res,p_reason:R.reason.trim(),p_pdf_path:path});
 if(!r)return;RES=null;const em=await opsCall({action:'results_email',code:R.code,corrected:R.mode==='fix'});toast(R.mode==='new'?(em.error||!em.data.sent&&!em.data.already?'Results uploaded. The email to the customer could not be sent, so please tell them.':'Results uploaded and emailed to the customer'):(em.error||!em.data.sent?'Results corrected. The email to the customer could not be sent.':'Results corrected and the customer has been emailed'));await load();await reloadKit()}
function labDetail(){
 const d=LV,k=d.kit,c=d.customer,dt=t=>t?fmtDT(t):'–',ac=d.activity||[],find=w=>ac.find(x=>x.action==='status: '+w),rec=find('received'),ana=find('analysis'),V=d.versions||[];
 resInit(d);
 const ds=dueState({status:k.status,rec:rec&&rec.at});
 const tbl=x=>`<div class="scroll"><table style="min-width:0">${x}</table></div>`;
 const stepsD=[['Registered',k.registered_at,''],['Received at the lab',rec&&rec.at,rec&&rec.by?' by '+rec.by:''],['In analysis',ana&&ana.at,ana&&ana.by?' by '+ana.by:''],['Results uploaded',V[0]&&V[0].at,V[0]&&V[0].by?' by '+V[0].by:'']],cur=stepsD.findIndex(s=>!s[1]);
 const prog=`<div class="lsteps" aria-label="Progress">${stepsD.map((s,i)=>`<div><i class="${s[1]?'d':i===cur?'c':''}"></i><b>${s[0]}</b><span>${s[1]?esc(fmtShort(s[1])+s[2]):'Not yet'}</span></div>`).join('')}</div>`;
 const next=k.status==='registered'?`<button class="p" onclick="advMany([${A(k.code)}])">Confirm receipt</button>`:k.status==='received'?`<button class="p" onclick="advMany([${A(k.code)}])">Start analysis</button>`:'';
 const head=`<a href="#" class="back" onclick="LV=null;RES=null;render();return false">← Back to the lab queue</a><div class="lhead"><h1 class="code">${esc(k.code)}</h1>${tag({status:k.status})}${ds?`<span class="dchip ${ds.c}">${ds.t}</span>`:''}</div>
 <p class="sub">${c?esc(shortName(c.name))+' · ':''}${k.size}-sample kit</p>${prog}<p>${next||''} ${['registered','received','analysis'].includes(k.status)?`<button class="s" style="margin:0" onclick="openProblem()">Sample problem</button>`:''}</p>${PRB&&PRB.code===k.code?probPanel(d):''}`;
 const sampleRead=tbl(`<tr><th>Sample</th><th>Location</th><th>Material</th><th>Result</th></tr>`+(d.samples||[]).map(s=>`<tr><td>${s.no}</td><td>${esc(s.location)}</td><td>${esc(s.material)}</td><td>${s.problem?`<b style="color:#6B4500">Problem: ${esc(s.problem)}</b>${s.problem_detail?' ('+esc(s.problem_detail)+')':''}`:s.found===null?'Pending':s.found?`<b style="color:#B5141A">Asbestos detected</b>${s.type?' ('+esc(s.type)+')':''}`:'No asbestos detected'}</td></tr>`).join(''));
 const types=t=>[...new Set(['Chrysotile','Amosite','Crocidolite','Other asbestos type',...(t?[t]:[])])];
 const entry=(d.samples||[]).filter(s=>!s.problem).map(s=>{const x=RES.v[s.no]||{found:null,type:''};return `<div class="rsamp"><b>Sample ${s.no}: ${esc(s.location)}</b><div class="hint" style="margin:0 0 10px">${esc(s.material)}</div><div class="row"><button class="tg ${x.found===false?'on':''}" aria-pressed="${x.found===false}" onclick="setFound(${s.no},false)">None detected</button><button class="tg bad ${x.found===true?'on':''}" aria-pressed="${x.found===true}" onclick="setFound(${s.no},true)">Asbestos detected</button><select aria-label="Asbestos type, sample ${s.no}" ${x.found?'':'disabled'} onchange="setType(${s.no},this.value)" style="width:auto;margin:0"><option value="">${x.found?'Choose type…':'Type: not needed'}</option>${types(x.type).map(t=>`<option ${x.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div>`}).join('');
 const fx=RES.mode==='fix',nm=RES.file?esc(RES.file.name):'';
 const pdfBox=`<div class="panel"><h3>${fx?'New PDF report (optional)':'Results PDF'}</h3>${!RES.file&&!fx&&PP[k.code]?`<p class="ok">✓ A PDF from your batch upload is attached automatically: <b>${esc(PP[k.code].filename||'')}</b>. Choose a file below only to replace it.</p>`:''}<div class="pdfdrop"><span>${RES.file?`<b>${nm}</b><br><small>${Math.round(RES.file.size/1024)} KB · chosen just now</small>`:'No file chosen'}</span><label class="s filebtn" for="pf">${RES.file?'Choose a different file':'Choose PDF'}</label><input id="pf" type="file" accept="application/pdf" onchange="pickFile(this)" style="position:absolute;left:-9999px"></div>${RES.file?(nameOk()?'<p class="ok">✓ The file name contains this kit code.</p>':`<p class="warnp">⚠ The file name does not contain ${esc(k.code)}. Check it is the right report before you upload.</p>`):''}</div>`;
 const sumLines=(d.samples||[]).filter(s=>!s.problem).map(s=>{const x=RES.v[s.no]||{};return `<div class="lsum ${x.found===null?'':x.found?'bad':'ok'}"><b>Sample ${s.no}</b> ${esc(s.location)}<br><span>${x.found===null?'Choose a result':x.found?'Asbestos detected: '+(esc(x.type)||'choose a type'):'No asbestos detected'}</span></div>`}).join('');
 const aside=`<aside class="chk"><h3>Check before you ${fx?'save':'upload'}</h3><p class="hint" style="margin-top:0">The customer sees these results straight away and is emailed ${fx?'the corrected results':'the results with the PDF attached'}.</p>${sumLines}<p style="margin:10px 0 4px"><b>PDF:</b> ${RES.file?nm:fx?'unchanged':'none chosen'}</p>${fx?`<label for="why">Reason for the correction</label><input id="why" maxlength="200" value="${esc(RES.reason)}" placeholder="e.g. Sample 2 was entered wrongly" oninput="RES.reason=this.value;syncUp()">`:''}<label class="ckl"><input type="checkbox" ${RES.ok?'checked':''} onchange="RES.ok=this.checked;syncUp()"><span>I have checked these results ${fx?'and the reason':'against the PDF report'}.</span></label><button id="upb" class="p lbig" ${canUp()?'':'disabled'} onclick="submitRes()">${fx?'Save correction':'Upload results'}</button>${fx?`<button class="s" style="width:100%;margin:8px 0 0" onclick="RES=null;render()">Cancel</button>`:''}<p class="hint">Every change is recorded in the audit trail.</p></aside>`;
 const pdfs=V.length?tbl(`<tr><th>PDF</th><th>Uploaded</th><th>By</th><th></th></tr>`+V.map(v=>`<tr><td>${esc(VKIND[v.kind]||v.kind)}${v.path===d.current_pdf?' <span class="tag ready">Current</span>':''}</td><td>${dt(v.at)}</td><td>${esc(v.by||'')}</td><td><button class="s" style="margin:0" onclick="openPdf(${A(v.path)})">View PDF</button></td></tr>`).join('')):'<p class="hint">No PDF uploaded yet.</p>';
 const notes=(d.notes||[]).length?d.notes.map(n=>`<p style="margin:0 0 8px"><b>${esc(n.by||'')}</b> · ${dt(n.at)}<br>${esc(n.note)}</p>`).join(''):'<p class="hint">No notes yet.</p>';
 const audit=ac.length?tbl(ac.map(x=>`<tr><td style="width:190px">${dt(x.at)}</td><td>${esc(x.action)}</td><td>${esc(x.by||'system')}</td></tr>`).join('')):'<p class="hint">No activity yet.</p>';
 const entering=(k.status==='analysis'&&RES.mode==='new')||(k.status==='ready'&&RES.mode==='fix');
 const main=(entering?`<div class="panel"><h3>${fx?'Correct results':'Enter results'}</h3><p class="hint" style="margin-top:0">Take each result from the lab PDF.</p>${entry}</div>${pdfBox}`:`<div class="panel"><h3>Samples and results</h3>${sampleRead}${k.status==='ready'?`<p><button class="s" onclick="startFix()">Correct results</button></p>`:''}</div>`)+`<div class="panel"><h3>Results PDFs</h3><p class="hint" style="margin-top:0">Every PDF uploaded for this kit is kept, oldest first.</p>${pdfs}</div><div class="panel"><h3>Notes</h3>${notes}<div class="nchips">${NOTE_T.map((t,i)=>`<button type="button" onclick="$('#dn').value=NOTE_T[${i}];$('#dn').focus()">${esc(t)}</button>`).join('')}</div><div class="row"><input id="dn" class="grow" placeholder="Add a note" aria-label="Add a note"><button class="s" style="margin:0" onclick="addNoteD()">Add note</button></div></div><div class="panel"><h3>Audit trail</h3>${audit}</div>`;
 return `<div class="lhd">${head}</div><div class="lwrap"><div class="lmain">${main}</div>${entering?aside:''}</div>`}
