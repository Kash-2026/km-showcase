
const form=document.querySelector('#calc'),res=document.querySelector('#result'),save=document.querySelector('#save'),key=location.pathname.split('/').pop().replace('.html','');
function compute(){
 const money=x=>new Intl.NumberFormat('en-US',{style:'currency',currency:document.querySelector('#currency')?.value||'INR',maximumFractionDigits:2}).format(x);
 const vals=Array.from(form.querySelectorAll('input'),e=>e.valueAsNumber);
 if(!form.checkValidity()||vals.some(x=>x>1e12))throw Error('Enter nonnegative numbers up to one trillion.');
 if(key==='scope'){
 const [fee,h,x,c,m]=vals;
 if(m>=100||!h||!c||!fee)throw Error('Use a positive fee, cost and original hours, with margin below 100%.');
 const extra=Math.ceil(x*c/(1-m/100)*100-1e-7)/100,full=Math.max(0,Math.ceil(((h+x)*c/(1-m/100)-fee)*100-1e-7)/100);
 return (full>extra?'Original fee is below target. The draft includes repricing the original work.\n':'')+'Cost of extra work  '+money(x*c)+'\nMargin if absorbed  '+((1-(h+x)*c/fee)*100).toFixed(1)+'%\nAdd-on at target margin  '+money(extra)+'\nMinimum increase to hit target across the whole project  '+money(full)+'\n\nClient draft\n“Adding '+x+' hours would bring our fee to '+money(fee+Math.max(extra,full))+'. '+(x<=h?'To keep the original fee, we can remove '+x+' hours of other work. Which deliverable should we defer?':'This exceeds the original hours. Can we agree on a smaller first phase?')+'”';
 }
 if(key==='bridge'){
 const [cash,burn,close,delay,end,buffer,deal]=vals;
 if(!end||![close,delay,end].every(Number.isInteger))throw Error('Use whole months and a positive milestone horizon.');
 return [close,close+delay].map((n,i)=>{
 const before=Math.max(0,Math.min(end,n)*burn-cash),need=Math.max(0,end*burn+buffer-cash-before);
 return (i?'Delayed':'Planned')+' close · month '+n+'\n'+(n>end?'Round arrives after milestone. Total interim funding including buffer  '+money(before+need):'Minimum bridge to close  '+money(before)+'\nMinimum cheque after bridge  '+money(need)+'\nSurplus / shortfall vs milestone buffer with proposed cheque and bridge  '+money(cash+before+deal-burn*end-buffer));
 }).join('\n\n');
 }
 const seen=new Set();
 return document.querySelector('#data').value.split(/\r?\n/).filter(x=>x.trim()).map((line,i)=>{
 let [id,...a]=line.split(/[|\t]/).map(v=>v.trim());
 if(!id||seen.has(id.toLowerCase())||a.length!==4||a.some(x=>x&&!/^-?\d{1,12}(\.\d{1,2})?$/.test(x)))throw Error('Check row '+(i+1)+'. Use a unique payer, four numeric columns and no thousands separators.');
 seen.add(id.toLowerCase());
 const diff=(x,y,label)=>!x||!y?label+' missing evidence':label+' '+money((Math.round(x*100)-Math.round(y*100))/100);
 return id+' — '+diff(a[0],a[1],'Books − AIS')+' · '+diff(a[2],a[3],'Certificate − 26AS')+'\n'+(a.every(Boolean)&&+a[0]===+a[1]&&+a[2]===+a[3]?'Amounts agree.':'Please confirm the reporting period, income and TDS entry for '+id+'.');
 }).join('\n\n');
}
function update(){save.disabled=true;try{const s=compute();res.textContent=s||'Enter at least one payer.';save.disabled=!s}catch(e){res.textContent=e.message}}
form.oninput=update;form.onsubmit=e=>{e.preventDefault();update()};form.onreset=()=>setTimeout(update);update();
save.onclick=()=>{const a=document.createElement('a');a.download='Kashmakr-'+key+'.txt';a.href=URL.createObjectURL(new Blob([document.title+'\n'+Array.from(form.querySelectorAll('input'),x=>x.parentNode.textContent+' '+x.value).join('\n')+'\n'+res.textContent+'\nReview only · '+location.origin+location.pathname]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
