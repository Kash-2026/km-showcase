const $=id=>document.getElementById(id);
function route(){
 const w=$('work').value,simple=$('profile').value==='simple'&&!$('flag').checked;
 const biz=['both','business','consult'].includes(w);
 let answer='Choose how you earned money.',list=[];
 if(w==='entity'){answer='This guide covers individual returns. Confirm the entity type and applicable form with the official portal. Do not file entity income as salary.'}
 else if(w){
 list=['AIS and Form 26AS for this year','Interest statements and tax payment receipts','Records of eligible deductions and bank details'];
 if(w==='salary'||w==='both')list.unshift('Form 16 from each employer and final payslips');
 if(biz){
 answer='Start with ITR-3 for business or professional income. '+(simple?'Check ITR-4 only if you qualify for presumptive taxation and meet all other conditions. A consultant title alone does not establish section 44ADA eligibility.':'Confirm residency, income limits and special reporting before considering a simplified return.')+(w==='both'?' Include salary and client work in the same applicable personal return.':'')+' Check your past regime election and any Form 10-IEA deadline before choosing a regime.';
 list.push('Client invoices, gross receipts and expense records','Form 16A where applicable and any GST turnover reconciliation','Previous return, regime election and audit status');
 }else if(w==='salary'&&simple)answer='Review ITR-1 first for salary and ordinary bank interest. Confirm every exclusion with the portal. Use salary before withholding, not the amount credited to your bank.';
 else{answer='If there is no business or professional income, review ITR-2. Confirm whether a simpler form applies with the official selector. Classify trading or mixed income before choosing.';list.push('Relevant gain or loss statements, property, residency and overseas records')}
 }
 $('plan').textContent=answer;$('checks').replaceChildren();
 for(const text of list){let l=document.createElement('label'),i=document.createElement('input');i.type='checkbox';l.append(i,text);$('checks').append(l)}
 const update=()=>{const checked=$('checks').querySelectorAll(':checked').length;$('checkmeter').hidden=!list.length;$('checkfill').style.width=(list.length?checked/list.length*100:0)+'%';$('checkdownload').disabled=!list.length;$('progress').textContent=list.length?$('checks').querySelectorAll(':checked').length+' of '+list.length+' record groups reviewed. This tracks preparation only.':''};
 $('checks').onchange=update;update()
}
for(const id of ['work','profile','flag'])$(id).onchange=route;
route();
const rupee=x=>'₹'+Math.round(x).toLocaleString('en-IN');
function liability(x,modern){
 x=Math.round(x/10)*10;
 const levels=modern?[400000,800000,1200000,1600000,2000000,2400000]:[250000,500000,1000000];
 const rates=modern?[5,5,5,5,5,5]:[5,15,10];
 const slab=levels.reduce((a,b,i)=>a+Math.max(0,x-b)*rates[i]/100,0);
 const after=modern?Math.min(slab,Math.max(0,x-1200000)):(x<=500000?0:slab);
 return Math.round(after*1.04/10)*10
}
function calc(){
 const [p,i,e,d]=['pay','bank','exempt','ded'].map(k=>$(k).valueAsNumber);
 const out=$('amount');$('tax-kpis').hidden=true;$('tax-kpis').replaceChildren();
 if(!$('eligible').checked||['business','both','consult','entity','other'].includes($('work').value)||$('flag').checked||$('profile').value==='complex'){out.textContent='Salary illustration only. Use the official calculator for business, combined or complex income.';return}
 if(!$('math').checkValidity()||p+i>5000000||e>p||d>Math.max(0,p-e-50000)+i){out.textContent='Check all four fields. Use whole rupees, valid exemptions and deductions, and a combined income up to ₹50 lakh.';return}
 const oldBase=Math.max(0,p-e-50000)+i-d,newBase=Math.max(0,p-75000)+i;
 const o=liability(oldBase,false),n=liability(newBase,true);
 const totals=$('tax-kpis');totals.hidden=false;for(const [label,value] of [['New regime',rupee(n)],['Old regime',rupee(o)],['Difference',rupee(Math.abs(o-n))]]){let card=document.createElement('div'),a=document.createElement('span'),b=document.createElement('strong');card.className='kpi';a.textContent=label;b.textContent=value;card.append(a,b);totals.append(card)}
 out.textContent='New regime · taxable '+rupee(newBase)+' → estimated tax '+rupee(n)+'\nOld regime · taxable '+rupee(oldBase)+' → estimated tax '+rupee(o)+'\n'+(n===o?'Equal estimated tax.':(n<o?'New':'Old')+' regime lower by '+rupee(Math.abs(o-n))+' if available.')+'\nEstimated old-regime tax reduction from the deductions entered: '+rupee(liability(oldBase+d,false)-o)+'.\n\nIncludes salary standard deduction up to ₹75,000 new / ₹50,000 old, applicable section 87A rebate, new-regime marginal relief and 4% cess. Before tax already paid.'
}
$('sample').onclick=()=>{if(['business','both','consult','entity','other'].includes($('work').value)||$('flag').checked||$('profile').value==='complex'){calc();return}
 $('pay').value=1275000;$('bank').value=$('exempt').value=$('ded').value=0;$('eligible').checked=true;calc()};
$('math').oninput=calc;$('math').onreset=()=>setTimeout(calc);
for(const id of ['work','profile','flag'])$(id).addEventListener('change',calc);
$('registration').onchange=()=>{$('gstplan').textContent={unknown:'List your state, total turnover across activities, goods or services, customer locations and sales channels. Registration rules and exceptions vary. Check applicability before collecting GST.',normal:'Confirm your filing frequency and due dates in the returns dashboard. Check sales in GSTR-1, reconcile purchases against GSTR-2B, then review GSTR-3B and payment. Check nil-return requirements even for quiet periods.',composition:'Check CMP-08 payments and annual GSTR-4 on the GST portal. Do not apply the regular taxpayer credit workflow.'}[$('registration').value]};$('registration').onchange();
const topics=[
['return','Salary and consulting together?',/which (itr|form)|consult|client|freelanc|business|invoice|side job|44ad/i,'Choose salary plus consulting above. Gather Form 16, invoices, expense records and Form 16A where issued. Check ITR-3 and eligibility for ITR-4. Do not add business receipts to salary.'],
['late','Missed a deadline?',/late|miss|deadline|due date|belated/i,'Check the filing window in step 5. Confirm the correct filing section, fees and regime availability. A late return can limit your choices.'],
['gst','What is GST reconciliation?',/gst|2b|3b|input credit/i,'Compare supplier GSTIN, invoice number, year and tax with your purchase records. Investigate missing invoices and duplicate keys before reviewing credit eligibility. See step 4.'],
['ais','What is AIS?',/\bais\b|annual information/i,'The Annual Information Statement shows reported transactions such as interest. Compare it with your own records, check duplicates and use official feedback for errors. It may not include every income source.'],
['tds','What are TDS and 26AS?',/26as|tds|16a|withhold/i,'Tax deducted at source is tax withheld by a payer. Compare the tax certificate with Form 26AS. Ask the deductor to investigate a mismatch. Report gross income separately from the tax credit.'],
['pay','What is Form 16?',/salary|payslip|form ?16|employer/i,'It is the employer salary TDS certificate. Check Part B for salary and exemptions and Part A for tax withheld. Combine all employers and avoid counting standard deduction twice.'],
['regime','Can an investment save tax?',/80c|80d|regime|deduct|invest|save tax/i,'Compare both estimates using only eligible amounts. Old-regime deductions such as 80C generally do not reduce new-regime income. Check whether you can still elect the old regime.'],
['verify','Am I done after submitting?',/verify|verification|submit|acknowledg/i,'Check verification status after submission. Verify promptly on the official portal and retain the acknowledgement. Never share an OTP.']
];
for(const [,q,,a] of topics){let box=document.createElement('details'),sum=document.createElement('summary');sum.textContent=q;box.append(sum,a);$('faq').append(box)}
function answer(key){const row=topics.find(t=>t[0]===key);$('reply').textContent=row?row[3]:'I cannot match that reliably. Choose a topic below or use the official guidance.'}
$('ask').onclick=()=>answer(topics.find(t=>t[2].test($('query').value))?.[0]);
$('query').onkeydown=e=>{if(e.key==='Enter')$('ask').click()};
async function enable(){
 if(!globalThis.LanguageModel||await LanguageModel.availability()!=='available')return;
 $('ai').hidden=false;$('mode').textContent='Local AI available. Only your question is matched on this device. The model cannot calculate tax or file.';
 $('ai').onclick=async()=>{let session;const q=$('query').value.trim();if(!q)return answer();$('ai').disabled=true;
 try{session=await LanguageModel.create();const label=await session.prompt('Select the topic closest to the user question. Respond with just its lowercase key, or unknown. '+topics.map(t=>t[0]+'='+t[1]).join('; ')+'\nQuestion: '+q);answer(label.trim().toLowerCase())}catch{$('reply').textContent='AI unavailable. Use Find an answer.'}finally{session?.destroy();$('ai').disabled=false}}
}
enable().catch(()=>{});

$('checkdownload').onclick=()=>{const text=['Kashmakr · AY 2026–27 preparation checklist',$('plan').textContent,...Array.from($('checks').querySelectorAll('label'),l=>(l.querySelector('input').checked?'[x] ':'[ ] ')+l.textContent),'Review eligibility and submit only on the official portal.'];let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text.join('\n\n')],{type:'text/plain'}));a.download='itr-preparation-checklist.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
document.getElementById('route-example').onclick=()=>{document.getElementById('work').value='salary';document.getElementById('profile').value='simple';document.getElementById('flag').checked=false;route();calc()};
