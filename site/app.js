/* Sample Trace – main site: sign-in, customer dashboard, shop, registration, lab. Admin screens are in admin.js. */
const SB_URL='https://kqixujrtmhnsnaqyxnrm.supabase.co',SB_KEY='sb_publishable_aLmy3N9YNRqSWYUhZcPaig_LccGsCd3';
const SITE='sampletrace.co.uk',FN='clever-processor',BUILD=30;
const sb=supabase.createClient(SB_URL,SB_KEY);
const $=s=>document.querySelector(s),qp=new URLSearchParams(location.search);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=x=>JSON.stringify(String(x)).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); // safe JS string inside an onclick="…"
const gbp=p=>'£'+((p||0)/100).toFixed(2).replace(/\.00$/,'');
const fmtD=t=>t?new Date(t).toLocaleDateString('en-GB'):'–';
const fmtDT=t=>t?new Date(t).toLocaleString('en-GB'):'–';
const LBL={unsold:'Not registered',awaiting_payment:'Awaiting payment',registered:'Registered',received:'Received at lab',analysis:'In analysis',ready:'Results ready'};
const IDX={awaiting_payment:-1,registered:0,received:1,analysis:2,ready:3};
const CHN={amazon:'Amazon',web:'Website',shop:'B&Q',free:'Free (agencies / other)'};
const tag=k=>`<span class="tag ${k.status==='ready'?'ready':k.status==='awaiting_payment'?'warn':''}">${LBL[k.status]}</span>`;
const steps=k=>`<div class="steps" aria-label="Progress">${[0,1,2,3].map(i=>`<i class="${i<=IDX[k.status]?'d':''}"></i>`).join('')}</div>`;

let sess=null,pend=null,msg='',view=null,draft=null,pg=null,printing=null,regDone=false,regPay=false,NEWREG=null,ready=false;
let MODE='test',SET={shipping_pence:0},PRICE={1:2900,2:4900,3:6900,4:8900,5:10900};
let CK=[],CORD=[],PROFILE={},LQ=[],LN=[],TL=[],showDone=false,EDIT=null,LV=null,cf='all',ctab='orders';
const BASETITLE=document.title;
let CART={1:0,2:0,3:0,4:0,5:0},VOUCHER=(qp.get('voucher')||'').toUpperCase(),VBAD='',QUOTE=null,qT=null,DEL={name:'',phone:'',line1:'',line2:'',town:'',postcode:''},shopMsg='',busy=false;
const ORDERED=qp.get('ordered'),CANCELLED=qp.get('cancelled'),PAID=qp.get('paid'),UNPAID=qp.get('unpaid');
let QCODE=normCode(qp.get('code')||''),tried=false,DLINK=null;
const ROUTES=['register','how','kits','faq','about','contact','signin'];
const routeFromPath=()=>{const m=(location.pathname.split('/')[1]||'').toLowerCase();if(ROUTES.includes(m))return m;if(m==='lab'||m==='admin')return 'signin';if(m&&m!=='index.html')return 'notfound';return(location.hash==='#register'||qp.get('code'))?'register':'main'};
let route=routeFromPath();

function normCode(s){s=String(s||'').toUpperCase().replace(/\s/g,'');if(/^[A-Z0-9]{3}-?[A-Z0-9]{3}$/.test(s)){s=s.replace('-','').replace(/[IL]/g,'1');return s.slice(0,3)+'-'+s.slice(3)}return s}
function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',t.length>40?8000:2600)}
const LIBS={};function loadLib(src){return LIBS[src]||(LIBS[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src+'?v='+BUILD;s.onload=ok;s.onerror=()=>{delete LIBS[src];no(new Error('Could not load '+src))};document.head.appendChild(s)}))}
async function rpc(fn,a){const r=await sb.rpc(fn,a);if(r.error){toast(r.error.message);return null}return{d:r.data}}
async function fetchAll(q){let out=[],i=0;for(;;){const r=await q().range(i,i+999);if(r.error){toast(r.error.message);return out}out=out.concat(r.data);if(r.data.length<1000)return out;i+=1000}}
async function fnCall(body){const r=await sb.functions.invoke(FN,{body});if(r.error){let m='Something went wrong. Please try again.';try{const b=await r.error.context.json();m=b.error||m}catch(e){}return{error:m}}return r.data?.error?{error:r.data.error}:{data:r.data}}

/* ---------- dates (shared by lab and admin) ---------- */
const MONTHS=n=>{const a=[],d=new Date();for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);a.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'))}return a};
const mk=t=>{if(!t)return null;const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const mLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'});

/* ---------- footer pages ---------- */
const PAGES={
 privacy:['Privacy policy','<p>We collect your email address, name, phone number, delivery address, sample locations and results so we can deliver your kit and your test. Results are shown only to the person who registered the kit. The laboratory sees your kit code and sample details, and also your name, email address and phone number so they can send you your results and contact you about your kit. Payments are handled by Stripe; we never see or store your card details. You can ask us to delete your data at any time.</p>'],
 terms:['Terms and conditions','<p>Placeholder: terms of sale, delivery, voucher terms, safe sampling instructions, limits of the service, refunds and liability.</p>'],
 cookies:['Cookies','<p>This site only uses browser storage that is needed to keep you signed in. It does not use advertising or analytics cookies.</p>']};
const page=()=>{const p=PAGES[pg];return `<div class="panel"><button class="s" onclick="pg=null;render()">Back</button><h2 style="margin-top:12px">${p[0]}</h2>${p[1]}<div class="note">Check this wording before launch.</div></div>`};

/* ---------- boot, sign-in ---------- */
async function boot(){
 try{const s=await sb.rpc('site_settings');if(s.data){MODE=s.data.mode;SET=s.data}}catch(e){}
 try{const pr=await sb.from('prices').select('size,pence');(pr.data||[]).forEach(p=>PRICE[p.size]=p.pence)}catch(e){}
 try{const {data}=await sb.auth.getSession();if(data.session)await setUser(data.session.user);else{ready=true;render()}}catch(e){ready=true;render()}
 sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&sess){sess=null;render()}});
 if(ORDERED||CANCELLED||PAID||UNPAID)try{history.replaceState(null,'','/')}catch(e){}
}
let idleT;function bump(){clearTimeout(idleT);if(sess&&sess.role!=='customer')idleT=setTimeout(()=>{toast('You were signed out after 30 minutes of inactivity.');signOut()},30*60*1000)}
['click','keydown','touchstart'].forEach(e=>addEventListener(e,bump,{passive:true}));
async function setUser(u){try{await sb.rpc('claim_staff')}catch(e){}const r=await sb.from('staff').select('role').eq('user_id',u.id).maybeSingle();if(r.error)toast('Role check failed: '+r.error.message);sess={id:u.id,email:u.email,role:r.data?.role||'customer'};bump();await load()}
async function signOut(){await sb.auth.signOut();sess=null;VIEWAS=null;EDIT=null;NEWREG=null;LV=null;route='main';try{history.pushState(null,'','/')}catch(e){}ctab='orders';view=null;draft=null;pg=null;printing=null;msg='';CK=[];CORD=[];LQ=[];render()}
function login(){
 return `<div class="panel loginbox"><p class="sub" style="margin-bottom:8px">No password needed. We email you a 6-digit code.</p>${pend?`<p>We sent a code to <b>${esc(pend)}</b>. It can take a minute to arrive.</p><label for="o">6-digit code</label><input id="o" inputmode="numeric" maxlength="8" autocomplete="one-time-code" onkeydown="if(event.key==='Enter')verifyCode()"><button class="p" onclick="verifyCode()">Sign in</button> <button class="s" onclick="pend=null;msg='';render()">Use a different email</button>`:`<label for="em">Email address</label><input id="em" type="email" autocomplete="email" onkeydown="if(event.key==='Enter')sendCode()"><button class="p" onclick="sendCode()">Email me a code</button>`}<div class="err">${esc(msg)}</div></div>`}
async function sendCode(){const e=$('#em').value.trim().toLowerCase();msg='';
 if(!/^\S+@\S+\.\S+$/.test(e)){msg='Enter a valid email address.';return render()}
 const {error}=await sb.auth.signInWithOtp({email:e,options:{shouldCreateUser:true}});
 if(error)msg='We couldn’t send the code. Please try again in a minute.';else pend=e;render()}
async function verifyCode(){const {data,error}=await sb.auth.verifyOtp({email:pend,token:$('#o').value.trim(),type:'email'});
 if(error){msg='That code isn’t right or has expired.';return render()}
 pend=null;msg='';await setUser(data.user);if(route==='signin'){route='main';try{history.pushState(null,'','/')}catch(e){}render()}toast('Signed in')}
function setRoute(r){NAVOPEN=false;NEWREG=null;LV=null;QCODE='';route=r;regDone=false;draft=null;msg='';view=null;pg=null;try{history.pushState(null,'','/'+(r==='main'?'':r))}catch(e){}render()}
addEventListener('popstate',()=>{route=routeFromPath();NAVOPEN=false;render()});

/* ---------- loading data ---------- */
let VIEWAS=null;const vrole=()=>sess?(sess.role==='admin'&&VIEWAS)||sess.role:null;
function matChg(i){const s=$('#m'+i),o=$('#mo'+i);const on=s.value.startsWith('Other');o.style.display=on?'block':'none';if(on)o.focus()}
function goArea(){if(VIEWAS)setView(null);else setRoute('main')}
function setView(v){VIEWAS=v||null;NEWREG=null;LV=null;route='main';ctab='orders';view=null;draft=null;msg='';NAVOPEN=false;window.scrollTo(0,0);load()}
async function load(){
 if(sess){try{
  if(vrole()==='customer'){
   const[k,o,p]=await Promise.all([
    sb.from('kits').select('code,size,status,registered_at,order_id,samples(sample_no,location,material,asbestos_found,asbestos_type),reports(storage_path)').eq('owner_id',sess.id).order('registered_at',{ascending:false,nullsFirst:true}),
    sb.from('orders').select('id,ref,status,lines,units,subtotal_pence,discount_pence,shipping_pence,total_pence,voucher_code,created_at,paid_at,dispatched_at').eq('user_id',sess.id).in('status',['paid','dispatched']).order('created_at',{ascending:false}),
    sb.from('customers').select('full_name,phone').eq('user_id',sess.id).maybeSingle()]);
   CK=k.data||[];CORD=o.data||[];PROFILE=p.data||{};
   if(!DEL.name&&PROFILE.full_name)DEL.name=PROFILE.full_name;if(!DEL.phone&&PROFILE.phone)DEL.phone=PROFILE.phone;
  }else if(vrole()==='lab'){
   const[r,n,tl]=await Promise.all([sb.from('lab_queue').select('*'),sb.from('lab_notes').select('*').order('created_at'),sb.rpc('lab_timeline')]);
   LQ=r.data||[];LN=n.data||[];TL=tl.data||[];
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
 $('#app').className=mk?'site':sess&&vrole()==='admin'&&!pg&&!printing?'wide':'';
 if(!printing)document.title=BASETITLE;
 $('#app').innerHTML=pg?page():printing?sheet():!ready?'<p class="sub" style="padding:24px">Loading…</p>':route==='register'?regPage():dash?({customer,admin,lab})[vrole()]():sitePage(route);
 $('#foot').innerHTML=siteFoot();
 if(printing&&!pg)drawQR();
 if(typeof adminPost==='function')adminPost();
}
function drawQR(){document.querySelectorAll('.qr').forEach(e=>{try{const q=qrcode(0,'M');q.addData(e.dataset.u);q.make();e.innerHTML=q.createSvgTag({cellSize:2,margin:0,scalable:true})}catch(x){e.textContent='QR'}})}

/* ---------- customer dashboard ---------- */
const n=(f)=>CK.filter(f).length;
function customer(){
 const v=view&&CK.find(k=>k.code===view);if(v)return detail(v);
 const first=(PROFILE.full_name||'').split(' ')[0],ready=CK.filter(k=>k.status==='ready'),oids=new Set(CORD.map(o=>o.id)),other=CK.filter(k=>k.status!=='ready'&&!(k.order_id&&oids.has(k.order_id)));
 const tabs=[['orders','My orders'],['results','Results'+(ready.length?' ('+ready.length+')':'')]];
 const body=ctab==='results'?`<div class="panel"><h2>Results</h2>${ready.length?`<div class="scroll"><table><tr><th>Code</th><th>Samples</th><th></th></tr>${ready.map(k=>`<tr><td class="code">${esc(k.code)}</td><td>${k.size}</td><td><button class="p" style="margin:0" onclick="view=${A(k.code)};render()">View results</button></td></tr>`).join('')}</table></div>`:emptyCat('think','No results yet. We’ll show them here as soon as the lab has finished testing your samples.')}</div>`
 :`<div class="two">${draft?regForm():regStart()}${shopPanel()}</div>
 <div class="panel" id="orders" style="margin-top:16px"><h2>My orders</h2>${CORD.length?CORD.map(orderCard).join(''):emptyCat('sleep','No orders yet.')}</div>
 ${other.length?`<div class="panel"><h2>Other kits</h2><div class="scroll"><table><tr><th>Code</th><th>Samples</th><th>Status</th><th></th></tr>${other.map(k=>`<tr><td class="code">${esc(k.code)}</td><td>${k.size}</td><td>${tag(k)}</td><td><button class="s" onclick="view=${A(k.code)};render()">Open</button>${k.status==='awaiting_payment'?` <button class="p" style="margin:0" onclick="payNow(${A(k.code)})">Pay now</button>`:''}</td></tr>`).join('')}</table></div></div>`:''}`;
 return `<h2>${first?'Hello, '+esc(first):'Your account'}</h2>${banner()}
 <div class="filters" style="margin-bottom:12px"><div class="row">${tabs.map(([k,l])=>`<button class="${ctab===k?'p':'s'}" style="margin:0 6px 0 0" onclick="ctab=${A(k)};render()">${esc(l)}</button>`).join('')}</div></div>${body}`}
async function regKit(c){QCODE=c;msg='';await prefill();render();window.scrollTo({top:0,behavior:'smooth'})}
function banner(){
 if(ORDERED)return `<div class="note ok" style="margin:0 0 12px;"><div>Thank you for your order <b>${esc(ORDERED)}</b>. We’re confirming your payment and have emailed you a receipt. It will appear under My orders in a few seconds.</div></div>`;
 if(CANCELLED)return `<div class="note" style="margin:0 0 12px">Your payment wasn’t completed and you haven’t been charged. Your basket is below if you’d like to try again.</div>`;
 if(PAID)return `<div class="note ok" style="margin:0 0 12px">Thank you. Your payment is being confirmed and your kit status will update in a few seconds.<br><b>What to do next:</b> follow the leaflet in your kit, collect your samples and post them to our laboratory. Postage to the lab is free. Open your kit below to see the full steps.</div>`;
 if(UNPAID)return `<div class="note" style="margin:0 0 12px">Payment wasn’t completed. You can pay any time from My kits.</div>`;
 return ''}
function orderCard(o){
 const st=o.status==='dispatched'?`<span class="tag ready">Dispatched ${fmtD(o.dispatched_at)}</span>`:`<span class="tag warn">Being prepared</span>`;
 return `<div class="order"><h3>${esc(o.ref)} ${st}</h3><p class="sub" style="margin:0 0 6px">Ordered ${fmtD(o.paid_at||o.created_at)}</p><div>${(o.lines||[]).map(l=>`${l.qty} × ${l.size}-sample kit`).join('<br>')}</div>
 <dl class="kv"><dt>Total</dt><dd>${gbp(o.total_pence)}${o.discount_pence>0?` (voucher ${esc(o.voucher_code)} saved ${gbp(o.discount_pence)})`:''}</dd></dl>
 ${orderKits(o)}${o.status==='dispatched'?'<p class="hint">Your kit is on its way. When it arrives, register it so we know where each sample was taken.</p>':'<p class="hint">We’ll email you as soon as it’s dispatched.</p>'}</div>`}
function orderKits(o){const L=CK.filter(k=>k.order_id===o.id);if(!L.length)return '';
 return `<div class="scroll"><table><tr><th>Kit code</th><th>Samples</th><th>Status</th><th></th></tr>${L.map(k=>`<tr><td class="code">${esc(k.code)}</td><td>${k.size}</td><td>${k.status==='unsold'?'<span class="tag warn">Needs registering</span>':tag(k)}</td><td>${k.status==='unsold'?`<button class="p" style="margin:0" onclick="regKit(${A(k.code)})">Register kit</button>`:`<button class="s" onclick="view=${A(k.code)};render()">Open</button>`}</td></tr>`).join('')}</table></div>`}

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
 ${Array.from({length:k.size},(_,i)=>`<fieldset style="border:1px solid var(--line);border-radius:6px;margin:10px 0"><legend>Sample ${i+1}</legend><label for="l${i}">Location</label><input id="l${i}" placeholder="e.g. Kitchen floor tiles"><label for="m${i}">Material</label><select id="m${i}" onchange="matChg(${i})"><option>Floor tile</option><option>Vinyl or lino flooring</option><option>Floor adhesive or bitumen</option><option>Ceiling board</option><option>Textured coating (Artex)</option><option>Ceiling tile</option><option>Wall panel or board</option><option>Cement sheet</option><option>Roof sheet or corrugated cement</option><option>Soffit or fascia</option><option>Gutter or downpipe</option><option>Pipe lagging</option><option>Pipe insulation board</option><option>Boiler or flue</option><option>Loose fill insulation</option><option>Fire door or fire board</option><option>Roofing felt</option><option>Sealant, putty or mastic</option><option>Gasket, rope or tape</option><option>Plaster</option><option>Other (please describe)</option></select><input id="mo${i}" maxlength="80" placeholder="Type the material" style="display:none;margin-top:8px" aria-label="Material (other)"></fieldset>`).join('')}
 <div class="note">${shop?`This kit was free. Pay ${gbp(PRICE[k.size])} now to register it. You’ll be taken to a secure Stripe payment page next.`:'No payment is needed to register this kit.'}</div>
 <button class="p" onclick="finish()">${shop?'Continue to payment':'Register kit'}</button> <button class="s" onclick="draft=null;msg='';render()">Cancel</button><div class="err">${esc(msg)}</div></div>`}
async function finish(){const k=draft,sm=[],nm=$('#nm').value.trim(),ph=$('#ph').value.trim();
 if(nm.length<2||ph.replace(/\D/g,'').length<7){msg='Enter your full name and a phone number.';return render()}
 for(let i=0;i<k.size;i++){const l=$('#l'+i).value.trim();if(!l){msg='Enter a location for every sample.';return render()}let m=$('#m'+i).value;if(m.startsWith('Other')){m=$('#mo'+i).value.trim();if(!m){msg='Type the material for sample '+(i+1)+'.';return render()}}sm.push({location:l,material:m})}
 const r=await rpc('register_kit',{p_code:k.code,p_samples:sm,p_name:nm,p_phone:ph});if(!r)return;
 if(r.d==='invalid'){draft=null;msg='That code isn’t valid or has already been registered.';return render()}
 if(r.d==='locked'){draft=null;msg='Too many attempts. Please wait 15 minutes and try again.';return render()}
 regPay=r.d==='awaiting_payment';draft=null;msg='';QCODE='';regDone=true;if(regPay){await load();return payNow(k.code)}
 NEWREG=k.code;regDone=false;route='main';try{history.pushState(null,'','/')}catch(e){}view=k.code;window.scrollTo(0,0);await load()}
function regPage(){
 if(!sess)return `<h2>Register your kit</h2>${login()}`;
 return `<h2>Register your kit</h2><p class="sub">Signed in as ${esc(sess.email)}. ${sess.role!=='customer'?`<button class="s" onclick="goArea()">Go to the ${sess.role} area</button>`:''}</p>${regDone?`<div class="panel"><h2>Kit registered</h2><p>${regPay?'Thank you. Your kit is registered. Taking you to secure payment now. If nothing happens, choose Track my kits and then Pay now.':'Thank you. Post your samples to the lab. You can follow progress from your account.'}</p><button class="p" onclick="setRoute('main')">Track my kits</button></div>`:''}${draft?regForm():regStart()}`}
async function payNow(c){toast('Taking you to secure payment…');const r=await fnCall({action:'shop',code:c});if(r.error)return toast(r.error);location.assign(r.data.url)}
function nextSteps(k){return `<div class="panel next"><h2>What to do next</h2><ol class="nx"><li><b>Follow the leaflet in your kit.</b> It explains how to collect your ${k.size>1?k.size+' samples':'sample'} safely. Please read it all before you start.</li><li><b>Collect your ${k.size>1?'samples':'sample'}</b> from the ${k.size>1?'places':'place'} you told us about, and seal ${k.size>1?'each one':'it'} as the leaflet shows.</li><li><b>Post ${k.size>1?'them':'it'} to our laboratory.</b> Postage to the lab is free.</li><li><b>See your results here.</b> Come back to this page and sign in. Your results appear here 24 hours after your ${k.size>1?'samples arrive':'sample arrives'} at the lab.</li></ol><p class="hint">Keep your kit code <b class="code">${esc(k.code)}</b> safe. If you have any questions, contact us at hello@sampletrace.co.uk.</p></div>`}
function detail(k){const S=[...(k.samples||[])].sort((a,b)=>a.sample_no-b.sample_no),rp=Array.isArray(k.reports)?k.reports[0]:k.reports;
 return (NEWREG===k.code?`<div class="panel thanks"><h2>Thank you for registering your kit</h2><p>Your kit <b class="code">${esc(k.code)}</b> is registered. We have the details of where each sample will be taken from.</p></div>`:'')+(k.status==='registered'?nextSteps(k):'')+`<div class="panel"><button class="s" onclick="NEWREG=null;view=null;render()">Back</button><h2 style="margin-top:12px"><span class="code">${esc(k.code)}</span></h2><p class="sub">${k.size} sample${k.size>1?'s':''}</p>${steps(k)}<p>${tag(k)}</p>
 <div class="scroll"><table><tr><th>Sample</th><th>Material</th><th>Result</th></tr>${S.map(s=>`<tr><td>${s.sample_no}. ${esc(s.location)}</td><td>${esc(s.material)}</td><td>${s.asbestos_found===null?'Pending':`<b style="color:${s.asbestos_found?'var(--bad)':'var(--ok)'}">${s.asbestos_found?'Asbestos detected: '+esc(s.asbestos_type):'None detected'}</b>`}</td></tr>`).join('')}</table></div>
 ${k.status==='ready'?`${rp?`<button class="s" style="margin-top:12px" onclick="dl(${A(rp.storage_path)})">Download lab report</button>${DLINK&&DLINK.code===k.code?`<p class="sub" style="margin:8px 0 0"><a href="${esc(DLINK.url)}">Tap here if the download didn’t start</a></p>`:''}`:''}<div class="note">Each result applies only to the sample submitted. It does not confirm that a building is free of asbestos.</div>`:k.status==='awaiting_payment'?`<p>This kit is waiting for payment.</p><button class="p" onclick="payNow(${A(k.code)})">Pay now</button>`:k.status==='registered'?'':'<p class="sub">We’ll update this page as your samples are tested.</p>'}</div>`}
async function dl(p){const r=await sb.storage.from('reports').createSignedUrl(p,300,{download:'SampleTrace-'+view+'.pdf'});if(r.error)return toast('Could not open the report');DLINK={code:view,url:r.data.signedUrl};render();location.assign(DLINK.url)}

/* ---------- shop (order more kits) ---------- */
const cartUnits=()=>Object.values(CART).reduce((a,b)=>a+b,0);
const cartLines=()=>[1,2,3,4,5].filter(s=>CART[s]>0).map(s=>({size:s,qty:CART[s]}));
const cartKey=()=>JSON.stringify(cartLines())+'|'+VOUCHER;
function localQuote(){const sub=cartLines().reduce((a,l)=>a+PRICE[l.size]*l.qty,0);return{subtotal_pence:sub,discount_pence:0,shipping_pence:sub>0?(SET.shipping_pence||0):0,total_pence:sub+(sub>0?(SET.shipping_pence||0):0),voucher_code:null,voucher_message:null}}
function cartSet(s,d){CART[s]=Math.max(0,Math.min(20,CART[s]+d));shopMsg='';requote()}
function requote(now){clearTimeout(qT);render();qT=setTimeout(async()=>{
 const lines=cartLines(),v=VOUCHER&&VOUCHER!==VBAD?VOUCHER:null;if(!lines.length&&!v){QUOTE=null;return render()}
 const r=await sb.rpc('quote_order',{p_lines:lines,p_voucher:v});
 if(r.error){QUOTE=null;shopMsg=r.error.message}else{QUOTE=r.data;QUOTE.key=cartKey();if(v&&!QUOTE.voucher_code)VBAD=VOUCHER}render()},now?0:250)}
function shopPanel(){
 const k=cartKey(),q=QUOTE&&QUOTE.key===k?QUOTE:localQuote(),u=cartUnits();
 const vmsg=VOUCHER&&QUOTE&&QUOTE.key===k&&QUOTE.voucher_message?`<div class="${QUOTE.voucher_code?'note ok':'note bad'}" style="margin-top:8px">${esc(QUOTE.voucher_message)}</div>`:'';
 return `<div class="panel" id="shop"><h2>Order more kits</h2><p class="sub">Delivered to your door. Choose how many of each.</p>
 <table style="min-width:0">${[1,2,3,4,5].map(s=>`<tr><td>${s}-sample kit<br><span class="hint">${gbp(PRICE[s])} each</span></td><td class="n"><span class="qty"><button onclick="cartSet(${s},-1)" aria-label="Remove one ${s}-sample kit" ${CART[s]<1?'disabled':''}>−</button><output aria-live="polite">${CART[s]}</output><button onclick="cartSet(${s},1)" aria-label="Add one ${s}-sample kit" ${CART[s]>=20?'disabled':''}>+</button></span></td></tr>`).join('')}</table>
 <label for="vc">Voucher code</label><div class="row"><input id="vc" class="grow" value="${esc(VOUCHER)}" placeholder="Enter code" autocapitalize="characters" autocomplete="off" oninput="VOUCHER=this.value.trim().toUpperCase().replace(/\\s/g,'')" onkeydown="if(event.key==='Enter')applyVoucher()"><button class="s" onclick="applyVoucher()">Apply</button></div>${vmsg}
 ${u>0?`<table class="sum" style="min-width:0;margin-top:10px"><tr><td>Subtotal</td><td class="n">${gbp(q.subtotal_pence)}</td></tr>${q.discount_pence>0?`<tr><td style="color:var(--ok)">Voucher ${esc(q.voucher_code)}</td><td class="n" style="color:var(--ok)">−${gbp(q.discount_pence)}</td></tr>`:''}${q.shipping_pence>0?`<tr><td>Delivery</td><td class="n">${gbp(q.shipping_pence)}</td></tr>`:''}<tr class="tot"><td>Total</td><td class="n">${gbp(q.total_pence)}</td></tr></table>
 <h3 style="margin-top:14px">Delivery address</h3>
 <label for="d1">Full name</label><input id="d1" autocomplete="name" value="${esc(DEL.name)}" oninput="DEL.name=this.value">
 <label for="d2">Phone number</label><input id="d2" type="tel" autocomplete="tel" value="${esc(DEL.phone)}" oninput="DEL.phone=this.value">
 <label for="d3">Address line 1</label><input id="d3" autocomplete="address-line1" value="${esc(DEL.line1)}" oninput="DEL.line1=this.value">
 <label for="d4">Address line 2 (optional)</label><input id="d4" autocomplete="address-line2" value="${esc(DEL.line2)}" oninput="DEL.line2=this.value">
 <div class="two" style="gap:0 12px"><div><label for="d5">Town or city</label><input id="d5" autocomplete="address-level2" value="${esc(DEL.town)}" oninput="DEL.town=this.value"></div><div><label for="d6">Postcode</label><input id="d6" autocomplete="postal-code" value="${esc(DEL.postcode)}" oninput="DEL.postcode=this.value"></div></div>
 <button class="p" id="paybtn" onclick="checkoutWeb()" ${busy?'disabled':''}>${q.total_pence>0?'Pay '+gbp(q.total_pence):'Place order'}</button><p class="hint">UK delivery only. Payments are taken securely by Stripe.</p>`:'<p class="hint" style="margin-top:10px">Choose at least one kit to continue.</p>'}
 <div class="err">${esc(shopMsg)}</div></div>`}
function applyVoucher(){VBAD='';shopMsg='';requote(true)}
async function checkoutWeb(){
 const d=DEL;shopMsg='';
 if(d.name.trim().length<2||d.phone.replace(/\D/g,'').length<7)shopMsg='Enter your full name and a phone number.';
 else if(d.line1.trim().length<3||d.town.trim().length<2)shopMsg='Enter your full delivery address.';
 else if(!/^[A-Za-z]{1,2}[0-9][A-Za-z0-9]? ?[0-9][A-Za-z]{2}$/.test(d.postcode.trim()))shopMsg='Enter a valid UK postcode.';
 if(shopMsg)return render();
 busy=true;render();toast('Taking you to secure payment…');
 const k=cartKey(),vOk=QUOTE&&QUOTE.key===k&&QUOTE.voucher_code?QUOTE.voucher_code:'';
 const r=await fnCall({action:'web',lines:cartLines(),voucher:vOk,delivery:d});busy=false;
 if(r.error){shopMsg=r.error;return render()}
 if(r.data.free){CART={1:0,2:0,3:0,4:0,5:0};QUOTE=null;toast('Thank you. Your order '+r.data.ref+' is confirmed.');await load();return}
 location.assign(r.data.url)}

/* ---------- lab ---------- */
function lab(){if(LV)return labDetail();const g={};LQ.forEach(r=>(g[r.code]=g[r.code]||{code:r.code,status:r.status,name:r.customer_name,email:r.customer_email,phone:r.customer_phone,s:[]}).s.push(r));
 const q=Object.values(g),done=q.filter(k=>k.status==='ready').length,rows=q.filter(k=>showDone||k.status!=='ready');
 return `<h2>Lab queue</h2><p class="sub">${done} completed. <button class="s" onclick="showDone=!showDone;render()">${showDone?'Hide':'Show'} completed</button></p><div class="panel"><div class="scroll"><table style="min-width:900px"><tr><th>Kit</th><th>Customer</th><th>Samples</th><th>Status</th><th>Action</th><th>Notes</th></tr>${rows.length?rows.map(k=>`<tr><td class="code"><a href="#" onclick="openKit(${A(k.code)});return false">${esc(k.code)}</a></td><td>${esc(k.name||'–')}<br>${esc(k.email||'')}<br>${esc(k.phone||'')}</td><td>${k.s.sort((a,b)=>a.sample_no-b.sample_no).map(s=>`${s.sample_no}. ${esc(s.location)} (${esc(s.material)})${k.status==='analysis'||EDIT===k.code?` <select id="r${esc(k.code)}_${s.sample_no}" style="width:auto">${[...new Set(['','Chrysotile','Amosite','Crocidolite','Other asbestos type',...(s.asbestos_type?[s.asbestos_type]:[])])].map(t=>`<option value="${esc(t)}" ${EDIT===k.code&&(s.asbestos_type||'')===t?'selected':''}>${esc(t)||'None detected'}</option>`).join('')}</select>`:EDIT!==k.code&&k.status==='ready'?` <span class="hint">${s.asbestos_found===null?'':s.asbestos_found?'Detected'+(s.asbestos_type?' ('+esc(s.asbestos_type)+')':''):'None detected'}</span>`:''}`).join('<br>')}</td><td>${tag(k)}</td><td>${act(k)}</td><td>${notes(k.code)}</td></tr>`).join(''):'<tr><td colspan="6">Nothing in the queue.</td></tr>'}</table></div></div>${monthlyPanel()}`}
function act(k){const c=A(k.code);
 if(k.status==='registered')return `<button class="s" onclick="adv(${c})">Confirm receipt</button>`;
 if(k.status==='received')return `<button class="s" onclick="adv(${c})">Start analysis</button>`;
 if(k.status==='ready'&&EDIT===k.code)return `<label for="w${esc(k.code)}">Reason for the correction</label><input id="w${esc(k.code)}" maxlength="200" placeholder="e.g. Sample 2 was entered wrongly" style="margin-bottom:6px"><label for="f${esc(k.code)}">New PDF report (optional)</label><input type="file" id="f${esc(k.code)}" accept="application/pdf" style="width:auto;margin-bottom:6px"><button class="p" onclick="fixRes(${c})">Save correction</button> <button class="s" onclick="EDIT=null;render()">Cancel</button><p class="hint">The customer sees the corrected result straight away. We do not email them, so contact them yourself.</p>`;
 if(k.status==='ready')return `Done<br><button class="s" onclick="EDIT=${c};render()">Correct results</button>`;
 return `<input type="file" id="f${esc(k.code)}" accept="application/pdf" style="width:auto;margin-bottom:6px"><button class="s" onclick="up(${c})">Upload results</button>`}
function notes(c){return `${LN.filter(x=>x.code===c).map(x=>`<div style="font-size:13px;margin-bottom:6px"><b>${esc(x.author_email)}</b> · ${fmtDT(x.created_at)}<br>${esc(x.note)}</div>`).join('')}<input id="n${esc(c)}" placeholder="Add a note" style="margin-bottom:6px"><button class="s" onclick="addNote(${A(c)})">Add note</button>`}
async function addNote(c){const v=$('#n'+c).value.trim();if(!v)return toast('Type a note first');if(await rpc('lab_add_note',{p_code:c,p_note:v})){toast('Note added');await load()}}
async function adv(c){if(await rpc('lab_advance',{p_code:c})){toast('Status updated');await load()}}
async function fixRes(c){const why=($('#w'+c).value||'').trim();if(why.length<3)return toast('Enter a reason for the correction');const f=$('#f'+c).files[0];if(f&&(f.type!=='application/pdf'||f.size>1e7))return toast('The PDF must be a PDF under 10 MB');
 const res=[...document.querySelectorAll(`[id^="r${c}_"]`)].map(e=>({sample_no:+e.id.split('_').pop(),found:e.value!=='',type:e.value||null}));
 let path=null;if(f){path=`${c}/${Date.now()}.pdf`;const u=await sb.storage.from('reports').upload(path,f,{contentType:'application/pdf'});if(u.error)return toast(u.error.message)}
 if(await rpc('lab_correct_results',{p_code:c,p_results:res,p_reason:why,p_pdf_path:path})){EDIT=null;toast('Results corrected');await load()}}
async function up(c){const f=$('#f'+c).files[0];if(!f||f.type!=='application/pdf'||f.size>1e7)return toast('Choose the lab’s PDF report (under 10 MB) first');
 const res=[...document.querySelectorAll(`[id^="r${c}_"]`)].map(e=>({sample_no:+e.id.split('_').pop(),found:e.value!=='',type:e.value||null}));
 const path=`${c}/${Date.now()}.pdf`,u=await sb.storage.from('reports').upload(path,f,{contentType:'application/pdf'});
 if(u.error)return toast(u.error.message);
 if(await rpc('lab_submit_results',{p_code:c,p_results:res,p_pdf_path:path})){toast('Results uploaded');await load()}}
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
const VKIND={results:'Original results PDF',replacement:'Replacement PDF (correction)'};
function labDetail(){
 const d=LV,k=d.kit,c=d.customer,dt=t=>t?fmtDT(t):'–',ac=d.activity||[],find=w=>ac.find(x=>x.action==='status: '+w),rec=find('received'),ana=find('analysis'),V=d.versions||[],
  row=(x,y)=>`<tr><th style="width:200px;text-align:left">${x}</th><td>${y}</td></tr>`,tbl=x=>`<div class="scroll"><table style="min-width:0">${x}</table></div>`;
 const tl=row('Registered by customer',dt(k.registered_at))+row('Received at the lab',rec?dt(rec.at)+(rec.by?' by '+esc(rec.by):''):'Not yet')+row('Analysis started',ana?dt(ana.at)+(ana.by?' by '+esc(ana.by):''):'Not yet')+row('Results PDF uploaded',V[0]?dt(V[0].at)+(V[0].by?' by '+esc(V[0].by):''):'Not yet');
 const pdfs=V.length?tbl(`<tr><th>PDF</th><th>Uploaded</th><th>By</th><th></th></tr>`+V.map((v,i)=>`<tr><td>${esc(VKIND[v.kind]||v.kind)}${v.path===d.current_pdf?' <span class="tag ready">Current</span>':''}</td><td>${dt(v.at)}</td><td>${esc(v.by||'')}</td><td><button class="s" style="margin:0" onclick="openPdf(${A(v.path)})">View PDF</button></td></tr>`).join('')):'<p class="hint">No PDF uploaded yet.</p>';
 const samples=tbl(`<tr><th>Sample</th><th>Location</th><th>Material</th><th>Result</th></tr>`+(d.samples||[]).map(s=>`<tr><td>${s.no}</td><td>${esc(s.location)}</td><td>${esc(s.material)}</td><td>${s.found===null?'Pending':s.found?`<b style="color:#B5141A">Asbestos detected</b>${s.type?' ('+esc(s.type)+')':''}`:'No asbestos detected'}</td></tr>`).join(''));
 const notes=(d.notes||[]).length?d.notes.map(n=>`<p style="margin:0 0 8px"><b>${esc(n.by||'')}</b> · ${dt(n.at)}<br>${esc(n.note)}</p>`).join(''):'<p class="hint">No notes yet.</p>';
 const audit=ac.length?tbl(ac.map(x=>`<tr><td style="width:190px">${dt(x.at)}</td><td>${esc(x.action)}</td><td>${esc(x.by||'system')}</td></tr>`).join('')):'<p class="hint">No activity yet.</p>';
 return `<div class="panel"><button class="s" onclick="LV=null;render()">Back to the lab queue</button><h2 style="margin-top:12px"><span class="code">${esc(k.code)}</span> ${tag({status:k.status})}</h2>${tbl(row('Kit size',k.size+'-sample kit')+(c?row('Customer',esc(c.name||'–'))+row('Email',esc(c.email||''))+row('Phone',esc(c.phone||'')):''))}</div>
 <div class="panel"><h3>Progress</h3>${tbl(tl)}</div>
 <div class="panel"><h3>Samples and results</h3>${samples}${k.status==='ready'?`<p><button class="s" onclick="showDone=true;EDIT=${A(k.code)};LV=null;render()">Correct results</button></p>`:''}</div>
 <div class="panel"><h3>Results PDFs</h3><p class="hint">Every PDF uploaded for this kit is kept, oldest first.</p>${pdfs}</div>
 <div class="panel"><h3>Notes</h3>${notes}<input id="dn" placeholder="Add a note" style="margin-bottom:6px"><button class="s" onclick="addNoteD()">Add note</button></div>
 <div class="panel"><h3>Audit trail</h3>${audit}</div>`}
