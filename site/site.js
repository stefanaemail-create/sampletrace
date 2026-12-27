/* ---------- public website: header, pages, footer ---------- */
const ICO={
 box:'<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5 12 12l9-4.5M12 12v9"/>',
 flask:'<path d="M9 3h6M10 3v6l-5 10a1.6 1.6 0 0 0 1.4 2.3h11.2A1.6 1.6 0 0 0 19 19l-5-10V3M7.5 15h9"/>',
 mail:'<path d="M3 6h18v12H3zM3.5 7l8.5 6.5L20.5 7"/>',
 doc:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/>',
 shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 5-5"/>',
 lock:'<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
 home:'<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n]}</svg>`;
const NAV=[['main','Home'],['how','How it works'],['kits','Kits and prices'],['faq','FAQ'],['about','About us'],['contact','Contact us']];
const SITE_ROUTES=['how','kits','faq','about','contact','signin'];
let NAVOPEN=false,INTENT='';
const lowPrice=()=>{const v=[1,2,3,4,5].map(s=>PRICE[s]).filter(Boolean);return v.length?Math.min(...v):0};
function goto(r){NAVOPEN=false;setRoute(r);window.scrollTo(0,0)}
function orderNow(){if(sess){INTENT='';setRoute('main');setTimeout(()=>{const e=document.getElementById('shop');if(e)e.scrollIntoView({behavior:'smooth'})},60)}else{INTENT='order';goto('signin')}}
function siteNav(){
 const items=NAV.map(([r,l])=>{const lab=r==='main'&&sess?'My account':l,on=(r==='main'&&(route==='main'||(route==='signin'&&sess)))||route===r;return `<a href="/${r==='main'?'':r}" class="${on?'on':''}" ${on?'aria-current="page"':''} onclick="goto(${A(r)});return false">${lab}</a>`}).join('');
 const who=sess?`${sess.role==='admin'?`<button class="hb solid" onclick="toggleView()">${VIEWAS?'Back to admin':'View as customer'}</button>`:''}<span class="me">${esc(sess.email)}${sess.role!=='customer'?` <i>${esc(VIEWAS?'viewing as customer':sess.role)}</i>`:''}</span><button class="hb" onclick="signOut()">Sign out</button>`
  :`<button class="hb solid" onclick="orderNow()">Order a kit</button><button class="hb" onclick="INTENT='';goto('signin')">Sign in</button>`;
 return `<div class="hwrap"><a class="brand" href="/" onclick="goto('main');return false" aria-label="Sample Trace home"><img src="logo-dark.png" alt="Sample Trace" height="40"></a>
 <button class="burger" aria-expanded="${NAVOPEN}" aria-controls="nav" onclick="NAVOPEN=!NAVOPEN;render()"><span></span><span></span><span></span><em class="sr">Menu</em></button>
 <nav id="nav" class="${NAVOPEN?'open':''}" aria-label="Main">${items}</nav><div id="who">${who}</div></div>`}
function siteFoot(){
 const lnk=(r,l)=>`<a href="/${r}" onclick="goto(${A(r)});return false">${l}</a>`,leg=k=>`<a href="#" onclick="pg=${A(k)};render();window.scrollTo(0,0);return false">${PAGES[k][0]}</a>`;
 return `<div class="fwrap"><div class="fgrid"><div><img src="logo-dark.png" alt="Sample Trace" height="34"><p>Asbestos test kits. Take a sample safely, post it to our laboratory and see your results online.</p></div>
 <div><h4>Our service</h4>${lnk('how','How it works')}${lnk('kits','Kits and prices')}${lnk('faq','FAQ')}<a href="/register" onclick="goto('register');return false">Register a kit</a></div>
 <div><h4>Company</h4>${lnk('about','About us')}${lnk('contact','Contact us')}${lnk('signin','Sign in')}</div>
 <div><h4>Legal</h4>${leg('privacy')}${leg('terms')}${leg('cookies')}</div></div>
 <p class="fcopy">© 2026 Sample Trace Ltd. All rights reserved. <span>build ${BUILD}</span></p></div>`}
const FAQS=[
 ['What is asbestos and why test for it?','Asbestos is a fibrous mineral that was widely used in UK buildings until it was banned in 1999. Disturbing damaged asbestos materials can release fibres that are harmful when breathed in. You cannot tell by looking, so a laboratory test is the only way to be sure.'],
 ['Where could asbestos be in my home?','Materials that may contain asbestos include floor tiles, textured coatings, ceiling boards, pipe lagging, cement sheets, soffits and panels, especially in buildings built or refurbished before 2000.'],
 ['How do I take a sample safely?','Follow the instructions supplied with your kit. In short: do not break, drill or sand the material, keep other people and pets away while you sample, and stop if the material is badly damaged or crumbling. In that case, speak to a licensed professional.'],
 ['How do I register my kit?','Scan the QR code on your kit label, or choose Register a kit and type the code. You will be asked to sign in with your email. We send a code, so there is no password to remember. Tell us where each sample was taken, then post your samples to the laboratory.'],
 ['How do I get my results?','Sign in and open the Results tab in your account. You can follow your kit from registered to received, in analysis and complete, and open or download your laboratory report.'],
 ['Does a clear result mean my whole building is free of asbestos?','No. The result applies to the sample you sent. It is a screening aid and not a replacement for a full asbestos survey, which is required before refurbishment or demolition work.'],
 ['Who can see my results?','Only you, the person who registered the kit, and the laboratory and our support team who process it. See our privacy policy for details.'],
 ['Can I order more than one kit?','Yes. Choose any mix of 1 to 5 sample kits in one order. If you have a voucher code, enter it when you order.']];
const faqList=a=>`<div class="faq">${a.map(([q,t])=>`<details><summary>${esc(q)}</summary><p>${esc(t)}</p></details>`).join('')}</div>`;
const STEPS=[['box','Order or register','Order a kit online, or register a kit you already have by scanning its QR code.'],['flask','Take your sample','Follow the safety instructions supplied with your kit and take a small sample.'],['mail','Post it to our lab','Send your sample to our laboratory for analysis.'],['doc','See your results','Sign in to follow progress and download your report.']];
const stepCards=()=>`<div class="cards4">${STEPS.map(([i,t,d],n)=>`<div class="card"><span class="icb">${ic(i)}</span><small class="num">Step ${n+1}</small><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>`;
const priceCards=()=>`<div class="pricegrid">${[1,2,3,4,5].map(s=>`<div class="pcard ${s===2?'pop':''}">${s===2?'<em class="flag">Popular</em>':''}<small>${s===1?'1 sample':s+' samples'}</small><b>${gbp(PRICE[s])}</b><span>per kit${s>1?' · '+gbp(Math.round(PRICE[s]/s))+' per sample':''}</span><ul><li>${s===1?'1 sample':s+' samples'} analysed</li><li>Results in your account</li></ul><button class="p" onclick="orderNow()">Order</button></div>`).join('')}</div><p class="hint" style="text-align:center">${SET.shipping_pence>0?'Delivery: '+gbp(SET.shipping_pence)+' per order. ':''}Have a voucher code? Enter it at checkout.</p>`;
const hero=(h,p)=>`<section class="phead"><div class="wrap"><h1>${h}</h1><p>${p}</p></div></section>`;
const emptyCat=(n,t)=>`<p class="empty">${t}</p>`;
const sec=(c,alt)=>`<section class="sec ${alt?'alt':''}"><div class="wrap">${c}</div></section>`;
const ctaBand=()=>`<section class="cta"><div class="wrap"><div><h2>Ready to find out what is in your building?</h2><p>Order a kit today, or register one you already have.</p></div><div class="row"><button class="p" onclick="orderNow()">Order a test kit</button><button class="s" onclick="goto('register')">Register a kit</button></div></div></section>`;
function sitePage(r){
 const V=VOUCHER?`<div class="wrap"><div class="note ok" style="margin-top:14px">Voucher <b>${esc(VOUCHER)}</b> will be applied when you order. Sign in to continue.</div></div>`:'';
 if(r==='how')return hero('How it works','Four simple steps from order to results.','wave')+sec(stepCards())+sec(`<div class="two2"><div><h2 class="big">Taking your sample safely</h2><p>Read the instructions in your kit before you start. A few things to keep in mind:</p><ul class="tick"><li>Do not break, drill or sand the material.</li><li>Keep other people and pets away while you sample.</li><li>Take only the small amount needed, and seal it as instructed.</li><li>If the material is badly damaged or crumbling, stop and speak to a licensed professional.</li></ul></div><div class="card soft"><h3>Registering your kit</h3><p>Each kit has a unique code and a QR code on its label. Scan it, or choose Register a kit and type the code, then tell us where each sample was taken.</p><button class="p" onclick="goto('register')">Register a kit</button></div></div>`,1)+ctaBand();
 if(r==='kits')return hero('Kits and prices','Choose how many samples you need.','jump')+V+sec(priceCards())+sec(`<h2 class="big">What is included</h2><div class="cards3"><div class="card"><span class="icb">${ic('box')}</span><h3>Sampling kit</h3><p>Everything you need to take your samples, with a unique code on every kit.</p></div><div class="card"><span class="icb">${ic('flask')}</span><h3>Laboratory analysis</h3><p>Your samples are analysed by our laboratory for the presence of asbestos.</p></div><div class="card"><span class="icb">${ic('doc')}</span><h3>Online report</h3><p>Sign in to track your kit and download your laboratory report.</p></div></div>`,1)+ctaBand();
 if(r==='faq')return hero('Frequently asked questions','Quick answers about asbestos testing with Sample Trace.','think')+sec(faqList(FAQS))+ctaBand();
 if(r==='about')return hero('About us','Making asbestos testing simple.','cap')+sec(`<div class="two2"><div><h2 class="big">Why we exist</h2><p>Sample Trace helps homeowners, tenants, landlords and small businesses find out whether a suspect material contains asbestos. You take a small sample safely, post it to our laboratory and see your results online.</p><p>Our kits are a screening aid and are not a substitute for a full asbestos survey where one is required.</p></div><div class="card soft"><h3>Simple by design</h3><ul class="tick"><li>No password: sign in with an emailed code.</li><li>Secure card payments through Stripe.</li><li>Track every kit from registered to results.</li></ul></div></div>`)+ctaBand();
 if(r==='contact')return hero('Contact us','We are happy to help with your kit, order or results.','sit')+sec(`<div class="cards3"><div class="card"><span class="icb">${ic('mail')}</span><h3>Email</h3><p><a href="mailto:hello@sampletrace.co.uk">hello@sampletrace.co.uk</a></p></div><div class="card"><span class="icb">${ic('lock')}</span><h3>Your account</h3><p>Sign in to see your orders, kits and results.</p><button class="s" onclick="INTENT='';goto('signin')">Sign in</button></div><div class="card"><span class="icb">${ic('box')}</span><h3>Have a kit?</h3><p>Register it with the code on the label.</p><button class="s" onclick="goto('register')">Register a kit</button></div></div>`);
 if(r==='notfound')return `<section class="wrap"><div class="err404"><b>404</b><h1>Page not found</h1><p>Sorry, we can’t find that page. The link may be old or mistyped.</p><div class="row"><button class="p" style="margin:0" onclick="goto('main')">Go to the homepage</button><button class="s" onclick="goto('kits')">See kits and prices</button><button class="s" onclick="goto('register')">Register a kit</button></div></div></section>`;
 if(r==='signin')return `<section class="signin"><div class="wrap narrow"><h1>Sign in</h1><p class="sub">${INTENT==='order'?'Sign in or create your account to order a kit.':'Sign in to your account. New here? Enter your email and we will create your account.'} No password needed.</p>${V}${login()}</div></section>`;
 /* home: the illustrated design */
 return `<div class="hh">${houseHome()}</div>${V}${ctaBand()}`}
