const el=id=>document.getElementById(id),vc=!!el('companies'),val=id=>el(id).value.trim(),num=id=>Number(val(id));
const fmt=x=>new Intl.NumberFormat(val('currency')==='INR'?'en-IN':'en-US',{style:'currency',currency:val('currency'),maximumFractionDigits:2}).format(x);
const date=d=>[d.getUTCFullYear(),String(d.getUTCMonth()+1).padStart(2,'0'),String(d.getUTCDate()).padStart(2,'0')].join('-');
const today=new Date();today.setMinutes(today.getMinutes()-today.getTimezoneOffset());
const day=n=>date(new Date(+today+n*86400000));
function fields(parent,spec){
 for(const [id,label,value,type='number',max=1e11,step='1'] of spec){
 let l=document.createElement('label'),i=document.createElement('input');
 l.textContent=label;i.type=type;i.id=id;i.required=true;
 if(type==='number'){i.min=0;i.max=max;i.step=step}
 if(type==='text')i.maxLength=80;
 if(type==='date'){i.min='1900-01-01';i.max='2100-12-31'}
 i.value=value;l.append(i);parent.append(l)
 }}
let serial=0;
function add(name='Company '+(serial+1),cash=0,burn=0,months=3,signed=0,soft=0,offer=0){
 const k=++serial,box=document.createElement('fieldset');box.dataset.key=k;
 box.innerHTML='<legend>Company '+k+'</legend><div class="inputs"></div><button class="alt" type="button">Remove</button>';
 fields(box.querySelector('div'),[['name'+k,'Company alias',name,'text'],['cash'+k,'Cash on hand',cash],['burn'+k,'Monthly net burn',burn],['months'+k,'Months to round',months,'number',120],['firm'+k,'Confirmed outside bridge',signed],['soft'+k,'Tentative outside bridge',soft],['offer'+k,'Our proposed cheque',offer]]);
 el('companies').append(box);box.querySelector('button').onclick=()=>{if(el('companies').children.length>1){box.remove();update()}}}
if(vc){
 add('Orbit',200000,90000,4,50000,80000,120000);
 add('Lime',140000,60000,5,30000,50000,130000);
 add('Delta',120000,50000,4,0,40000,80000);
 el('add').onclick=()=>{add();update()}
}else{
 fields(el('scope'),[['task','Requested change','Add a dashboard','text'],['fee','Agreed fee',6000,'number',1e11,'.01'],['extra','Extra hours',8,'number',10000,'.25'],['cost','Internal hourly cost',60,'number',1e7,'.01'],['margin','Target margin (%)',40,'number',99,'.1'],['swap','Hours available to swap',8,'number',10000,'.25']]);
 fields(el('timeline'),[['due','Original deadline',day(14),'date'],['blocked','Client delay (workdays)',3,'number',365],['capacity','Hours available per day',4,'number',24,'.25']]);
 fields(el('invoice'),[['owed','Unpaid invoice balance',1500,'number',1e11,'.01'],['when','Payment due',day(-8),'date']]);
}
function reserve(){
 let pool=num('fund')-num('hold'),delay=num('delay'),loss=el('lose').checked;
 if(pool<0||pool>1e11||num('fund')>1e11)throw Error('Check reserves and ring-fenced obligations. The reserve must cover the ring-fenced amount.');
 let base=0,stress=0,planned=0,missing=0,lines=[],seen=new Set(),rows=[];
 for(const box of el('companies').children){
 const k=box.dataset.key,n=val('name'+k),[cash,burn,m,firm,soft,offer]=['cash','burn','months','firm','soft','offer'].map(id=>num(id+k));
 if(!n||seen.has(n.toLowerCase()))throw Error('Give each company a unique alias.');seen.add(n.toLowerCase());
 const buffer=num('buffer'),need=Math.max(0,burn*(m+buffer)-cash-firm-soft),bad=Math.max(0,burn*(m+delay+buffer)-cash-firm-(loss?0:soft)),gap=Math.max(0,bad-offer);
 rows.push({n,cash,burn,m,firm,soft,offer,need,bad,gap,buffer});
 base+=need;stress+=bad;planned+=offer;missing+=gap;
 lines.push(n+' · '+m+' → '+(m+delay)+' months\nCash '+fmt(cash)+' · burn/month '+fmt(burn)+' · confirmed '+fmt(firm)+' · tentative '+fmt(soft)+'\nBase need '+fmt(need)+' → stressed need '+fmt(bad)+'\nProposed '+fmt(offer)+' · uncovered '+fmt(gap)+(offer>bad?' · above need '+fmt(offer-bad):'')+'\n'+(gap?'Ask: Which expenses can move, or who can confirm the missing '+fmt(gap)+'?':'Ask: Are all counted funds available before cash runs out?'))
 }
 exposureData=rows;renderReserve(pool,base,stress,planned,missing,rows,delay,loss);
 const balance=(v)=>v>pool?'short by '+fmt(v-pool):'headroom '+fmt(pool-v);
 return [stress>pool?'Stress case · reserve shortfall':'Stress case · reserve remaining',fmt(Math.abs(pool-stress)),'Deployable '+fmt(pool)+'\nBase need '+fmt(base)+' → stress '+fmt(stress),
 'Bridge review · '+val('currency')+' · '+delay+' extra months · tentative funding '+(loss?'removed':'included')+'\nReserve '+fmt(num('fund'))+' less ring-fenced '+fmt(num('hold'))+' = '+fmt(pool)+'\nBase needs '+fmt(base)+' · '+balance(base)+'\nStress needs '+fmt(stress)+' · '+balance(stress)+'\nProposed cheques '+fmt(planned)+' · '+balance(planned)+'\nUncovered at companies after proposed cheques: '+fmt(missing)+'\n\n'+lines.join('\n\n')+'\n\nFlat burn. Outside bridge cash assumed available now. Closing cash buffer: '+num('buffer')+' months of burn. Confirm timing and terms before relying on these scenarios.']
}
function shift(n){let d=new Date(val('due')+'T00:00:00Z');while(n>0){d.setUTCDate(d.getUTCDate()+1);if(d.getUTCDay()%6)n--}return date(d)}
function client(){
 const task=val('task'),h=num('extra'),cost=num('cost'),m=num('margin'),cap=num('capacity'),lag=num('blocked'),owed=num('owed'),fee=num('fee');
 if((h&&!task)||!cap||(h&&!cost))throw Error('Enter a change description, positive daily hours and a cost for any extra work.');
 const quote=Math.ceil(h*cost/(1-m/100)*100-1e-6)/100,days=Math.ceil(h/cap),age=Math.round((Date.parse(day(0))-Date.parse(val('when')))/86400000);
 const draft=['Hi,','Can we confirm the next steps in writing?'];
 if(h)draft.push('For “'+task+'”, the additional '+h+' hours would add '+fmt(quote)+' to the fee, bringing it to '+fmt(fee+quote)+'. I propose delivery on '+shift(days+lag)+'.');
 if(lag)draft.push('The approval delay moves the original scope from '+val('due')+' to '+shift(lag)+' ('+lag+' working days).');
 if(h)draft.push(h<=num('swap')?'Alternatively, we can keep the fee at '+fmt(fee)+' and deliver on '+shift(lag)+' by deferring '+h+' hours of existing work. Which deliverable should move?':'To keep the original fee, I suggest scheduling this change as a separate phase.');
 if(owed)draft.push('The outstanding balance of '+fmt(owed)+(age>0?' was due on '+val('when')+' ('+age+' calendar days ago). Could you confirm the payment date?':' is due on '+val('when')+'. Please confirm it is scheduled.'));
 if(!owed&&!lag&&!h)throw Error('No change or payment to follow up on. Enter extra hours, delay or an unpaid amount.');
 draft.push('Thank you.');el('draft').value=draft.join('\n\n');renderClient(quote,fee,h,cost,lag,days,owed,age);
 return ['Proposed add-on',fmt(quote),'Delivery '+shift(lag+days)+'\nUnpaid '+fmt(owed),'Internal extra cost '+fmt(h*cost)+' · target margin '+m+'%\nFee with change '+fmt(fee+quote)+'\nApproval delay '+lag+' + extra delivery '+days+' working days\n'+(owed?(age>0?age+' days overdue':'Payment not overdue'):'No unpaid balance')+'\nAmounts owed are tracked separately from the new quote.']
}
function update(){
 el('status').textContent='';
 if(vc)el('companies').querySelectorAll('button').forEach(b=>b.disabled=el('companies').children.length===1);
 let valid=false; if(!vc)el('task').required=num('extra')>0;
 try{if(!el('inputs').checkValidity())throw Error('Complete the highlighted fields using the permitted range and increments.');
 const result=vc?reserve():client();['metric','total','summary','report'].forEach((k,i)=>el(k).textContent=result[i]);valid=true
 }catch(e){el('metric').textContent='Review inputs';el('total').textContent='—';el('summary').textContent=el('report').textContent=e.message;if(!vc)el('draft').value=''}
 if(!valid){el('kpis').replaceChildren();el('exposure').replaceChildren();if(vc){exposureData=[];el('sensitivity').replaceChildren()}}
 if(vc)el('csv').disabled=!valid;el('download').disabled=el('copy').disabled=!valid
}
const content=()=>vc?el('report').textContent+'\nhttps://kash-2026.github.io/km-showcase/tools/reserves.html':val('draft');
el('inputs').oninput=update;
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(content());el('status').textContent='Copied'}catch{el('status').textContent='Select text or download instead.'}};
el('download').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content()],{type:'text/plain'}));a.download=vc?'bridge-review.txt':'client-draft.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};

let exposureData=[];
const element=(tag,cls,text)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function cards(stats){
 el('kpis').replaceChildren(...stats.map(([label,value,state])=>{let card=element('div','kpi '+(state||''));card.append(element('span','',label),element('strong','',value));return card}));
}
function bar(label,v,max,kind){
 let wrapper=element('div'),labels=element('div','bar-label'),track=element('div','track'),fill=element('div','bar '+kind);
 labels.append(element('span','',label),element('b','',fmt(v)));fill.style.width=(max>0?Math.max(0,Math.min(100,v/max*100)):0)+'%';
 track.append(fill);wrapper.append(labels,track);return wrapper
}
function row(name,bars){
 let r=element('div','exposure-row'),b=element('div','bars');b.append(...bars);r.append(element('b','',name),b);return r
}
function renderReserve(pool,base,stress,planned,missing,rows,delay,loss){
 cards([['Deployable reserves',fmt(pool)],['Stress requirement',fmt(stress),stress>pool?'bad':'good'],['Uncovered after proposed cheques',fmt(missing),missing?'bad':'good']]);
 let max=Math.max(1,...rows.flatMap(r=>[r.bad,r.offer,r.need]));
 el('exposure').replaceChildren(...rows.map(r=>row(r.n,[bar('Base need',r.need,max,''),bar('Stress need',r.bad,max,r.gap?'short':''),bar('Our cheque',r.offer,max,'proposal')])));
 const delays=[...new Set([0,1,2,3,6,delay])].sort((a,b)=>a-b);
 const values=delays.map(d=>rows.reduce((a,r)=>a+Math.max(0,r.burn*(r.m+d+r.buffer)-r.cash-r.firm-(loss?0:r.soft)),0));
 max=Math.max(1,pool,...values);
 el('sensitivity').replaceChildren(...delays.map((d,i)=>row('+'+d+' months'+(d===delay?' · selected':''),[bar(values[i]>pool?'Funding requirement · shortage '+fmt(values[i]-pool):'Funding requirement · remaining '+fmt(pool-values[i]),values[i],max,values[i]>pool?'short':'proposal')])));
}
function renderClient(quote,fee,h,cost,lag,days,owed,age){
 cards([['Fee after approved change',fmt(fee+quote)],['Revised delivery',shift(lag+days)],['Unpaid balance',fmt(owed),owed&&age>0?'bad':'']]);
 el('exposure').replaceChildren(
 row('Price the change',[bar('Existing fee',fee,Math.max(1,fee+quote),'') ,bar('With add-on',fee+quote,Math.max(1,fee+quote),'proposal')]),
 element('p','',h<=num('swap')?'Alternative: defer '+h+' hours of existing work; target '+shift(lag)+'.':'Alternative: schedule the change as a separate phase.'),
 element('p','',owed?(age>0?'Payment is '+age+' calendar days overdue.':'Payment is due '+val('when')+'.'):'There is no unpaid balance.')
 )
}
if(vc)el('csv').onclick=()=>{
 const csv=v=>{let s=String(v);if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const rows=[['Company','Currency','Cash','Burn/month','Months to close','Confirmed bridge','Tentative bridge','Buffer months','Base need','Stress need','Proposed cheque','Uncovered'],...exposureData.map(r=>[r.n,val('currency'),r.cash,r.burn,r.m,r.firm,r.soft,r.buffer,r.need,r.bad,r.offer,r.gap])];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(csv).join(',')).join('\r\n')],{type:'text/csv'}));a.download='portfolio-exposure.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
update()
