'use strict';
function readRows(raw,orders) {
 const seen=new Set(), rows=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(rows.length>250)throw Error('Use at most 250 rows per input.');
 if(!rows.length&&orders)throw Error('Add at least one control order.');
 return rows.map((row,i)=>{
  const fields=row.split(',').map(x=>x.trim()), [id,amount,currency,eligibility]=fields;
  const problem=(orders?'Orders':'Events')+' row '+(i+1);
  if(fields.length!==(orders?4:3)||!/^[A-Za-z0-9_-]{1,40}$/.test(id)||!/^\d{1,9}(\.\d{1,2})?$/.test(amount)||!/^[A-Z]{3}$/.test(currency)||(orders&&!['yes','no','unknown'].includes(eligibility)))throw Error(problem+' needs the example format. Use anonymous IDs, positive or zero values, uppercase currency and no headings.');
  if(orders&&seen.has(id))throw Error(problem+' repeats a control ID. Enter each order once.');
  seen.add(id);return {id,cents:Math.round(Number(amount)*100),currency,eligibility};
 });
}
function compare(a,b){
 const orders=readRows(a,true),events=readRows(b,false),m=new Map();
 for(const e of events){if(!m.has(e.id))m.set(e.id,[]);m.get(e.id).push(e)}
 const display=t=>t.currency+' '+(t.cents/100).toFixed(2);
 const rows=orders.map(t=>{
  const hits=m.get(t.id)||[];m.delete(t.id);
  const reasons=[];
  if(t.eligibility==='unknown')reasons.push('Confirm eligibility');
  if(t.eligibility==='no'&&hits.length)reasons.push('Unexpected event');
  if(t.eligibility==='yes'&&!hits.length)reasons.push('No event in sample');
  if(hits.length>1)reasons.push('Repeated ID');
  if(hits.some(e=>e.currency!==t.currency))reasons.push('Currency differs');
  if(hits.some(e=>e.currency===t.currency&&e.cents!==t.cents))reasons.push('Value differs');
  return [t.id,display(t),hits.length?hits.map(display).join(' / '):'—',reasons.length?'review':t.eligibility==='no'?'excluded':'pass',reasons.join(' · ')||(t.eligibility==='no'?'Excluded':'Matched')];
 });
 for(const [id,hits]of m)rows.push([id,'—',hits.map(display).join(' / '),'review','Event without control order']);
 return rows;
}
const samples=["T-01,86.00,USD,yes\nT-02,152.00,USD,yes\nT-03,48.50,USD,yes\nT-04,109.00,USD,yes\nT-05,65.00,USD,no\nT-06,37.00,USD,yes","T-01,86.00,USD\nT-02,152.00,USD\nT-02,152.00,USD\nT-04,119.00,USD\nT-06,37.00,USD","T-01,86.00,USD\nT-02,152.00,USD\nT-03,48.50,USD\nT-04,109.00,USD\nT-06,37.00,USD"];
const element=id=>document.getElementById(id);
const panel=element('panel'),left=element('left'),right=element('right'),output=element('rows'),totals=element('totals'),mode=element('mode');
const buttons=['before','after'];const labels=['Test ID','Expected','Events','Result'];
function choose(n){buttons.forEach((b,i)=>element(b).setAttribute('aria-pressed',String(i===n)))}
function show(n){
 output.replaceChildren();totals.replaceChildren();choose(n);element('err').textContent='';
 try{
  const rows=compare(left.value,right.value);
  const sampleIndex=left.value===samples[0]?samples.slice(1).indexOf(right.value):-1;
  mode.textContent=sampleIndex===0?'Example run · fictional data':sampleIndex===1?'Example retest · fictional data':'Entered data · unverified';
  for(const [status,legend]of [['pass','matched'],['review','to review'],['excluded','excluded']]){
   const span=document.createElement('span'),b=document.createElement('b');b.textContent=rows.filter(r=>r[3]===status).length;
   span.append(b,legend);totals.append(span)
  }
  for(const row of rows){
   const tr=document.createElement('tr');
   [0,1,2,4].forEach((i,c)=>{const td=document.createElement('td'),s=document.createElement('span');td.dataset.label=labels[c];s.textContent=row[i];if(i===4)s.className='badge '+row[3];td.append(s);tr.append(td)});output.append(tr);
  }
  panel.open=false;element('print').disabled=false
 }catch(e){panel.open=true;element('err').textContent=e.message;mode.textContent='Needs correction';element('print').disabled=true}
}
function demo(n){left.value=samples[0];right.value=samples[n+1];show(n)}
function reset(){choose(-1);output.replaceChildren();totals.textContent='Press Compare rows after editing.';mode.textContent='Awaiting comparison';element('print').disabled=true;element('err').textContent=''}
buttons.forEach((id,i)=>element(id).onclick=()=>demo(i));element('print').onclick=()=>window.print();element('custom').onclick=()=>{panel.open=true;left.focus()};element('run').onclick=()=>{show(-1);if(!panel.open){totals.focus();totals.scrollIntoView({block:'center'})}};
element('clear').onclick=()=>{left.value='';right.value='';reset();left.focus()};left.oninput=right.oninput=reset;
// Only load known fictional examples. Never import user data from a URL.
const scenarios=new Map([['items',[80]],['entire',[92]],['gross',[100]],['repeat',[80,80]],['missing',[]]]);
const scenario=new URLSearchParams(location.search).get('example');
if (scenarios.has(scenario)) {
  left.value='D-01,100.00,USD,yes\nD-02,80.00,USD,yes';
  right.value=['D-01,100.00,USD',...scenarios.get(scenario).map(n=>'D-02,'+n.toFixed(2)+',USD')].join('\n');
  show(-1);
  mode.textContent='Discount example · fictional data';
  document.querySelectorAll('a[href*="index.html?via=check"]').forEach(a=>a.href=a.href.replace('?via=check','?via=discount'));
} else demo(0);
