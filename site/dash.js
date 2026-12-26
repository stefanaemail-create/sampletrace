/* Sample Trace – admin sales dashboard: date range, clickable tiles, metric tabs, interactive charts. */
let RNG={preset:'all',from:'',to:''},GRAN='auto',BD=null,DRILL=null,DTAB='overview',DD=null,PEND=[],CHARTS=[],EV={reg:[],dist:[],web:[],shop:[],done:[],recv:[],anal:[],red:[]};
const PRESETS=[['all','All time'],['24h','Last 24 hours'],['7d','Last 7 days'],['30d','Last month'],['custom','Custom period']];
const DTABS=[['overview','Overview'],['registrations','Registrations'],['sales','Sales'],['lab','Lab pipeline'],['vouchers','Vouchers']];
const CHCOL={amazon:'--s1',web:'--s2',shop:'--s3',free:'--s4'};
const pad=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const startDay=d=>new Date(d.getFullYear(),d.getMonth(),d.getDate());
const monday=d=>{const x=startDay(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const sumN=(a,f)=>a.reduce((x,i)=>x+f(i),0);
const byDesc=a=>[...a].sort((x,y)=>new Date(y.t)-new Date(x.t));

function buildEV(){
 const K=AD.K,O=AD.O;
 EV.reg=K.filter(k=>k.registered_at).map(k=>({t:k.registered_at,ch:k.channel,size:k.size,code:k.code,status:k.status}));
 EV.dist=K.filter(k=>k.distributed_at).map(k=>({t:k.distributed_at,ch:k.channel,size:k.size,code:k.code,status:k.status}));
 EV.web=O.filter(o=>o.paid_at).map(o=>({t:o.paid_at,ch:'web',ref:o.ref,units:o.units,gross:o.subtotal_pence,disc:o.discount_pence,ship:o.shipping_pence,net:o.total_pence,voucher:o.voucher_code,status:o.status,name:o.full_name}));
 EV.shop=K.filter(k=>k.channel==='free'&&k.paid_at).map(k=>({t:k.paid_at,ch:'shop',code:k.code,size:k.size,net:k.amount_pence||0}));
 EV.done=TL.filter(k=>k.completed_at).map(k=>({t:k.completed_at,code:k.code,samples:k.samples,detected:k.detected,reg:k.registered_at}));
 EV.recv=TL.filter(k=>k.received_at).map(k=>({t:k.received_at,code:k.code}));
 EV.anal=TL.filter(k=>k.analysis_at).map(k=>({t:k.analysis_at,code:k.code}));
 EV.red=AD.R.map(r=>({t:r.at,code:r.code,disc:r.discount_pence,order_id:r.order_id}));
}
function bucketKey(t,g){const d=new Date(t);return g==='hour'?ymd(d)+' '+pad(d.getHours()):g==='day'?ymd(d):g==='week'?ymd(monday(d)):d.getFullYear()+'-'+pad(d.getMonth()+1)}
function bucketList(s,e,g){const out=[];let d=g==='month'?new Date(s.getFullYear(),s.getMonth(),1):g==='week'?monday(s):startDay(s),guard=0;
 if(g==='hour'){d=new Date(s.getFullYear(),s.getMonth(),s.getDate(),s.getHours());while(d<=e&&guard++<2000){out.push(bucketKey(d,g));d=new Date(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours()+1)}return out}
 while(d<=e&&guard++<2000){out.push(bucketKey(d,g));d=g==='month'?new Date(d.getFullYear(),d.getMonth()+1,1):new Date(d.getFullYear(),d.getMonth(),d.getDate()+(g==='week'?7:1))}return out}
function bucketLabel(k,g){if(g==='hour'){const[dd,hh]=k.split(' ');return new Date(dd+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+hh+':00'}if(g==='month')return mLabel(k);const s=new Date(k+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});return g==='week'?'w/c '+s:s}
function sumBy(items,B,g,fn){fn=fn||(()=>1);const ix=new Map(B.map((k,i)=>[k,i])),out=Array(B.length).fill(0);for(const it of items){const i=ix.get(bucketKey(it.t,g));if(i!=null)out[i]+=fn(it)}return out}
function rangeNow(){
 const now=new Date(),y=now.getFullYear(),m=now.getMonth(),d=now.getDate();let s=null,e=new Date(y,m,d,23,59,59,999);
 switch(RNG.preset){case'24h':s=new Date(+now-864e5);e=now;break;case'7d':s=new Date(+now-7*864e5);e=now;break;case'30d':s=new Date(+now-30*864e5);e=now;break;
  case'custom':s=RNG.from?new Date(RNG.from+'T00:00:00'):null;if(RNG.to)e=new Date(RNG.to+'T23:59:59.999');break}
 if(!s){let min=Infinity;for(const L of Object.values(EV))for(const i of L){const x=+new Date(i.t);if(x<min)min=x}s=isFinite(min)?startDay(new Date(min)):new Date(y,m,d-30)}
 if(s>e)s=startDay(e);return{s,e}}
function computeDash(){
 const R=rangeNow(),span=(R.e-R.s)/864e5;let g=GRAN==='auto'?(span<=2?'hour':span<=45?'day':span<=200?'week':'month'):GRAN,B=bucketList(R.s,R.e,g);
 if(B.length>400&&g==='hour'){g='day';B=bucketList(R.s,R.e,g)}if(B.length>400&&g==='day'){g='week';B=bucketList(R.s,R.e,g)}if(B.length>400){g='month';B=bucketList(R.s,R.e,g)}
 const f=a=>a.filter(i=>{const x=new Date(i.t);return x>=R.s&&x<=R.e}),o={R,g,B,labels:B.map(k=>bucketLabel(k,g))};
 for(const k of Object.keys(EV))o[k]=f(EV[k]);o.sum=(items,fn)=>sumBy(items,B,g,fn);return o}
const fD=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});const fDT=d=>d.toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const ptable=(head,rows,tot)=>`<div class="scroll" style="max-height:340px;overflow:auto"><table style="min-width:0"><tr>${head.map((h,i)=>`<th class="${i?'n':''}">${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i?'n':''}">${c}</td>`).join('')}</tr>`).join('')}${tot?`<tr class="tot">${tot.map((c,i)=>`<td class="${i?'n':''}">${c}</td>`).join('')}</tr>`:''}</table></div>`;
const ltable=(head,rows)=>`<div class="scroll"><table style="min-width:0"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${head.length}" class="empty">Nothing in this period.</td></tr>`}</table></div>`;

/* ---------- dashboard page ---------- */
function dashboard(){
 const D=computeDash();DD=D;PEND=[];
 return filtersBar(D)+tilesHtml(D)+(BD?breakdown(D):'')+`<div class="tabs sub2" role="tablist">${DTABS.map(([k,l])=>`<button class="tab ${DTAB===k?'on':''}" role="tab" aria-selected="${DTAB===k}" onclick="DTAB=${A(k)};DRILL=null;render()">${l}</button>`).join('')}</div>`+({overview:tabOverview,registrations:tabRegistrations,sales:tabSales,lab:tabLab,vouchers:tabVouchers})[DTAB](D)+drillHtml(D)}
function filtersBar(D){
 return `<div class="filters"><div class="chips" role="group" aria-label="Date range">${PRESETS.map(([k,l])=>`<button class="chip ${RNG.preset===k?'on':''}" aria-pressed="${RNG.preset===k}" onclick="RNG.preset=${A(k)};DRILL=null;render()">${l}</button>`).join('')}</div>
 ${RNG.preset==='custom'?`<div class="row"><label>From <input type="date" value="${esc(RNG.from)}" onchange="RNG.from=this.value;DRILL=null;render()"></label><label>To <input type="date" value="${esc(RNG.to)}" onchange="RNG.to=this.value;DRILL=null;render()"></label></div>`:''}
 <div class="row"><span class="hint" style="margin:0">Showing ${['24h','7d','30d'].includes(RNG.preset)?fDT(D.R.s)+' to now':fD(D.R.s)+' to '+fD(D.R.e)}</span><label style="margin-left:auto">Group by <select onchange="GRAN=this.value;DRILL=null;render()">${[['auto','Automatic'],['hour','Hour'],['day','Day'],['week','Week'],['month','Month']].map(([k,l])=>`<option value="${k}" ${GRAN===k?'selected':''}>${l}</option>`).join('')}</select></label></div></div>`}
function tilesHtml(D){
 const rc=c=>D.reg.filter(i=>i.ch===c),webNet=sumN(D.web,i=>i.net),shopNet=sumN(D.shop,i=>i.net);
 const prog=AD.K.filter(k=>['registered','received','analysis'].includes(k.status)).length,todo=AD.O.filter(o=>o.status==='paid').length,pay=AD.K.filter(k=>k.status==='awaiting_payment').length;
 const T=[['reg','Kits registered',D.reg.length,sumN(D.reg,i=>i.size)+' samples',''],['regAZ','Amazon kits registered',rc('amazon').length,'','c1'],['regWeb','Website kits registered',rc('web').length,'','c2'],['regShop','B&Q kits registered',rc('shop').length,'','c3'],['regFree','Free kits registered',rc('free').length,'Agencies / other','c4'],
  ['dist','Kits distributed',D.dist.length,'Sent to customers or shops',''],['orders','Website orders',D.web.length,gbp(webNet)+' taken',''],['rev','Revenue on the site',gbp(webNet+shopNet),'Website '+gbp(webNet)+' · Free kits '+gbp(shopNet),''],['done','Results completed',D.done.length,sumN(D.done,i=>i.samples)+' samples',''],
  ['prog','In progress now',prog,'Registered, at the lab or in analysis (now)',''],['todo','Orders to dispatch',todo,'Paid, not yet sent (now)',''],['pay','Awaiting payment',pay,'Shop kits registered, unpaid (now)','']];
 return `<div class="tiles">${T.map(([k,l,v,h,c])=>`<button class="tile ${c} ${BD===k?'on':''}" aria-pressed="${BD===k}" onclick="BD=${A(BD===k?'':k)}||null;render()"><b>${v}</b><span>${l}</span><small>${h}</small></button>`).join('')}</div>`}

/* ---------- click-through breakdown of a tile ---------- */
function breakdown(D){
 const k=BD,close=`<button class="s" onclick="BD=null;render()">Close</button>`;
 const chRows=items=>['amazon','web','shop','free'].map(c=>{const a=items.filter(i=>i.ch===c);return[CHN[c],a.length,sumN(a,i=>i.size||0)]}),
  tot=items=>['Total',items.length,sumN(items,i=>i.size||0)];
 const sizeRows=items=>[1,2,3,4,5].map(s=>{const a=items.filter(i=>i.size===s);return[s+'-sample kit',a.filter(i=>i.ch==='amazon').length,a.filter(i=>i.ch==='web').length,a.filter(i=>i.ch==='shop').length,a.filter(i=>i.ch==='free').length,a.length]});
 const per=(cols)=>ptable(['Period',...cols.map(c=>c[0])],D.B.map((b,i)=>[bucketLabel(b,D.g),...cols.map(c=>c[1][i])]));
 const latestKits=items=>ltable(['Date','Kit','Channel','Samples','Status'],byDesc(items).slice(0,12).map(i=>[fD(new Date(i.t)),`<span class="code">${esc(i.code)}</span>`,CHN[i.ch],i.size,LBL[i.status]||'']));
 let title='',body='';
 if(['reg','regAZ','regWeb','regShop','regFree','dist'].includes(k)){
  const base=k==='dist'?D.dist:D.reg,ch={regAZ:'amazon',regWeb:'web',regShop:'shop',regFree:'free'}[k],items=ch?base.filter(i=>i.ch===ch):base;
  title={reg:'Kits registered',regAZ:'Amazon kits registered',regWeb:'Website kits registered',regShop:'B&Q kits registered',regFree:'Free kits registered',dist:'Kits distributed'}[k];
  body=`<div class="two"><div><h3>By channel</h3>${ptable(['Channel','Kits','Samples'],chRows(items).filter(r=>!ch||r[0]===CHN[ch]),tot(items))}</div><div><h3>By kit size</h3>${ptable(['Size','Amazon','Website','B&Q','Free','Total'],sizeRows(items))}</div></div><h3 style="margin-top:14px">By period</h3>${per([['Kits',D.sum(items)],['Samples',D.sum(items,i=>i.size)]])}<h3 style="margin-top:14px">Latest</h3>${latestKits(items)}`}
 else if(k==='orders'){
  title='Website orders';const w=D.web,gross=sumN(w,i=>i.gross),disc=sumN(w,i=>i.disc),net=sumN(w,i=>i.net),vs={};w.filter(i=>i.voucher).forEach(i=>{(vs[i.voucher]=vs[i.voucher]||{n:0,d:0});vs[i.voucher].n++;vs[i.voucher].d+=i.disc});
  body=`<div class="two"><div><h3>Summary</h3>${ptable(['','Value'],[['Orders',w.length],['Kits sold',sumN(w,i=>i.units)],['Kit value',gbp(gross)],['Voucher discounts','−'+gbp(disc)],['Delivery',gbp(sumN(w,i=>i.ship))],['Average order',gbp(w.length?net/w.length:0)]],['Taken',gbp(net)])}</div><div><h3>Vouchers used</h3>${ltable(['Code','Orders','Discount'],Object.entries(vs).map(([c,v])=>[`<span class="code">${esc(c)}</span>`,v.n,gbp(v.d)]))}</div></div><h3 style="margin-top:14px">By period</h3>${per([['Orders',D.sum(w)],['Taken',D.sum(w,i=>i.net).map(v=>gbp(v))]])}<h3 style="margin-top:14px">Latest</h3>${ltable(['Date','Order','Customer','Kits','Voucher','Total'],byDesc(w).slice(0,12).map(i=>[fD(new Date(i.t)),esc(i.ref),esc(i.name),i.units,i.voucher?esc(i.voucher):'–',gbp(i.net)]))}`}
 else if(k==='rev'){
  title='Revenue on the site';const wn=sumN(D.web,i=>i.net),sn=sumN(D.shop,i=>i.net);
  body=`${ptable(['Source','Payments','Taken'],[['Website orders',D.web.length,gbp(wn)],['Free kits paid at registration',D.shop.length,gbp(sn)]],['Total',D.web.length+D.shop.length,gbp(wn+sn)])}<p class="hint">Amazon payments are taken by Amazon, so they are not included.</p><h3 style="margin-top:14px">By period</h3>${per([['Website',D.sum(D.web,i=>i.net).map(v=>gbp(v))],['Free kits',D.sum(D.shop,i=>i.net).map(v=>gbp(v))],['Total',D.sum([...D.web,...D.shop],i=>i.net).map(v=>gbp(v))]])}`}
 else if(k==='done'){
  title='Results completed';const d=D.done,days=d.filter(i=>i.reg).map(i=>(new Date(i.t)-new Date(i.reg))/864e5),sm=sumN(d,i=>i.samples),dt=sumN(d,i=>i.detected);
  body=`${ptable(['','Value'],[['Kits completed',d.length],['Samples completed',sm],['Samples with asbestos detected',dt+(sm?' ('+Math.round(100*dt/sm)+'%)':'')],['Average days from registration to results',days.length?(days.reduce((a,b)=>a+b,0)/days.length).toFixed(1):'–']])}<h3 style="margin-top:14px">By period</h3>${per([['Kits',D.sum(d)],['Samples',D.sum(d,i=>i.samples)]])}<h3 style="margin-top:14px">Latest</h3>${ltable(['Completed','Kit','Samples','Detected'],byDesc(d).slice(0,12).map(i=>[fD(new Date(i.t)),`<span class="code">${esc(i.code)}</span>`,i.samples,i.detected]))}`}
 else if(k==='prog'){
  title='In progress now';const L=AD.K.filter(x=>['registered','received','analysis'].includes(x.status));
  body=`${ptable(['Stage','Kits'],['registered','received','analysis'].map(s=>[LBL[s],L.filter(x=>x.status===s).length]))}<h3 style="margin-top:14px">Oldest first</h3>${ltable(['Registered','Kit','Channel','Samples','Stage'],[...L].sort((a,b)=>new Date(a.registered_at)-new Date(b.registered_at)).slice(0,15).map(x=>[fD(new Date(x.registered_at)),`<span class="code">${esc(x.code)}</span>`,CHN[x.channel],x.size,LBL[x.status]]))}`}
 else if(k==='todo'){
  title='Orders to dispatch';const L=AD.O.filter(o=>o.status==='paid');
  body=`${ltable(['Paid','Order','Customer','Kits','Total'],[...L].sort((a,b)=>new Date(a.paid_at)-new Date(b.paid_at)).map(o=>[fD(new Date(o.paid_at)),esc(o.ref),esc(o.full_name),o.units,gbp(o.total_pence)]))}<p style="margin-top:10px"><button class="p" style="margin:0" onclick="ATAB='orders';ordTab='todo';BD=null;render()">Go to orders</button></p>`}
 else if(k==='pay'){
  title='Awaiting payment';const L=AD.K.filter(x=>x.status==='awaiting_payment');
  body=`<p class="sub">Free kits that a customer has registered but not yet paid for.</p>${ltable(['Kit','Samples','Customer email'],L.slice(0,30).map(x=>[`<span class="code">${esc(x.code)}</span>`,x.size,esc(x.buyer_email||'–')]))}`}
 return `<div class="panel"><div class="row" style="justify-content:space-between"><h2>${title}</h2>${close}</div>${body}</div>`}

/* ---------- charts ---------- */
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function chartBox(id,label,sets,cfgFn,small){
 if(!sets.some(s=>s.data.some(v=>v>0)))return `<p class="empty">No activity in this period.</p>`;
 PEND.push({id,cfg:cfgFn});return `<div class="chart ${small?'sm':''}"><canvas id="${id}" role="img" aria-label="${esc(label)}"></canvas></div>`}
function barCfg(labels,sets,o){o=o||{};
 const surf=cssv('--card'),line=cssv('--line'),mute=cssv('--mute'),ink=cssv('--ink'),st=o.stacked!==false,hz=!!o.horizontal,vk=hz?'x':'y';
 const fmt=v=>o.money?'£'+Number(v).toLocaleString('en-GB',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}):Number(v).toLocaleString('en-GB');
 const cat={stacked:st,grid:{display:false},ticks:{color:mute,maxRotation:0,autoSkip:true,maxTicksLimit:hz?10:12},border:{color:line}},val={stacked:st,beginAtZero:true,grid:{color:line},border:{display:false},ticks:{color:mute,precision:0,callback:fmt}};
 return{type:'bar',data:{labels,datasets:sets.map(s=>({label:s.label,data:s.data,backgroundColor:cssv(s.col),borderColor:surf,borderWidth:2,borderRadius:4,borderSkipped:false,maxBarThickness:o.thick||46}))},
  options:{indexAxis:hz?'y':'x',responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},scales:hz?{y:cat,x:val}:{x:cat,y:val},
   plugins:{legend:{display:sets.length>1,position:'top',align:'start',labels:{color:ink,usePointStyle:true,pointStyle:'rect',boxWidth:10,boxHeight:10}},
    tooltip:{callbacks:{label:c=>' '+c.dataset.label+': '+fmt(c.parsed[vk]),footer:its=>st&&its.length>1?'Total: '+fmt(its.reduce((a,i)=>a+i.parsed[vk],0)):''}}},
   onClick:(e,els)=>{if(els.length&&o.drill)o.drill(els[0].index)},onHover:(e,els)=>{e.native.target.style.cursor=o.drill&&els.length?'pointer':'default'}}}}
function adminPost(){
 CHARTS.forEach(c=>{try{c.destroy()}catch(e){}});CHARTS=[];
 if(!(sess&&sess.role==='admin'&&ATAB==='dash'&&!pg&&!printing&&PEND.length))return;
 const todo=PEND.slice();
 loadLib('vendor/chart.min.js').then(()=>{todo.forEach(p=>{const el=document.getElementById(p.id);if(el&&!el.__c){try{CHARTS.push(new Chart(el,p.cfg()));el.__c=1}catch(e){console.error(e)}}})}).catch(()=>toast('The charts could not load. The tables still work.'))}
const dr=(t)=>i=>{DRILL={t,k:DD.B[i]};render();setTimeout(()=>document.getElementById('drill')?.scrollIntoView({behavior:'smooth',block:'nearest'}),50)};
const CHSETS=D=>[['Amazon','amazon'],['Website','web'],['B&Q','shop'],['Free kits','free']].map(([l,c])=>({label:l,col:CHCOL[c],data:D.sum(D.reg.filter(i=>i.ch===c))}));
const xbtn=`<p style="margin:0 0 14px"><button class="s" onclick="tabXlsx()">Download this tab as Excel</button></p>`;

function tabOverview(D){
 const reg=CHSETS(D),rev=[{label:'Website orders',col:'--s2',data:D.sum(D.web,i=>i.net/100)},{label:'Free-kit payments',col:'--s3',data:D.sum(D.shop,i=>i.net/100)}];
 return `${xbtn}<div class="two"><div class="panel"><h2>Kits registered, by channel</h2>${chartBox('c_reg','Kits registered by channel',reg,()=>barCfg(D.labels,reg,{drill:dr('reg')}),1)}<p class="hint">Click a bar to list the kits behind it.</p></div>
 <div class="panel"><h2>Revenue taken on the site (£)</h2>${chartBox('c_rev','Revenue by source',rev,()=>barCfg(D.labels,rev,{money:true,drill:dr('rev')}),1)}<p class="hint">Amazon payments are taken by Amazon and not shown here.</p></div></div>`}
function regTable(D){
 const az=D.sum(D.reg.filter(i=>i.ch==='amazon')),wb=D.sum(D.reg.filter(i=>i.ch==='web')),sh=D.sum(D.reg.filter(i=>i.ch==='shop')),fr=D.sum(D.reg.filter(i=>i.ch==='free')),ds=D.sum(D.dist);
 return{head:['Period','Amazon','Website','B&Q','Free kits','Total registered','Kits distributed'],rows:D.B.map((b,i)=>[bucketLabel(b,D.g),az[i],wb[i],sh[i],fr[i],az[i]+wb[i]+sh[i]+fr[i],ds[i]]),tot:['Total',sumN(az,x=>x),sumN(wb,x=>x),sumN(sh,x=>x),sumN(fr,x=>x),D.reg.length,D.dist.length]}}
function tabRegistrations(D){
 const reg=CHSETS(D),sz=[['Amazon','amazon'],['Website','web'],['B&Q','shop'],['Free kits','free']].map(([l,c])=>({label:l,col:CHCOL[c],data:[1,2,3,4,5].map(s=>D.reg.filter(i=>i.ch===c&&i.size===s).length)})),t=regTable(D);
 const rate=['amazon','web','shop','free'].map(c=>{const d=AD.K.filter(k=>k.channel===c&&k.distributed_at).length,r=AD.K.filter(k=>k.channel===c&&k.distributed_at&&k.registered_at).length;return[CHN[c],D.dist.filter(i=>i.ch===c).length,D.reg.filter(i=>i.ch===c).length,d?Math.round(100*r/d)+'%  ('+r+' of '+d+')':'–']});
 return `${xbtn}<div class="two"><div class="panel"><h2>Registrations over time</h2>${chartBox('c_reg2','Kits registered by channel',reg,()=>barCfg(D.labels,reg,{drill:dr('reg')}),0)}<p class="hint">Click a bar to list the kits behind it.</p></div>
 <div class="panel"><h2>Registrations by kit size</h2>${chartBox('c_size','Kits registered by size and channel',sz,()=>barCfg(['1 sample','2 samples','3 samples','4 samples','5 samples'],sz,{horizontal:true,thick:30}),0)}</div></div>
 <div class="two"><div class="panel"><h2>By period</h2>${ptable(t.head,t.rows,t.tot)}</div><div class="panel"><h2>Registration rate by channel</h2>${ptable(['Channel','Distributed in period','Registered in period','Registered, all time'],rate)}<p class="hint">Of the kits sent out to customers or shops, how many have been registered so far.</p></div></div>`}
function salesTable(D){
 const wo=D.sum(D.web),wu=D.sum(D.web,i=>i.units),wg=D.sum(D.web,i=>i.gross),wd=D.sum(D.web,i=>i.disc),ws=D.sum(D.web,i=>i.ship),wn=D.sum(D.web,i=>i.net),so=D.sum(D.shop),sn=D.sum(D.shop,i=>i.net);
 const g=v=>gbp(v);return{head:['Period','Website orders','Kits sold','Kit value','Vouchers','Delivery','Website total','Free-kit payments','Shop total','All sales'],
  rows:D.B.map((b,i)=>[bucketLabel(b,D.g),wo[i],wu[i],g(wg[i]),'−'+g(wd[i]),g(ws[i]),g(wn[i]),so[i],g(sn[i]),g(wn[i]+sn[i])]),
  tot:['Total',D.web.length,sumN(wu,x=>x),g(sumN(wg,x=>x)),'−'+g(sumN(wd,x=>x)),g(sumN(ws,x=>x)),g(sumN(wn,x=>x)),D.shop.length,g(sumN(sn,x=>x)),g(sumN(wn,x=>x)+sumN(sn,x=>x))],raw:{wo,wu,wg,wd,ws,wn,so,sn}}}
function tabSales(D){
 const t=salesTable(D),rev=[{label:'Website orders',col:'--s2',data:t.raw.wn.map(v=>v/100)},{label:'Free-kit payments',col:'--s3',data:t.raw.sn.map(v=>v/100)}],cnt=[{label:'Website orders',col:'--s2',data:t.raw.wo},{label:'Kits sold online',col:'--s1',data:t.raw.wu}];
 return `${xbtn}<div class="two"><div class="panel"><h2>Revenue (£)</h2>${chartBox('c_rev2','Revenue by source',rev,()=>barCfg(D.labels,rev,{money:true,drill:dr('rev')}),0)}<p class="hint">Click a bar to list the orders and payments behind it.</p></div>
 <div class="panel"><h2>Website orders and kits sold</h2>${chartBox('c_ord','Website orders and kits sold',cnt,()=>barCfg(D.labels,cnt,{stacked:false,drill:dr('rev')}),0)}</div></div>
 <div class="panel"><h2>By period</h2>${ptable(t.head,t.rows,t.tot)}<p class="hint">“Website total” includes delivery and is after voucher discounts. Amazon payments are taken by Amazon and not included.</p></div>`}
function labTable(D){
 const rg=D.sum(D.reg),rv=D.sum(D.recv),an=D.sum(D.anal),dn=D.sum(D.done),sm=D.sum(D.done,i=>i.samples),dt=D.sum(D.done,i=>i.detected);
 return{head:['Period','Kits registered','Received at lab','Analysis started','Results completed','Samples completed','Samples with asbestos'],rows:D.B.map((b,i)=>[bucketLabel(b,D.g),rg[i],rv[i],an[i],dn[i],sm[i],dt[i]]),tot:['Total',D.reg.length,D.recv.length,D.anal.length,D.done.length,sumN(sm,x=>x),sumN(dt,x=>x)],raw:{rv,an,dn}}}
function tabLab(D){
 const t=labTable(D),st=[['awaiting_payment'],['registered'],['received'],['analysis'],['ready']],cur=[{label:'Kits',col:'--s1',data:st.map(([s])=>AD.K.filter(k=>k.status===s).length)}];
 const days=D.done.filter(i=>i.reg).map(i=>(new Date(i.t)-new Date(i.reg))/864e5),avg=days.length?(days.reduce((a,b)=>a+b,0)/days.length).toFixed(1):'–';
 const stages=[{label:'Received at lab',col:'--s1',data:t.raw.rv},{label:'Analysis started',col:'--s2',data:t.raw.an},{label:'Results completed',col:'--s3',data:t.raw.dn}];
 return `${xbtn}<div class="tiles"><div class="tile"><b>${avg}</b><span>Average days to results</span><small>Registration to results, in this period</small></div><div class="tile"><b>${sumN(D.done,i=>i.samples)}</b><span>Samples completed</span><small>${sumN(D.done,i=>i.detected)} with asbestos detected</small></div></div>
 <div class="two"><div class="panel"><h2>Lab activity over time</h2>${chartBox('c_lab','Lab stages over time',stages,()=>barCfg(D.labels,stages,{stacked:false,drill:dr('done')}),0)}<p class="hint">Click a bar to list the completed kits.</p></div>
 <div class="panel"><h2>Where kits are now</h2>${chartBox('c_pipe','Kits by current stage',cur,()=>barCfg(['Awaiting payment','Waiting for sample','Received at lab','In analysis','Results ready'],cur,{horizontal:true,thick:28}),0)}<p class="hint">A snapshot of all kits today, not filtered by date.</p></div></div>
 <div class="panel"><h2>By period</h2>${ptable(t.head,t.rows,t.tot)}</div>`}
function voucherTable(D){
 const m={};D.red.forEach(r=>{(m[r.code]=m[r.code]||{n:0,d:0});m[r.code].n++;m[r.code].d+=r.disc});
 return Object.entries(m).sort((a,b)=>b[1].d-a[1].d).map(([c,v])=>{const vv=AD.V.find(x=>x.code===c)||{};return[`<span class="code">${esc(c)}</span>`,esc(vv.label||'–'),(vv.percent||'')+'%',v.n,gbp(v.d)]})}
function tabVouchers(D){
 const dc=[{label:'Discount given (£)',col:'--s2',data:D.sum(D.red,i=>i.disc/100)}],red=D.sum(D.red),dd=D.sum(D.red,i=>i.disc),rows=voucherTable(D);
 return `${xbtn}<div class="tiles"><div class="tile"><b>${D.red.length}</b><span>Vouchers redeemed</span></div><div class="tile"><b>${gbp(sumN(D.red,i=>i.disc))}</b><span>Discount given</span></div><div class="tile"><b>${AD.V.filter(v=>v.active&&!(v.expires_at&&new Date(v.expires_at)<new Date())&&!(v.max_uses&&v.used_count>=v.max_uses)).length}</b><span>Active vouchers now</span></div></div>
 <div class="panel"><h2>Discount given over time (£)</h2>${chartBox('c_vou','Voucher discount over time',dc,()=>barCfg(D.labels,dc,{money:true,drill:dr('red')}),0)}</div>
 <div class="two"><div class="panel"><h2>By voucher</h2>${ltable(['Code','Campaign','Discount','Times used','Discount given'],rows)}</div><div class="panel"><h2>By period</h2>${ptable(['Period','Redeemed','Discount given'],D.B.map((b,i)=>[bucketLabel(b,D.g),red[i],gbp(dd[i]*1)]),['Total',D.red.length,gbp(sumN(D.red,i=>i.disc))])}</div></div>`}

/* ---------- what is behind a clicked bar ---------- */
function drillHtml(D){
 if(!DRILL)return '';const k=DRILL.k,inB=a=>a.filter(i=>bucketKey(i.t,D.g)===k),lab=bucketLabel(k,D.g);let body='';
 if(DRILL.t==='reg')body=ltable(['Registered','Kit','Channel','Samples','Status'],byDesc(inB(D.reg)).map(i=>[fD(new Date(i.t)),`<span class="code">${esc(i.code)}</span>`,CHN[i.ch],i.size,LBL[i.status]||'']));
 else if(DRILL.t==='rev')body=ltable(['Date','Source','Reference','Customer / kit','Taken'],byDesc([...inB(D.web),...inB(D.shop)]).map(i=>[fD(new Date(i.t)),i.ch==='web'?'Website order':'Free kit',esc(i.ref||i.code),i.ch==='web'?esc(i.name):i.size+'-sample kit',gbp(i.net)]));
 else if(DRILL.t==='done')body=ltable(['Completed','Kit','Samples','With asbestos'],byDesc(inB(D.done)).map(i=>[fD(new Date(i.t)),`<span class="code">${esc(i.code)}</span>`,i.samples,i.detected]));
 else if(DRILL.t==='red')body=ltable(['Date','Voucher','Discount'],byDesc(inB(D.red)).map(i=>[fD(new Date(i.t)),`<span class="code">${esc(i.code)}</span>`,gbp(i.disc)]));
 return `<div class="panel" id="drill"><div class="row" style="justify-content:space-between"><h2>${lab}</h2><button class="s" onclick="DRILL=null;render()">Close</button></div>${body}</div>`}

/* ---------- download the current tab ---------- */
async function tabXlsx(){
 try{await loadLib('vendor/xlsx.min.js')}catch(e){return toast('Excel export is unavailable right now')}
 await rpc('log_event',{p_action:'export: dashboard '+DTAB});
 const D=DD,wb=XLSX.utils.book_new(),add=(n,r)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r.length?r:[{}]),n);
 const asObjs=t=>t.rows.map(r=>Object.fromEntries(t.head.map((h,i)=>[h,String(r[i]).replace(/<[^>]+>/g,'')]))).concat([Object.fromEntries(t.head.map((h,i)=>[h,String(t.tot[i])]))]);
 const range=[{From:fD(D.R.s),To:fD(D.R.e),'Grouped by':D.g}];
 if(DTAB==='overview'||DTAB==='registrations'){add('Registrations by period',asObjs(regTable(D)));add('Registered kits',D.reg.map(i=>({Date:fD(new Date(i.t)),Kit:i.code,Channel:CHN[i.ch],Samples:i.size,Status:LBL[i.status]})))}
 if(DTAB==='overview'||DTAB==='sales'){add('Sales by period',asObjs(salesTable(D)));add('Website orders',D.web.map(i=>({Date:fD(new Date(i.t)),Order:i.ref,Kits:i.units,'Kit value (£)':i.gross/100,'Voucher':i.voucher||'','Discount (£)':i.disc/100,'Delivery (£)':i.ship/100,'Total (£)':i.net/100})));add('Free-kit payments',D.shop.map(i=>({Date:fD(new Date(i.t)),Kit:i.code,Samples:i.size,'Paid (£)':i.net/100})))}
 if(DTAB==='lab'){add('Lab stages by period',asObjs(labTable(D)));add('Completed kits',D.done.map(i=>({Completed:fD(new Date(i.t)),Kit:i.code,Samples:i.samples,'With asbestos':i.detected})))}
 if(DTAB==='vouchers'){add('Redemptions',D.red.map(i=>({Date:fD(new Date(i.t)),Voucher:i.code,'Discount (£)':i.disc/100})));add('By voucher',voucherTable(D).map(r=>({Voucher:r[0].replace(/<[^>]+>/g,''),Campaign:r[1],Discount:r[2],'Times used':r[3],'Discount given':r[4]})))}
 add('Report range',range);XLSX.writeFile(wb,'sample-trace-'+DTAB+'-'+new Date().toISOString().slice(0,10)+'.xlsx')}
