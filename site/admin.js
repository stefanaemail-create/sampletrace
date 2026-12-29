/* Sample Trace – admin area (orders, kits and labels, vouchers, customers, settings, go live). The sales dashboard is in dash.js. */
let AD={K:[],O:[],R:[],V:[],C:[],S:[],INV:[],P:null,B:[]},ATAB='dash',ordTab='todo',KF={ch:'all',st:'all',q:''},SEL=new Set(),VSEL=new Set(),CUQ='',CUV=null,FIG=false,RFC=null,LOWSTOCK=10;
let GEN={ch:'amazon',size:1,qty:21},VG={mode:'batch',percent:10,qty:10,custom:'',max:'',exp:'',label:''},GL={st:null,txt:'',busy:false},SAVEMSG='';
const ATABS=[['dash','Sales dashboard'],['orders','Orders'],['kits','Kits and labels'],['lookup','Kit lookup'],['vouchers','Vouchers'],['customers','Customers'],['team','Team and users'],['biz','Business administration'],['settings','Settings']];
const KCOLS='seq,code,channel,size,status,owner_id,buyer_email,order_id,created_at,distributed_at,registered_at,paid_at,amount_pence';

async function loadAdmin(){
 const[K,o,r,v,c,s,tl,gp,inv,biz]=await Promise.all([
  fetchAll(()=>sb.from('kits').select(KCOLS).order('seq',{ascending:true})),
  sb.from('orders').select('*').in('status',['paid','dispatched','awaiting_address','refunded']).order('created_at',{ascending:false}),
  sb.from('voucher_redemptions').select('code,order_id,discount_pence,at').order('at',{ascending:false}),
  sb.from('vouchers').select('*').order('created_at',{ascending:false}),
  sb.rpc('admin_customers'),sb.from('staff').select('email,role').order('email'),sb.rpc('lab_timeline'),sb.rpc('golive_preview'),sb.from('staff_invites').select('email,role,created_at').order('created_at'),sb.from('business_reminders').select('*').order('due_date',{ascending:true,nullsFirst:false})]);
 AD.K=K;AD.O=o.data||[];AD.R=r.data||[];AD.V=v.data||[];AD.C=c.data||[];AD.S=s.data||[];TL=tl.data||[];AD.P=gp.data||null;AD.INV=inv.data||[];AD.B=biz.data||[];
 const err=[o,r,v,c,s,tl].find(x=>x.error);if(err)toast('Some data did not load: '+err.error.message);
 buildEV()}

const ASUB={biz:'Renewals and deadlines with a countdown. You get an email when one is close.',dash:'Sales, registrations and what needs your attention.',orders:'Website orders to dispatch and dispatched.',kits:'Create codes, print labels, and see where every kit is.',lookup:'Type a kit code to answer a customer enquiry. Every lookup is logged.',vouchers:'Voucher codes and how often they have been used.',customers:'Everyone who has registered a kit or ordered.',team:'Who can sign in to the lab and admin areas.',settings:'Prices, payments and going live.'};
function attention(){
 const od=(TL||[]).filter(t=>['received','analysis'].includes(t.status)&&t.received_at&&Date.now()-new Date(t.received_at)>864e5).length,
  pay=AD.K.filter(k=>k.status==='awaiting_payment').length,todo=AD.O.filter(o=>o.status==='paid').length,
  stock=AD.K.filter(k=>k.channel==='web'&&k.status==='unsold'&&!k.order_id&&!k.buyer_email).length;
 const C=[[od,'kits overdue at the lab','Received over 24 hours ago, no results yet.',od?'bad':'',''],[todo,'orders to dispatch','Paid, not yet sent.',todo?'warn':'',"ATAB='orders'"],[pay,'free kits awaiting payment','Registered by agencies, postage not yet paid.',pay?'warn':'',"ATAB='kits';KF.st='awaiting_payment';KF.ch='all'"],[stock,stock<LOWSTOCK?'website codes left: running low':'website codes in stock',stock<LOWSTOCK?'Create more in Kits before they run out.':'Pre-generated codes not yet used for an order.',stock<LOWSTOCK?'bad':'',"ATAB='kits';KF.st='unsold';KF.ch='web'"]];
 return `<section class="attn" aria-label="Needs attention"><h2>Needs attention</h2><div class="attg">${C.map(([n,t,s,c,go])=>`<${go?'button':'div'} class="att ${c}" ${go?`onclick="${go};render();window.scrollTo(0,0)"`:''}><span class="an">${n}</span><span class="at">${t}</span><span class="as">${s}</span></${go?'button':'div'}>`).join('')}</div></section>`}
function overview(){
 const K=AD.K,inCirc=K.filter(k=>k.status!=='unsold'||k.distributed_at||k.buyer_email||k.order_id),reg=K.filter(k=>!['unsold','awaiting_payment'].includes(k.status)),ready=K.filter(k=>k.status==='ready');
 const sales=AD.O.filter(o=>['paid','dispatched'].includes(o.status)).reduce((s,o)=>s+(o.total_pence||0),0)+K.filter(k=>k.channel==='free'&&k.paid_at).reduce((s,k)=>s+(k.amount_pence||0),0);
 const done=(TL||[]).filter(t=>t.completed_at&&t.received_at).map(t=>(new Date(t.completed_at)-new Date(t.received_at))/36e5),avg=done.length?Math.round(done.reduce((a,b)=>a+b,0)/done.length):null;
 const nOrd=AD.O.filter(o=>['paid','dispatched'].includes(o.status)).length,by=c=>inCirc.filter(k=>k.channel===c).length;
 const KP=[[MODE==='live'?'Sales':'Sales (test)',gbp(sales),nOrd+' website order'+(nOrd===1?'':'s')+' and paid free kits'],['Kits sold',inCirc.length,'Amazon '+by('amazon')+' · B&Q '+by('shop')+' · Website '+by('web')+' · Free '+by('free')],['Registered',inCirc.length?Math.round(100*reg.length/inCirc.length)+'%':'–',reg.length+' of '+inCirc.length+' kits'],['Results sent',ready.length,avg===null?'No completed kits yet':'Average '+avg+' hours at the lab']];
 const CH=[['amazon','Amazon'],['shop','B&Q'],['web','Website'],['free','Free kits']].map(([c,l])=>{const t=inCirc.filter(k=>k.channel===c),r=t.filter(k=>!['unsold','awaiting_payment'].includes(k.status));return[l,r.length,t.length,t.length?Math.round(100*r.length/t.length):0]});
 const LO=[...AD.O].sort((x,y)=>new Date(y.created_at)-new Date(x.created_at)).slice(0,5);
 const chip=o=>o.status==='paid'?'<span class="cchip warn">To dispatch</span>':o.status==='dispatched'?'<span class="cchip ok">Dispatched</span>':'<span class="cchip">'+esc(o.status)+'</span>';
 return `<section class="kpis" aria-label="Key figures">${KP.map(([l,v,s])=>`<div class="kpi"><div class="kl">${l}</div><div class="kv2">${v}</div><div class="ks">${s}</div></div>`).join('')}</section>
 <div class="ovg"><section class="panel"><h2>Kits by channel</h2><p class="sub" style="margin-top:-4px">Registered kits out of kits sold</p>${CH.map(([l,r,t,p])=>`<div class="chb"><div class="chh"><b>${l}</b><span>${r} of ${t} registered</span></div><div class="chbar"><i style="width:${p}%"></i></div></div>`).join('')}</section>
 <section class="panel"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Latest orders</h2><a href="#" onclick="ATAB='orders';render();return false" style="font-weight:700">All orders</a></div><div class="scroll"><table><tr><th>Order</th><th>Customer</th><th>Kits</th><th>Total</th><th>Status</th></tr>${LO.map(o=>`<tr><td><b>${esc(o.ref)}</b></td><td>${esc(o.full_name||'')}</td><td>${o.units??''}</td><td><b>${gbp(o.total_pence)}</b></td><td>${chip(o)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">No orders yet.</td></tr>'}</table></div></section></div>
 <h2 class="dh"><button class="lk" style="font:inherit;font-weight:700" onclick="FIG=!FIG;render()">${FIG?'Hide':'Show'} detailed figures</button></h2>`}
function admin(){
 const todo=AD.O.filter(o=>o.status==='paid').length,t=ATABS.find(x=>x[0]===ATAB)||ATABS[0];
 return `<div class="adm"><div class="ahead"><div><h1 class="ptitle" style="margin-top:0">${t[1]==='Sales dashboard'?'Dashboard':esc(t[1])}</h1><p class="psub" style="margin-bottom:0">${ASUB[ATAB]||''}</p></div>${MODE==='test'?'<span class="tmode">TEST MODE · payments are not real</span>':''}</div><div class="tabs atabs" role="tablist">${ATABS.map(([k,l])=>`<button class="tab ${ATAB===k?'on':''}" role="tab" aria-selected="${ATAB===k}" onclick="ATAB=${A(k)};render();window.scrollTo(0,0)">${l}${k==='orders'&&todo?` <span class="tag warn">${todo}</span>`:''}</button>`).join('')}</div>`+
  (ATAB==='dash'?attention()+overview():'')+({dash:()=>FIG?dashboard():'',orders:ordersTab,kits:kitsTab,lookup:lookupTab,vouchers:vouchersTab,customers:customersTab,team:teamTab,biz:bizTab,settings:settingsTab})[ATAB]()+'</div>'}

/* ---------- helpers ---------- */
const csvCell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function downloadCsv(name,rows){if(!rows.length)return toast('Nothing to export');const h=Object.keys(rows[0]);const t=[h.join(','),...rows.map(r=>h.map(k=>csvCell(r[k])).join(','))].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+t],{type:'text/csv'}));a.download=name+'-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
const iso=t=>t?fmtD(t):'';
const addrOf=o=>[o.line1,o.line2,o.town,o.postcode].filter(Boolean).map(esc).join('<br>');
const itemsOf=o=>(o.lines||[]).map(l=>`${l.qty} × ${lineName(l)}`).join(', ');

/* ---------- orders ---------- */
function royalMailCsv(){
 const want=ordTab==='sent'?['dispatched']:ordTab==='all'?['paid','dispatched']:['paid'];const L=AD.O.filter(o=>want.includes(o.status)&&o.line1).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));if(!L.length)return toast(ordTab==='sent'?'No dispatched orders yet':'No orders in this view to download');
 downloadCsv(ordTab==='sent'?'royal-mail-orders-dispatched':ordTab==='all'?'royal-mail-orders-all':'royal-mail-orders',L.map(o=>({'Order reference':o.ref,'Recipient name':o.full_name,'Address line 1':o.line1,'Address line 2':o.line2||'','City':o.town,'Postcode':o.postcode,'Country':'United Kingdom','Phone':o.phone,'Email':o.email,'Contents':itemsOf(o)})));
 rpc('log_event',{p_action:'export: royal mail csv'})}
function ordersTab(){
 const L=AD.O.filter(o=>ordTab==='all'||(ordTab==='todo'&&(o.status==='paid'||o.status==='awaiting_address'))||(ordTab==='sent'&&o.status==='dispatched'));
 return `<div class="chips" style="margin-bottom:14px">${[['todo','To dispatch'],['sent','Dispatched'],['all','All']].map(([k,l])=>`<button class="chip ${ordTab===k?'on':''}" aria-pressed="${ordTab===k}" onclick="ordTab=${A(k)};render()">${l}</button>`).join('')}</div>
 <div class="row" style="margin:-4px 0 14px"><button class="s" onclick="royalMailCsv()">Download Royal Mail file (${ordTab==='sent'?'dispatched orders':ordTab==='all'?'all orders':'orders to dispatch'})</button><span class="hint" style="margin:0">Import it into Royal Mail Click &amp; Drop to print labels in one go. It downloads the orders in the tab you are looking at, so you can download it again after dispatching.</span></div>
 ${L.length?L.map(orderAdmin).join(''):'<div class="panel"><p class="empty">No orders in this view.</p></div>'}`}
function orderAdmin(o){
 const paid=o.status==='paid',codes=AD.K.filter(k=>k.order_id===o.id).map(k=>k.code);
 return `<div class="order"><h3>${esc(o.ref)} ${o.replacement_for?'<span class="tag warn">Free replacement for '+esc(o.replacement_for)+'</span> ':''}<span class="tag ${paid||o.status==='awaiting_address'?'warn':'ready'}">${paid?'To dispatch':o.status==='awaiting_address'?'Waiting for the customer’s address':o.status==='refunded'?'Refunded '+iso(o.refunded_at):'Dispatched '+iso(o.dispatched_at)}</span></h3>
 <dl class="kv"><dt>Customer</dt><dd>${esc(o.full_name)} · ${esc(o.email)} · ${esc(o.phone)}</dd><dt>Deliver to</dt><dd>${addrOf(o)}</dd><dt>Items</dt><dd>${esc(itemsOf(o))}</dd>
 <dt>Paid</dt><dd>${iso(o.paid_at)} · ${gbp(o.total_pence)}${o.discount_pence?` (voucher ${esc(o.voucher_code)} −${gbp(o.discount_pence)})`:''}${o.shipping_pence?` incl. ${gbp(o.shipping_pence)} delivery`:''}</dd>
 <dt>Kit codes</dt><dd class="code">${codes.length?codes.map(esc).join(', '):'–'}</dd></dl>
 <div class="row">${codes.length?`<button class="s" onclick="printing={type:'labels',codes:${A(codes.join(','))}.split(',')};render();window.scrollTo(0,0)">Print label${codes.length>1?'s':''}</button>`:''}
 ${paid?`<button class="p" style="margin:0" onclick="dispatchOrder(${A(o.id)})">Mark dispatched and email customer</button>`:o.status==='dispatched'?`<button class="s" onclick="resendDispatch(${A(o.id)})">Resend dispatch email</button>`:''}
 ${['paid','awaiting_address'].includes(o.status)?`<button class="s" onclick="editAddr(${A(o.id)})">${o.status==='awaiting_address'?'Add delivery address':'Edit address'}</button>`:''}
 ${o.total_pence>0&&['paid','dispatched'].includes(o.status)?(RFC===o.id?`<button class="p" style="margin:0;background:#B5141A;color:#fff" onclick="doRefund(${A(o.id)})">Yes, refund ${gbp(o.total_pence)} to the customer’s card</button><button class="s" onclick="RFC=null;render()">Cancel</button>`:`<button class="s" onclick="RFC=${A(o.id)};render()">Refund…</button>`):''}</div>
 ${ADE&&ADE.id===o.id?addrForm():''}${o.status==='awaiting_address'?'<p class="hint">We have no delivery address for this customer (the original kit was not a website order). Contact them, then add the address here and the order moves to “To dispatch”.</p>':''}${paid?'<p class="hint">The kit codes were created automatically when the customer paid. Print the labels, stick them on the kits, then mark the order dispatched.</p>':''}</div>`}
async function dispatchOrder(id){
 if(!await rpc('admin_dispatch_order',{p_order:id}))return;
 const r=await opsCall({action:'dispatch_email',order_id:id});toast(r.error||r.data&&r.data.sent===false?'Marked as dispatched, but the email failed':'Dispatched. The customer has been emailed.');await load()}
async function doRefund(id){RFC=null;toast('Refunding…');const r=await opsCall({action:'refund',order_id:id});toast(r.error?'Refund failed: '+r.error:'Refunded through Stripe and the customer has been emailed.');await load()}
async function refundKit(c){if(!confirm('Refund the payment for kit '+c+' through Stripe?'))return;const r=await opsCall({action:'refund',code:c});toast(r.error?'Refund failed: '+r.error:'Refunded through Stripe.');await load();if(typeof lookupFor==='function')lookupFor(c)}
async function resendResults(c){const r=await opsCall({action:'resend_results',code:c});toast(r.error?r.error:'Results email sent to the customer.')}
async function resendDispatch(id){const r=await opsCall({action:'dispatch_email',order_id:id});toast(r.error||r.data&&r.data.sent===false?'Email failed':'Dispatch email sent again.')}
var ADE=null;
function editAddr(id){const o=AD.O.find(x=>x.id===id);ADE={id,name:o.full_name||'',phone:o.phone||'',line1:o.line1||'',line2:o.line2||'',town:o.town||'',postcode:o.postcode||'',err:''};render()}
function addrForm(){const f=(k,l)=>`<label>${l}</label><input value="${esc(ADE[k])}" oninput="ADE.${k}=this.value">`;return `<div class="panel" style="margin-top:10px">${f('name','Recipient name')}${f('phone','Phone')}${f('line1','Address line 1')}${f('line2','Address line 2')}${f('town','Town or city')}${f('postcode','Postcode')}<div class="err">${esc(ADE.err)}</div><button class="p" onclick="saveAddr()">Save address</button> <button class="s" onclick="ADE=null;render()">Cancel</button></div>`}
async function saveAddr(){const e=ADE;const r=await sb.rpc('admin_set_order_address',{p_order:e.id,p_name:e.name,p_phone:e.phone,p_line1:e.line1,p_line2:e.line2,p_town:e.town,p_postcode:e.postcode});if(r.error){e.err=r.error.message;return render()}ADE=null;toast('Address saved');await load()}

/* ---------- kits and labels ---------- */
const KST=[['all','All'],['unsold','Not yet used'],['sold','Bought, not registered'],['awaiting_payment','Awaiting payment'],['registered','Registered'],['lab','At the lab'],['ready','Results ready'],['refunded','Refunded'],['undist','Not yet distributed']];
const kSold=k=>!!(k.order_id||k.buyer_email||k.owner_id);
function kMatch(k,st){return st==='all'||(st==='undist'?!k.distributed_at:st==='unsold'?k.status==='unsold'&&!kSold(k):st==='sold'?k.status==='unsold'&&kSold(k):st==='lab'?['received','analysis'].includes(k.status):k.status===st)}
function kFilt0(){return AD.K.filter(k=>(KF.ch==='all'||k.channel===KF.ch)&&kMatch(k,KF.st)&&(!KF.q||k.code.includes(KF.q.toUpperCase().replace(/\s/g,''))||(k.buyer_email||'').toLowerCase().includes(KF.q.toLowerCase())))}
let KS={k:'seq',d:1};
const KSV={seq:k=>k.seq,code:k=>k.code,channel:k=>CHN[k.channel]||'',size:k=>k.size,status:k=>LBL[k.status]||k.status,created:k=>k.created_at,registered:k=>k.registered_at,distributed:k=>k.distributed_at,customer:k=>(k.buyer_email||'').toLowerCase()};
function kFilt(){const f=KSV[KS.k]||KSV.seq;return kFilt0().sort((a,b)=>{const x=f(a),y=f(b),nx=x==null||x==='',ny=y==null||y==='';if(nx&&ny)return a.seq-b.seq;if(nx)return 1;if(ny)return -1;const c=typeof x==='number'?x-y:String(x).localeCompare(String(y));return c?c*KS.d:a.seq-b.seq})}
function kSort(k){KS=KS.k===k?{k,d:-KS.d}:{k,d:1};render()}
const kth=(k,l)=>`<th><button class="sortb ${KS.k===k?'on':''}" onclick="kSort('${k}')" aria-label="Sort by ${l}">${l} <span aria-hidden="true">${KS.k===k?(KS.d===1?'▲':'▼'):'↕'}</span></button></th>`;
function kitsTab(){
 const L=kFilt(),shown=L.slice(0,1000),selN=SEL.size;
 const GT=[['amazon','Amazon','Amazon takes the payment. Customers register the kit without paying.'],['web','Website','Pre-print these as stock. Website orders are filled from them, oldest first.'],['shop','B&Q','B&Q takes the payment. Customers register the kit without paying.'],['free','Free kits (agencies / other)','Given away free. The customer pays when they register the kit.']];
 const gt=GT.find(g=>g[0]===GEN.ch)||GT[0],stock=[1,2,3,4,5].map(s=>AD.K.filter(k=>k.channel==='web'&&k.status==='unsold'&&!k.order_id&&!k.buyer_email&&k.size===s).length);
 const cnt=st=>AD.K.filter(k=>(KF.ch==='all'||k.channel===KF.ch)&&kMatch(k,st)).length;
 return `<div class="kgen"><section class="panel kg1"><h2>Create new kits</h2><div class="tabs" role="tablist">${GT.map(([k,l])=>`<button class="tab ${GEN.ch===k?'on':''}" role="tab" aria-selected="${GEN.ch===k}" onclick="GEN.ch=${A(k)};render()">${l}</button>`).join('')}</div>
 <p class="sub">${gt[2]}</p>${GEN.ch==='web'?`<p class="hint">Website kits in stock (unsold, not yet used for an order): ${stock.map((n,i)=>(i+1)+'-sample: <b>'+n+'</b>').join(' · ')}</p>`:''}
 <div class="row" style="align-items:flex-end"><label>Samples per kit <select id="gsz" onchange="GEN.size=+this.value">${[1,2,3,4,5].map(s=>`<option ${GEN.size===s?'selected':''}>${s}</option>`).join('')}</select></label>
 <label>How many <input id="gqty" type="number" min="1" max="2000" value="${GEN.qty}" style="width:110px" onchange="GEN.qty=+this.value"></label><button class="p" style="margin:0" onclick="genCodes()">Create ${esc(gt[1])} codes and print labels</button></div><p class="hint">Labels print 21 to an A4 sheet (63.5 × 38.1 mm). Large batches take a moment to prepare.</p></section>
 <section class="panel"><h2>Print labels</h2><p class="sub">Tick kits in the table, then print. The sheet title shows the channel, for example “SampleTrace – Amazon labels”.</p>
 <div class="row"><button class="p" style="margin:0" ${selN?'':'disabled'} onclick="printLabels()">Print ${selN} selected label${selN===1?'':'s'}</button><button class="s" onclick="selShown()">Select shown</button><button class="s" onclick="SEL.clear();render()">Clear (${selN})</button></div>
 <div class="row" style="margin-top:10px"><button class="s" ${selN?'':'disabled'} onclick="markDist()">Mark selected as distributed</button></div></section></div>
 <div class="kfilt"><div class="chips" role="group" aria-label="Status">${KST.map(([k,l])=>`<button class="chip ${KF.st===k?'on':''}" aria-pressed="${KF.st===k}" onclick="KF.st=${A(k)};render()">${l} <span class="cnt">${cnt(k)}</span></button>`).join('')}</div>
 <div class="row" style="margin-left:auto"><select aria-label="Channel" onchange="KF.ch=this.value;render()">${[['all','All channels'],['amazon','Amazon'],['web','Website'],['shop','B&Q'],['free','Free kits']].map(([k,l])=>`<option value="${k}" ${KF.ch===k?'selected':''}>${l}</option>`).join('')}</select><input id="kq" aria-label="Search" value="${esc(KF.q)}" placeholder="Search by code or email" style="width:220px" onchange="KF.q=this.value;render()"><button class="s" onclick="csvKits()">Download CSV</button></div></div>
 <div class="scroll ktab"><table><tr><th></th>${kth('code','Code')}${kth('channel','Channel')}${kth('size','Samples')}${kth('status','Status')}${kth('created','Created')}${kth('registered','Registered')}${kth('distributed','Distributed')}${kth('customer','Customer')}<th></th></tr>${shown.map(k=>`<tr><td><input type="checkbox" aria-label="Select ${esc(k.code)}" ${SEL.has(k.code)?'checked':''} onchange="togSel(${A(k.code)},this.checked)"></td><td class="code">${esc(k.code)}</td><td>${CHN[k.channel]}</td><td>${k.size}</td><td>${tag(k)}</td><td>${k.created_at?fmtDT(k.created_at):'–'}</td><td>${k.registered_at?fmtDT(k.registered_at):'–'}</td><td>${iso(k.distributed_at)||'–'}</td><td>${esc(k.buyer_email||'')}</td><td style="text-align:right"><a href="#" style="font-weight:700" onclick="ATAB='lookup';lookupFor(${A(k.code)});return false">Look up</a></td></tr>`).join('')||'<tr><td colspan="10" class="empty">No kits match.</td></tr>'}</table></div>
 ${L.length>shown.length?`<p class="hint">Showing the first 1000 of ${L.length}, oldest first. Use the filters or search to narrow down, or export all kits from Settings.</p>`:''}`}
function togSel(c,on){on?SEL.add(c):SEL.delete(c);const b=document.querySelectorAll('.panel .row button.p');render()}
function selShown(){kFilt().slice(0,1000).forEach(k=>SEL.add(k.code));render()}
async function genCodes(){
 GEN.qty=Math.max(1,Math.min(2000,+($('#gqty').value)||1));const r=await rpc('generate_codes',{p_channel:GEN.ch,p_size:GEN.size,p_qty:GEN.qty});if(!r)return;
 const codes=r.d.map(x=>typeof x==='string'?x:Object.values(x)[0]);await load();SEL=new Set(codes);printing={type:'labels',codes};render();window.scrollTo(0,0)}
function printLabels(){const sq={};AD.K.forEach(k=>sq[k.code]=k.seq);printing={type:'labels',codes:[...SEL].sort((a,b)=>(sq[a]??0)-(sq[b]??0))};render();window.scrollTo(0,0)}
async function markDist(){const r=await rpc('mark_distributed',{p_codes:[...SEL]});if(r){toast(r.d+' kit(s) marked as distributed');await load()}}

/* ---------- print sheets ---------- */
const LBLCH={amazon:'Amazon',web:'Website',shop:'B&Q',free:'Free kits'},LBLPRE={A:'amazon',W:'web',B:'shop',F:'free'};
function chName(c){const k=(AD.K||[]).find(x=>x.code===c);return LBLCH[k&&k.channel||LBLPRE[c[0]]]||''}
function sheet(){
 const p=printing;
 if(p.type==='worklist'){document.title='SampleTrace – Lab worklist';const ks=labKits().filter(k=>k.status==='received'||k.status==='analysis').sort((x,y)=>new Date(x.rec||0)-new Date(y.rec||0)),rg=labKits().filter(k=>k.status==='registered').length;
  return `<div class="noprint panel"><div class="row"><button class="s" onclick="printing=null;render()">Back</button><button class="p" style="margin:0" onclick="window.print()">Print</button></div></div><div class="wl"><h2>Lab worklist · ${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h2><p>${ks.length} kit${ks.length===1?'':'s'} to test, oldest first. ${rg} more registered and not yet received.</p><table><tr><th>Kit</th><th>Samples</th><th>Received</th><th>Due (24h)</th><th>Status</th><th>Tested</th><th>Checked</th></tr>${ks.map(k=>{const d=k.rec?new Date(new Date(k.rec).getTime()+H24):null;return `<tr><td><b>${esc(k.code)}</b></td><td>${k.n}</td><td>${fmtShort(k.rec)}</td><td>${d?fmtShort(d):'–'}</td><td>${esc(LBL[k.status])}</td><td>☐</td><td>☐</td></tr>`}).join('')}</table></div>`}
{const n=p.type==='labels'?[...new Set(p.codes.map(chName).filter(Boolean))]:[];document.title='SampleTrace – '+(p.type==='labels'?(n.join(' + ')||'Labels')+' labels':'Vouchers')}
 const u=p.type==='labels'?`https://${SITE}/?code=`:`https://${SITE}/?voucher=`;
 const back=`<div class="noprint panel"><div class="row"><button class="s" onclick="printing=null;render()">Back</button><button class="p" style="margin:0" onclick="window.print()">Print</button><span class="hint" style="margin:0">${p.codes.length} ${p.type==='labels'?'label':'voucher'}${p.codes.length===1?'':'s'}. In the print window choose A4, scale 100% and no headers or footers.</span></div>
 <p class="hint">Scan test: <a href="${esc(u+(p.codes[0]||''))}" target="_blank" rel="noopener">${esc(u+(p.codes[0]||''))}</a></p></div>`;
 if(p.type==='labels')return back+`<div class="sheet">${p.codes.map(c=>`<div class="lbl"><div class="qr" data-u="${esc(u+c)}"></div><div class="lt"><img src="logo-print.png" alt=""><b>Scan to register</b><span class="lc">${esc(c)}</span><span>No camera? Go to ${SITE}, choose “Register it” and type the code.</span></div></div>`).join('')}</div>`;
 const info=Object.fromEntries(AD.V.map(v=>[v.code,v]));
 return back+`<div class="vsheet">${p.codes.map(c=>{const v=info[c]||{};return `<div class="vcard"><div class="qr" data-u="${esc(u+c)}"></div><div class="vt"><img src="logo-print.png" alt=""><span class="big">${esc(v.percent||'')}% off</span><span>your next Sample Trace test kit</span><span class="vc">${esc(c)}</span><span>Scan, or enter this code at checkout on ${SITE}.${v.expires_at?' Valid until '+iso(v.expires_at)+'.':''}</span></div></div>`}).join('')}</div>`}

/* ---------- vouchers ---------- */
function vouchersTab(){
 const live=v=>v.active&&!(v.expires_at&&new Date(v.expires_at)<new Date())&&!(v.max_uses&&v.used_count>=v.max_uses),selN=VSEL.size;
 return `<div class="panel"><h2>Create vouchers</h2><div class="chips" style="margin-bottom:6px"><button class="chip ${VG.mode==='batch'?'on':''}" onclick="vRead();VG.mode='batch';render()">Batch of single-use codes</button><button class="chip ${VG.mode==='custom'?'on':''}" onclick="vRead();VG.mode='custom';render()">One shared code</button></div>
 <div class="two"><div><label for="vp">Percent off</label><input id="vp" type="number" min="1" max="100" value="${VG.percent}"></div>
 ${VG.mode==='batch'?`<div><label for="vq">How many codes</label><input id="vq" type="number" min="1" max="500" value="${VG.qty}"></div>`:`<div><label for="vc">Code (letters and numbers)</label><input id="vc" value="${esc(VG.custom)}" placeholder="e.g. WELCOME15" style="text-transform:uppercase"></div>`}</div>
 <div class="two">${VG.mode==='custom'?`<div><label for="vm">Maximum uses (leave empty for unlimited)</label><input id="vm" type="number" min="1" value="${esc(VG.max)}"></div>`:''}<div><label for="ve">Expires at the end of (optional)</label><input id="ve" type="date" value="${esc(VG.exp)}"></div><div><label for="vl">Campaign note (for you)</label><input id="vl" value="${esc(VG.label)}" placeholder="e.g. Customer thank-you"></div></div>
 <button class="p" onclick="makeVouchers()">Create</button></div>
 <div class="panel"><h2>Vouchers (${AD.V.length})</h2><div class="row" style="margin-bottom:10px"><button class="s" onclick="AD.V.slice(0,200).forEach(v=>VSEL.add(v.code));render()">Select shown</button><button class="s" onclick="VSEL.clear();render()">Clear (${selN})</button><button class="p" style="margin:0" ${selN?'':'disabled'} onclick="printing={type:'vouchers',codes:[...VSEL]};render();window.scrollTo(0,0)">Print ${selN} voucher${selN===1?'':'s'}</button></div>
 <div class="scroll"><table><tr><th></th><th>Code</th><th>Off</th><th>Used</th><th>Expires</th><th>Note</th><th>Status</th><th></th></tr>${AD.V.slice(0,200).map(v=>`<tr><td><input type="checkbox" aria-label="Select ${esc(v.code)}" ${VSEL.has(v.code)?'checked':''} onchange="this.checked?VSEL.add(${A(v.code)}):VSEL.delete(${A(v.code)});render()"></td><td class="code">${esc(v.code)}</td><td>${v.percent}%</td><td>${v.used_count}${v.max_uses?' of '+v.max_uses:''}</td><td>${iso(v.expires_at)||'–'}</td><td>${esc(v.label||'')}</td><td>${live(v)?'<span class="tag ready">Active</span>':'<span class="tag">Inactive</span>'}</td><td><button class="s" onclick="setVoucher(${A(v.code)},${!v.active})">${v.active?'Deactivate':'Activate'}</button></td></tr>`).join('')||'<tr><td colspan="8" class="empty">No vouchers yet.</td></tr>'}</table></div></div>`}
function vRead(){const g=id=>document.getElementById(id);if(g('vp'))VG.percent=+g('vp').value;if(g('vq'))VG.qty=+g('vq').value;if(g('vc'))VG.custom=g('vc').value;if(g('vm'))VG.max=g('vm').value;if(g('ve'))VG.exp=g('ve').value;if(g('vl'))VG.label=g('vl').value}
async function makeVouchers(){vRead();const b=VG.mode==='batch';
 const r=await rpc('create_vouchers',{p_percent:VG.percent,p_qty:b?VG.qty:1,p_custom:b?null:VG.custom,p_max_uses:b?1:(VG.max?+VG.max:null),p_expires:VG.exp||null,p_label:VG.label||null});if(!r)return;
 const codes=r.d.map(x=>typeof x==='string'?x:Object.values(x)[0]);await load();VSEL=new Set(codes);toast(codes.length+' voucher(s) created. Select them and press Print to make cards.')}
async function setVoucher(c,on){if(await rpc('set_voucher_active',{p_code:c,p_active:on})){await load()}}

/* ---------- customers ---------- */
function customersTab(){
 const q=CUQ.toLowerCase(),L=AD.C.filter(c=>!q||(c.email||'').toLowerCase().includes(q)||(c.full_name||'').toLowerCase().includes(q)||(c.phone||'').includes(q)),u=CUV&&AD.C.find(c=>c.user_id===CUV);
 if(u){const ks=AD.K.filter(k=>k.owner_id===u.user_id),os=AD.O.filter(o=>o.user_id===u.user_id);
  return `<div class="panel"><button class="s" onclick="CUV=null;render()">Back to customers</button><h2 style="margin-top:12px">${esc(u.full_name||u.email)}</h2><p class="sub">${esc(u.email)} · ${esc(u.phone||'no phone')}</p>
  <h3>Kits (${ks.length})</h3><div class="scroll"><table><tr><th>Code</th><th>Channel</th><th>Samples</th><th>Status</th><th>Registered</th><th class="n">Paid</th></tr>${ks.map(k=>`<tr><td class="code">${esc(k.code)}</td><td>${CHN[k.channel]}</td><td>${k.size}</td><td>${tag(k)}</td><td>${iso(k.registered_at)}</td><td class="n">${k.amount_pence?gbp(k.amount_pence):'–'}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">No registered kits.</td></tr>'}</table></div>
  <h3 style="margin-top:14px">Website orders (${os.length})</h3><div class="scroll"><table><tr><th>Order</th><th>Date</th><th>Items</th><th>Status</th><th class="n">Total</th></tr>${os.map(o=>`<tr><td>${esc(o.ref)}</td><td>${iso(o.created_at)}</td><td>${esc(itemsOf(o))}</td><td>${o.status==='paid'?'To dispatch':'Dispatched'}</td><td class="n">${gbp(o.total_pence)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">No website orders.</td></tr>'}</table></div></div>`}
 return `<div class="panel"><h2>Customers (${AD.C.length})</h2><div class="row" style="margin-bottom:10px"><input id="cq" placeholder="Search name, email or phone" value="${esc(CUQ)}" style="max-width:320px" onchange="CUQ=this.value;render()"><button class="s" onclick="exportCustomers()">Download CSV</button></div>
 <div class="scroll"><table><tr><th>Name</th><th>Email</th><th>Phone</th><th class="n">Kits</th><th class="n">Results ready</th><th class="n">Paid</th><th></th></tr>${L.slice(0,300).map(c=>`<tr><td>${esc(c.full_name||'–')}</td><td>${esc(c.email)}</td><td>${esc(c.phone||'')}</td><td class="n">${c.kits}</td><td class="n">${c.results_ready}</td><td class="n">${gbp(Number(c.spend_pence))}</td><td><button class="s" onclick="CUV=${A(c.user_id)};render()">History</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">No customers yet.</td></tr>'}</table></div></div>`}
async function exportCustomers(){await rpc('log_event',{p_action:'export: customers csv'});downloadCsv('customers',AD.C.map(c=>({Name:c.full_name,Email:c.email,Phone:c.phone,Kits:c.kits,'Results ready':c.results_ready,'Paid (£)':Number(c.spend_pence)/100,'First registered':iso(c.first_registered),'Last registered':iso(c.last_registered)})))}

/* ---------- team and users ---------- */
function teamTab(){
 const me=sess.email.toLowerCase();
 return `<div class="panel"><h2>Add a team member</h2><p class="sub">Enter their email and choose a role. When they sign in on the normal Sign in page with that email, the site recognises them and opens the right area. No separate login is needed.</p>
 <div class="row"><input id="tm" type="email" class="grow" placeholder="name@example.com" autocomplete="off" onkeydown="if(event.key==='Enter')addStaff()"><select id="tr" style="max-width:200px"><option value="lab">Lab</option><option value="admin">Admin</option></select><button class="p" style="margin:0" onclick="addStaff()">Add</button></div>
 <p class="hint"><b>Lab</b> sees the lab queue and uploads results. <b>Admin</b> sees everything on this page.</p></div>
 <div class="panel"><h2>Current team (${AD.S.length})</h2><div class="scroll"><table style="min-width:0"><tr><th>Email</th><th>Role</th><th></th></tr>${AD.S.map(s=>`<tr><td>${esc(s.email)}${s.email.toLowerCase()===me?' <span class="hint">(you)</span>':''}</td><td><span class="tag ${s.role==='admin'?'warn':''}">${esc(s.role)}</span></td><td>${s.email.toLowerCase()===me?'':`<button class="s" onclick="removeStaff(${A(s.email)})">Remove access</button>`}</td></tr>`).join('')}</table></div>
 ${AD.INV.length?`<h3 style="margin-top:16px">Waiting for first sign-in</h3><div class="scroll"><table style="min-width:0"><tr><th>Email</th><th>Role</th><th></th></tr>${AD.INV.map(s=>`<tr><td>${esc(s.email)}</td><td>${esc(s.role)}</td><td><button class="s" onclick="removeStaff(${A(s.email)})">Cancel</button></td></tr>`).join('')}</table></div>`:''}</div>
 <div class="panel"><h2>Remove a user account</h2><p class="sub">Deletes a person who has signed in but has no kits or orders, for example a mistyped email. Accounts with kits or orders are kept for your records, and staff must have their access removed first.</p>
 <div class="row"><input id="du" type="email" class="grow" placeholder="Email of the account to delete" autocomplete="off"><button class="danger" style="margin:0" onclick="deleteUser()">Delete account</button></div></div>`}
async function addStaff(){const e=$('#tm').value.trim(),r=await rpc('admin_add_staff',{p_email:e,p_role:$('#tr').value});if(!r)return;toast(r.d==='added'?'Added. They already have an account and can use their new access now.':'Invited. Their access starts the first time they sign in with this email.');await loadAdmin();render()}
async function removeStaff(e){if(!confirm('Remove staff access for '+e+'? They become an ordinary customer account.'))return;const r=await rpc('admin_remove_staff',{p_email:e});if(!r)return;toast('Access removed');await loadAdmin();render()}
async function deleteUser(){const e=$('#du').value.trim();if(!e)return toast('Enter an email address');if(!confirm('Permanently delete the account '+e+'?'))return;const r=await rpc('admin_delete_user',{p_email:e});if(!r)return;toast(r.d==='deleted'?'Account deleted':'No account with that email');await loadAdmin();render()}
/* ---------- settings: prices, staff, exports, go live ---------- */
async function setMfa(on){const r=await rpc('admin_set_mfa',{p_on:on});if(r){SET.mfa=on;toast(on?'Two-step sign-in is now required for staff.':'Two-step sign-in is no longer required.');render()}}
function mfaPanel(){return `<div class="panel"><h2>Two-step sign-in for staff</h2><p class="sub">Admin and lab accounts can see customer data, so we recommend a second step: a 6-digit code from an authenticator app, as well as the email code.</p><p><b>Status:</b> ${SET.mfa?'Required for all staff':'Not required yet'}</p>${SET.mfa?`<button class="s" onclick="setMfa(false)">Stop requiring it</button>`:`<ol class="hint" style="margin:0 0 10px;padding-left:20px"><li>Set it up for your own account first.</li><li>Then switch it on. Each lab user is asked to set theirs up the next time they sign in.</li></ol><button class="s" onclick="mfaStart().then(render)">1. Set up my own authenticator</button> <button class="p" style="margin:0" onclick="setMfa(true)">2. Require it for all staff</button>`}</div>`}
function settingsTab(){
 const live=MODE==='live';
 return `<section class="modep"><div class="mt"><div class="ceye">CURRENT MODE</div><h2>${live?'Live':'Test mode'}</h2><p>${live?'The site is live and taking real payments.':'Payments use Stripe test cards and nothing is charged. Switch to live only when you are ready to take real orders.'}</p></div>${live?'':'<button class="p" style="margin:0" onclick="document.getElementById(\'golive\').scrollIntoView({behavior:\'smooth\'})">Go live…</button>'}</section>
 <div class="panel"><h2>Prices</h2><p class="sub">Prices in pounds, as customers pay them. Changes apply to new orders and new shop registrations straight away.</p>
 <div class="two"><div>${[1,2,3,4,5].map(s=>`<label for="pr${s}">${s}-sample kit (£)</label><input id="pr${s}" type="number" step="0.01" min="1" value="${(PRICE[s]/100).toFixed(2)}">`).join('')}</div><div><label for="psh">Delivery fee per website order (£)</label><input id="psh" type="number" step="0.01" min="0" value="${((SET.shipping_pence||0)/100).toFixed(2)}"><p class="hint">Enter 0 for free delivery.</p></div></div>
 <button class="p" onclick="savePrices()">Save prices</button> <span class="hint">${esc(SAVEMSG)}</span></div>
 ${mfaPanel()}
 <div class="panel"><h2>Export your data</h2><p class="sub">Open in Excel or Google Sheets. Every export is logged.</p><div class="row"><button class="p" style="margin:0" onclick="fullXlsx()">Full Excel workbook</button><button class="s" onclick="csvKits()">Kits (CSV)</button><button class="s" onclick="csvOrders()">Orders (CSV)</button><button class="s" onclick="exportCustomers()">Customers (CSV)</button></div>
 <p class="hint">The workbook has monthly figures, kits, customers, orders, vouchers and the lab timeline. Customer files contain personal data. Keep them secure and delete them when no longer needed.</p></div>
 <div class="panel" id="golive"><h2>Go live <span class="badge ${live?'live':'test'}">${live?'LIVE':'TEST MODE'}</span></h2>${live?'<p>The site is live and taking real payments.</p>':goLive()}</div>
 ${live?'':`<div class="panel dz"><h2>Danger zone: delete all test data</h2><p class="sub">Starts a fresh testing session. Deletes every kit and label code, order, sale, sample, result, note and the activity log, and sets voucher usage back to zero. Customer sign-ins, voucher codes, prices and staff accounts are kept. You will need to generate new kit codes afterwards. Only available in test mode. <b>It cannot be undone.</b></p>
 <label for="rst">Type <b>DELETE</b> to confirm</label><input id="rst" value="${esc(RS.txt)}" autocomplete="off" oninput="RS.txt=this.value;document.getElementById('rsb').disabled=this.value.trim()!=='DELETE'"><button id="rsb" class="danger" ${RS.txt.trim()==='DELETE'?'':'disabled'} onclick="resetTest()">Delete all test data</button></div>`}`}
async function savePrices(){const p={};for(const s of [1,2,3,4,5]){const v=Math.round(parseFloat($('#pr'+s).value)*100);if(!(v>=100))return toast('Enter a price of £1 or more for each kit');p[s]=v}
 const sh=Math.round(parseFloat($('#psh').value||'0')*100);if(!(sh>=0))return toast('Enter a delivery fee (0 or more)');
 if(await rpc('admin_set_prices',{p_prices:p,p_shipping:sh})){SAVEMSG='Saved '+new Date().toLocaleTimeString('en-GB');const s=await sb.rpc('site_settings');if(s.data)SET=s.data;const pr=await sb.from('prices').select('size,pence');(pr.data||[]).forEach(x=>PRICE[x.size]=x.pence);render()}}
function goLive(){
 const P=AD.P||{},S=GL.st,ok=S&&S.hasLiveKey&&S.hasLiveWebhook,chk=(b,t)=>`<li>${b===null?'⏳':b?'✅':'❌'} ${t}</li>`;
 return `<p>Going live clears all test data and switches payments from Stripe’s sandbox to real money. <b>It cannot be undone.</b></p>
 <p><b>What will be deleted:</b> ${P.kits??'?'} registered or ordered kits (with their samples, results and notes), ${P.orders??'?'} orders, ${P.customers??'?'} customer profiles, ${P.accounts??'?'} test customer accounts, voucher usage and the activity log. Unused kit codes, voucher codes, prices and staff accounts are kept. Uploaded test PDFs stay in storage and can be removed in Supabase.</p>
 <p><b>Before you go live:</b></p><ul style="list-style:none;padding:0">${chk(S?!!S.hasLiveKey:null,'Stripe live secret key added to Supabase (<code>STRIPE_LIVE_SECRET_KEY</code>)')}${chk(S?!!S.hasLiveWebhook:null,'Stripe live webhook secret added (<code>STRIPE_LIVE_WEBHOOK_SECRET</code>) and a live webhook created for the same address')}${chk(S?!!S.hasEmailKey:null,'Email key added (<code>RESEND_API_KEY</code>) so confirmations send')}</ul>
 <button class="s" onclick="checkLive()">Check readiness</button>${S&&!ok?'<p class="err">Add the missing items first, then check again.</p>':''}
 ${ok?`<label for="gl">Type <b>GO LIVE</b> to confirm</label><input id="gl" value="${esc(GL.txt)}" autocomplete="off" oninput="GL.txt=this.value;document.getElementById('glb').disabled=this.value.trim()!=='GO LIVE'"><button id="glb" class="danger" ${GL.txt.trim()==='GO LIVE'?'':'disabled'} onclick="doLive()">Clear test data and go live</button>`:''}`}
let RS={txt:'',busy:false};
async function resetTest(){if(RS.busy||RS.txt.trim()!=='DELETE')return;RS.busy=true;const r=await rpc('admin_reset_test_data',{p_confirm:'DELETE'});RS.busy=false;if(!r)return;
 RS={txt:'',busy:false};SEL.clear();VSEL.clear();await load();toast('Test data deleted. Ready for a new testing session.')}
async function checkLive(){const r=await fnCall({action:'status'});if(r.error)return toast(r.error);GL.st=r.data;await loadAdmin();render()}
async function doLive(){if(GL.busy||GL.txt.trim()!=='GO LIVE')return;GL.busy=true;const r=await rpc('go_live');GL.busy=false;if(!r)return;
 const s=await sb.rpc('site_settings');if(s.data){MODE=s.data.mode;SET=s.data}GL={st:null,txt:'',busy:false};SEL.clear();VSEL.clear();await load();toast('You are live. Test data has been cleared.')}

async function fullXlsx(){
 try{await loadLib('vendor/xlsx.min.js')}catch(e){return toast('Excel export is unavailable right now')}
 await rpc('log_event',{p_action:'export: full workbook'});
 const wb=XLSX.utils.book_new(),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r.length?r:[{}]),n),gm=p=>p/100;
 const months=new Set();Object.values(EV).forEach(L=>L.forEach(i=>months.add(mk(i.t))));const M=[...months].sort(),cnt=(L,m,f)=>L.filter(i=>mk(i.t)===m&&(!f||f(i)));
 add('Monthly',M.map(m=>({Month:mLabel(m),'Registered: Amazon':cnt(EV.reg,m,i=>i.ch==='amazon').length,'Registered: Website':cnt(EV.reg,m,i=>i.ch==='web').length,'Registered: B&Q':cnt(EV.reg,m,i=>i.ch==='shop').length,'Registered: Free kits':cnt(EV.reg,m,i=>i.ch==='free').length,'Kits distributed':cnt(EV.dist,m).length,'Website orders':cnt(EV.web,m).length,'Website takings (£)':gm(cnt(EV.web,m).reduce((a,i)=>a+i.net,0)),'Free-kit payments':cnt(EV.shop,m).length,'Free-kit takings (£)':gm(cnt(EV.shop,m).reduce((a,i)=>a+i.net,0)),'Received at lab':cnt(EV.recv,m).length,'Results completed':cnt(EV.done,m).length,'Samples completed':cnt(EV.done,m).reduce((a,i)=>a+i.samples,0),'Vouchers redeemed':cnt(EV.red,m).length,'Discount given (£)':gm(cnt(EV.red,m).reduce((a,i)=>a+i.disc,0))})));
 add('Kits',kitRows());add('Orders',orderRows());
 add('Customers',AD.C.map(c=>({Name:c.full_name,Email:c.email,Phone:c.phone,Kits:c.kits,'Results ready':c.results_ready,'Paid (£)':Number(c.spend_pence)/100})));
 add('Vouchers',AD.V.map(v=>({Code:v.code,'Percent off':v.percent,Used:v.used_count,'Max uses':v.max_uses??'',Expires:iso(v.expires_at),Active:v.active?'Yes':'No',Note:v.label||''})));
 add('Lab timeline',TL.map(k=>({Kit:k.code,Samples:k.samples,Registered:iso(k.registered_at),Received:iso(k.received_at),'Analysis started':iso(k.analysis_at),Completed:iso(k.completed_at),'With asbestos':k.detected})));
 XLSX.writeFile(wb,'sample-trace-full-export-'+new Date().toISOString().slice(0,10)+'.xlsx')}
const kitRows=()=>AD.K.map(k=>({Code:k.code,Channel:CHN[k.channel],Samples:k.size,Status:LBL[k.status],Distributed:iso(k.distributed_at),Registered:iso(k.registered_at),'Customer email':k.buyer_email||'','Paid (£)':k.amount_pence?k.amount_pence/100:''}));
const orderRows=()=>AD.O.map(o=>({Order:o.ref,Date:iso(o.created_at),Customer:o.full_name,Email:o.email,Phone:o.phone,Address:[o.line1,o.line2,o.town,o.postcode].filter(Boolean).join(', '),Items:itemsOf(o),Kits:o.units,Voucher:o.voucher_code||'','Discount (£)':o.discount_pence/100,'Delivery (£)':o.shipping_pence/100,'Total (£)':o.total_pence/100,Status:o.status==='paid'?'To dispatch':'Dispatched',Dispatched:iso(o.dispatched_at)}));
async function csvKits(){await rpc('log_event',{p_action:'export: kits csv'});downloadCsv('kits',kitRows())}
async function csvOrders(){await rpc('log_event',{p_action:'export: orders csv'});downloadCsv('orders',orderRows())}

/* ---------- kit lookup (for customer enquiries) ---------- */
let LK={q:'',res:undefined,busy:false,list:null};
const LKCH={amazon:'Amazon',web:'Website',shop:'B&Q',free:'Free kits (agencies / other)'},LKST={unsold:'Not registered',awaiting_payment:'Registered, awaiting payment',registered:'Registered, waiting for the lab',received:'Received at the lab',analysis:'In analysis',ready:'Results ready'};
function lookupTab(){
 const r=LK.res;
 const list=LK.list&&LK.list.length>1?`<div class="panel"><h3>${LK.list.length} kits match “${esc(LK.q)}”${LK.list.length>=50?' (showing the newest 50)':''}</h3><div class="scroll"><table><tr><th>Kit</th><th>Customer</th><th>Email</th><th>Channel</th><th>Status</th><th></th></tr>${LK.list.map(x=>`<tr><td class="code">${esc(x.code)}</td><td>${esc(x.name||'–')}</td><td>${esc(x.email||'')}</td><td>${esc(LKCH[x.channel]||x.channel)}</td><td>${esc(LKST[x.status]||x.status)}</td><td><button class="s" onclick="lookupFor(${A(x.code)})">Open</button></td></tr>`).join('')}</table></div></div>`:'';
 return `<div class="panel"><h2>Kit lookup</h2><p class="sub">Search by kit code, customer name, email, phone or order number. Shows everything we hold about the kit, for customer enquiries.</p>
 <div class="row"><input id="lkq" class="grow" value="${esc(LK.q)}" placeholder="Kit code (AB2-V9S), name or email" autocomplete="off" oninput="LK.q=this.value" onkeydown="if(event.key==='Enter')doLookup()"><button class="p" style="margin:0" onclick="doLookup()" ${LK.busy?'disabled':''}>Look up</button></div></div>`+list+(LK.list&&LK.list.length>1&&r===undefined?'':r===undefined?'':r===null?`<div class="panel"><p><b>No kit found</b> for “${esc(LK.q)}”. Check the spelling, or try the kit code or email address.</p></div>`:lookupView(r))}
async function doLookup(){const q=(LK.q||'').trim();if(!q||LK.busy)return;LK.busy=true;LK.list=null;
 const isCode=/^[A-Za-z0-9]{3}-?[A-Za-z0-9]{3}$/.test(q.replace(/\s/g,''));let code=q;
 if(!isCode||true){const s=await rpc('admin_kit_search',{p_q:q});if(s&&Array.isArray(s.d)){const exact=s.d.find(x=>x.code===q.toUpperCase().replace(/\s/g,''));
  if(exact)code=exact.code;else if(s.d.length===1)code=s.d[0].code;else if(s.d.length>1){LK.list=s.d;LK.res=undefined;LK.busy=false;return render()}else{LK.res=null;LK.busy=false;return render()}}}
 const r=await rpc('admin_kit_lookup',{p_code:code});LK.busy=false;LK.res=r?r.d:undefined;render()}
function lookupFor(c){const keep=LK.list;LK.q=c;LK.list=null;LK.busy=true;rpc('admin_kit_lookup',{p_code:c}).then(r=>{LK.busy=false;LK.res=r?r.d:undefined;LK.list=keep&&keep.length>1?keep:null;render();window.scrollTo(0,0)})}
function lookupView(r){
 const k=r.kit,o=r.order,c=r.customer,row=(a,b)=>b===null||b===undefined||b===''?'':`<tr><th style="width:190px;text-align:left">${a}</th><td>${b}</td></tr>`,tbl=x=>`<div class="scroll"><table style="min-width:0">${x}</table></div>`;
 const dt=t=>t?fmtDT(t):'';
 const logAt=w=>{const a=(r.activity||[]).find(x=>x.action.toLowerCase().includes(w));return a?dt(a.at):''};
 let pay='';
 if(k.channel==='web'&&o)pay=row('Order',esc(o.ref)+' ('+esc(o.status)+')')+row('Paid',dt(o.paid_at)||'Not paid')+row('Kits ordered',esc(itemsOf(o)))+row('Subtotal',gbp(o.subtotal_pence))+row('Discount',o.discount_pence?gbp(o.discount_pence)+(o.voucher_code?' (voucher '+esc(o.voucher_code)+(o.voucher_percent?', '+o.voucher_percent+'%':'')+')':''):'None')+row('Delivery',gbp(o.shipping_pence))+row('Total paid',`<b>${gbp(o.total_pence)}</b>`)+row('Stripe reference',esc(o.stripe_ref));
 else if(k.channel==='free')pay=row('Payment',k.paid_at?`<b>${gbp(k.amount_pence)}</b> taken ${dt(k.paid_at)}`:'Not paid yet (customer pays when registering)')+row('Stripe reference',esc(k.stripe_ref));
 else pay=row('Payment','Taken by '+esc(LKCH[k.channel])+' at the point of sale. Nothing is paid on this site.');
 const dates=row('Code created',dt(k.created_at))+row('Marked as distributed',dt(k.distributed_at)||(k.channel==='web'&&o?'Sent with order (dispatched '+dt(o.dispatched_at)+')':'Not yet'))+(k.channel==='web'&&o?row('Ordered',dt(o.created_at))+row('Dispatched',dt(o.dispatched_at)||'Not yet'):'')+row('Registered by customer',dt(k.registered_at||(k.status!=='unsold'&&k.channel!=='free'?null:null))||(k.status==='unsold'?'Not yet':k.status==='awaiting_payment'?'Started, not paid':''))+row('Received at lab',logAt('received'))+row('Analysis started',logAt('analysis'))+row('Results ready',logAt('ready')||dt(r.report&&r.report.uploaded_at));
 const who=c?row('Name',esc(c.name))+row('Email',esc(c.email))+row('Phone',esc(c.phone)):row('Customer','No customer has registered this kit yet'+(k.buyer_email?'':'.'))+'';
 const buyer=row('Buyer email on record',esc(k.buyer_email)||'')+(o?row('Delivery name',esc(o.full_name))+row('Delivery phone',esc(o.phone))+row('Delivery address',addrOf(o)):'');
 const samples=(r.samples||[]).length?`<div class="scroll"><table><tr><th>Sample</th><th>Location</th><th>Material</th><th>Result</th></tr>${r.samples.map(s=>`<tr><td>${s.no}</td><td>${esc(s.location)}</td><td>${esc(s.material)}</td><td>${s.found===null?'Pending':s.found?`<b style="color:#B5141A">Asbestos detected</b>${s.type?' ('+esc(s.type)+')':''}`:'No asbestos detected'}</td></tr>`).join('')}</table></div>`:'<p class="hint">No samples recorded yet.</p>';
 const act=(r.activity||[]).length?tbl((r.activity).map(a=>`<tr><td style="width:190px">${dt(a.at)}</td><td>${esc(a.action)}</td><td>${esc(a.by||'system')}</td></tr>`).join('')):'<p class="hint">No activity yet.</p>';
 const notes=(r.notes||[]).length?(r.notes).map(n=>`<p style="margin:0 0 6px"><b>${esc(n.by||'')}</b> · ${dt(n.at)}<br>${esc(n.note)}</p>`).join(''):'<p class="hint">No lab notes.</p>';
 const same=(r.same_order_kits||[]).length?`<p class="hint">Other kits in the same order: ${r.same_order_kits.map(x=>`<a href="#" onclick="lookupFor(${A(x)});return false">${esc(x)}</a>`).join(', ')}</p>`:'';
 const tl=[{at:k.created_at,t:'Codes created'},...(r.activity||[]).map(x=>({at:x.at,t:x.action.charAt(0).toUpperCase()+x.action.slice(1),by:x.by}))].sort((x,y)=>new Date(x.at)-new Date(y.at));
 const timeline=`<ol class="tline">${tl.map(e=>`<li><span class="td${/looked up/i.test(e.t)?' o':''}"></span><div><b>${esc(e.t)}</b><div class="ts">${dt(e.at)}${e.by?' · '+esc(e.by):''}</div></div></li>`).join('')}</ol>`;
 const cert=(r.report?`<button class="p" style="margin:0" onclick="openPdf(${A(r.report.path)})">Open lab certificate (PDF)</button> `:'')+(k.status==='ready'?`<button class="s" style="margin:0" onclick="resendResults(${A(k.code)})">Resend results email</button> `:'')+(k.paid_at&&k.amount_pence>0&&k.channel==='free'?`<button class="s" style="margin:0" onclick="refundKit(${A(k.code)})">Refund payment</button>`:'');
 return `<section class="lksum"><span class="code lkc">${esc(k.code)}</span><span class="cchip ${k.status==='ready'?'ok':['received','analysis'].includes(k.status)?'blue':['unsold','awaiting_payment'].includes(k.status)?'warn':''}">${esc(LKST[k.status]||k.status)}</span><span class="lkm">${esc(LKCH[k.channel]||k.channel)} · ${k.size}-sample kit</span><span style="flex:1"></span>${cert}</section>${same}
 <div class="lkg"><div class="lkl"><div class="panel"><h3>Customer</h3>${tbl(who+buyer)}</div><div class="panel"><h3>Payment</h3>${tbl(pay)}</div><div class="panel"><h3>Samples and results</h3>${samples}${r.report?`<p class="hint">Certificate uploaded ${dt(r.report.uploaded_at)}${r.report.by?' by '+esc(r.report.by):''}.</p>`:'<p class="hint">No results PDF uploaded yet.</p>'}</div><div class="panel"><h3>Lab notes</h3>${notes}</div></div>
 <div class="lkr"><div class="panel"><h3>Timeline</h3>${timeline}</div><div class="panel"><h3>Key dates</h3>${tbl(dates)}</div></div></div>`}

/* ---------- business administration: renewals and deadlines ---------- */
let BZ={id:null,title:'',due:'',days:15,notes:''};
const bizLeft=d=>d?Math.round((new Date(d+'T00:00:00Z')-new Date(new Date().toISOString().slice(0,10)+'T00:00:00Z'))/864e5):null;
function bizTab(){
 const rows=AD.B.map(b=>{const n=bizLeft(b.due_date),cls=n===null?'':n<0?'bad':n<=b.remind_days?'warn':'ready',
  txt=n===null?'No date yet':n<0?'Overdue by '+(-n)+' day'+(n===-1?'':'s'):n===0?'Due today':n===1?'Tomorrow':n+' days to go';
  const when=b.due_date?new Date(b.due_date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'–';
  return `<tr><td><b>${esc(b.title)}</b>${b.notes?`<div class="hint" style="margin:2px 0 0">${esc(b.notes)}</div>`:''}</td><td>${when}</td><td><span class="tag ${cls}">${txt}</span></td><td>${b.remind_days} days before</td><td style="white-space:nowrap"><button class="s" onclick="bizEdit(${A(b.id)})">Edit</button> <button class="s" onclick="bizDel(${A(b.id)})">Delete</button></td></tr>`}).join('');
 const soon=AD.B.filter(b=>{const n=bizLeft(b.due_date);return n!==null&&n<=b.remind_days}).length;
 return `${soon?`<div class="panel" style="border-color:#FFE14A;background:#FFFBE6"><b>${soon} item${soon===1?' is':'s are'} due soon.</b> A reminder email goes to the admin team each morning until you change the date.</div>`:''}
 <div class="panel"><h2>Renewals and deadlines (${AD.B.length})</h2><div class="scroll"><table><tr><th>What</th><th>Date</th><th>Countdown</th><th>Reminder starts</th><th></th></tr>${rows||'<tr><td colspan="5" class="empty">Nothing added yet.</td></tr>'}</table></div>
 <p class="hint">Reminder emails go to everyone with admin access, once a day, starting when an item is within its reminder period (15 days by default). After you renew something, change its date to the next renewal.</p></div>
 <div class="panel"><h2>${BZ.id?'Edit item':'Add an item'}</h2>
 <label for="bzt">What is it?</label><input id="bzt" value="${esc(BZ.title)}" placeholder="e.g. Business insurance renewal">
 <div class="two"><div><label for="bzd">Date it is due</label><input id="bzd" type="date" value="${esc(BZ.due)}"></div><div><label for="bzn">Start reminding me (days before)</label><input id="bzn" type="number" min="1" max="365" value="${BZ.days}"></div></div>
 <label for="bzo">Note (optional)</label><input id="bzo" value="${esc(BZ.notes)}" placeholder="e.g. Where to renew, who to call">
 <div class="row"><button class="p" onclick="bizSave()">${BZ.id?'Save changes':'Add'}</button>${BZ.id?`<button class="s" onclick="BZ={id:null,title:'',due:'',days:15,notes:''};render()">Cancel</button>`:''}<button class="s" onclick="bizTest()">Send me the reminder email now</button></div></div>`}
function bizRead(){BZ.title=$('#bzt').value.trim();BZ.due=$('#bzd').value;BZ.days=parseInt($('#bzn').value,10)||15;BZ.notes=$('#bzo').value.trim()}
async function bizSave(){bizRead();if(!BZ.title)return toast('Type what it is first.');if(!BZ.due)return toast('Choose the date it is due.');
 const row={title:BZ.title,due_date:BZ.due,remind_days:Math.min(365,Math.max(1,BZ.days)),notes:BZ.notes||null,last_emailed_on:null};
 const r=BZ.id?await sb.from('business_reminders').update(row).eq('id',BZ.id):await sb.from('business_reminders').insert(row);
 if(r.error)return toast('Could not save: '+r.error.message);BZ={id:null,title:'',due:'',days:15,notes:''};toast('Saved');await load()}
function bizEdit(id){const b=AD.B.find(x=>x.id===id);if(!b)return;BZ={id:b.id,title:b.title,due:b.due_date||'',days:b.remind_days,notes:b.notes||''};render();window.scrollTo(0,document.body.scrollHeight)}
async function bizDel(id){const b=AD.B.find(x=>x.id===id);if(!b||!confirm('Delete "'+b.title+'"?'))return;const r=await sb.from('business_reminders').delete().eq('id',id);if(r.error)return toast('Could not delete: '+r.error.message);await load()}
async function bizTest(){const r=await opsCall({action:'run_business_reminders',force:true});toast(r.error?r.error:r.data&&r.data.n?'Sent. Check your inbox.':'Nothing is within its reminder period yet, so there is nothing to send.')}
