'use strict';
(() => {
  const el = id => document.getElementById(id);
  const txt = (id, value) => { el(id).textContent = value; };
  const tool = el('main').dataset.tool;
  const fields = [...document.querySelectorAll('.fields input,.fields select')];
  const prior = fields.map(f => f.type === 'checkbox' ? f.checked : f.value);
  function fail(id, reason) {
    el(id).setAttribute('aria-invalid', 'true');
    throw new Error(reason);
  }
  function ads() {
    const input = el('landing').value.trim();
    let dest;
    try { dest = new URL(input); } catch { fail('landing', 'Enter a complete https:// landing URL.'); }
    if (!/^https:\/\/[^/]/i.test(input) || dest.protocol !== 'https:' || dest.username || dest.password ||
        /[\s\\{}<>]/.test(input) || /%(?![0-9a-fA-F]{2})/.test(input)) {
      fail('landing','Use a public HTTPS URL with no logins, template fields or spaces.');
    }
    const keys = [...dest.searchParams.keys()];
    if (keys.some(k => /^(utm_|gclid$|gbraid$|wbraid$|device$|adgroup_id$|gad_source$)/i.test(k.trim()))) {
      fail('landing','The final URL already has tracking fields. Start with a clean landing URL so the same fields are not added twice.');
    }
    const campaign = el('campaign').value.trim();
    if (/[{}<>\x00-\x1f]/.test(campaign)) fail('campaign','Enter a readable campaign name without braces or angle brackets.');
    const encode = s => encodeURIComponent(s).replace(/[!'()*]/g,x=>'%'+x.charCodeAt(0).toString(16).toUpperCase());
    const kind = el('kind').value;
    const params = ['utm_source=google','utm_medium=cpc','utm_campaign=' + (campaign ? encode(campaign) : '{campaignid}'),'utm_id={campaignid}'];
    if (kind !== 'pmax') params.push('adgroup_id={adgroupid}');
    if (kind === 'search') params.push('utm_term={keyword}');
    if (el('device').checked) params.push('device={device}');
    const suffix = params.join('&');
    const template = el('placement').value === 'template';
    const value = (template ? '{lpurl}?' : '') + suffix;
    if (value.length>500) fail('campaign','Shorten the campaign name. Keep this example to 500 characters or fewer.');
    el('generated').value=value;
    const fake={campaignid:'123456',adgroupid:'78901',keyword:'linen%20shirt',device:'m'};
    const demo = suffix.replace(/\{(\w+)\}/g,(_,key)=>fake[key]);
    const hash = dest.hash;
    dest.hash = '';
    const url = dest.href.replace(/[?&]$/,'');
    txt('resolved',url+(dest.search.length>1?'&':'?')+demo+hash);
    txt('explain', (template ? 'Use the tracking template field only. ' : 'Paste without a leading ? in the final URL suffix field. ') +
      (kind === 'search' ? 'The preview uses a sample keyword. Keywordless clicks can return an empty term.' :
      'We omit the keyword because this campaign type can serve without one.'));
    el('example').hidden=false;
    el('clip').disabled=false;
  }
  function amount(id, min=0, units=false) {
    const input=el(id).value.trim();
    const n=Number(input);
    if (!(units ? /^\d+$/ : /^(?:\d+|\d*\.\d{1,2})$/).test(input) || !Number.isFinite(n) || n<min || n>(units ? 1000000 : 9999999)) {
      fail(id, el(id).parentNode.firstChild.textContent + (units ? ' must be a whole number from 0 to 1,000,000.' :
        ' must be between ' + min + ' and 9,999,999. Use up to two decimal places and no currency signs.'));
    }
    return units ? n : Math.round(n*100);
  }
  function calc() {
    const sale=amount('sale',0.01), goods=amount('goods'), ship=amount('ship'), fee=amount('fee');
    const count=amount('orders',0,true), spend=amount('spend'), extras=amount('dupes',0,true);
    if (extras && !count) fail('dupes','Set extra events to zero when there are no real orders.');
    const curr = new Intl.NumberFormat('en-US',{style:'currency',currency:el('currency').value});
    const cash = n => curr.format(n/100);
    const rate = n => n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'×';
    const unit=sale-goods-ship-fee;
    const after=unit*count-spend;
    txt('target',unit>0?rate(sale/unit):'No positive margin');
    txt('capacity',unit>0 ? cash(unit)+' per order available for ads before fixed costs.' :
      (unit<0?'Each order loses '+cash(-unit)+' before ad spend.':'Each order covers its variable costs with nothing left for ads.'));
    txt('margin',(100*unit/sale).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%');
    txt('real',spend?rate(sale*count/spend):'No ad spend');
    txt('inflated',spend?rate(sale*(count+extras)/spend):'No ad spend');
    txt('after',cash(after));
    txt('gap',extras ? cash(sale*extras)+' in extra reported revenue' : 'No extra revenue simulated');
    txt('advice',extras ?
      (after<0 && unit*(count+extras)>=spend ? 'Extra credits would make this look like break-even or better. Actual orders leave a shortfall of '+cash(-after)+'.' :
      'Repeat credits change the reported return. The contribution above uses the real order count.') :
      'Compare the same order dates, currency and revenue definition before investigating a discrepancy.');
    el('results').hidden=false;
  }
  function update() {
    fields.forEach(f=>f.removeAttribute('aria-invalid'));
    txt('err','');
    const unchanged=fields.every((f,i)=>(f.type==='checkbox'?f.checked:f.value)===prior[i]);
    txt('state',unchanged?'Example':'Your inputs');
    if (tool==='ads') {
      const template=el('placement').value==='template';
      txt('resultTitle',template?'Tracking template':'Final URL suffix');
      txt('clip',template?'Copy template':'Copy suffix');
      el('clip').disabled=true;
      el('generated').value='';
      el('example').hidden=true;
      txt('confirm','');
    } else el('results').hidden=true;
    try { if (tool==='ads') ads(); else calc(); }
    catch(err) { txt('err',err.message);txt('state','Check inputs'); }
  }
  fields.forEach(f=>f.addEventListener('input',update));
  el('reset').addEventListener('click',()=>{
    fields.forEach((f,i)=>{if(f.type==='checkbox') f.checked=prior[i];else f.value=prior[i];});
    update();
  });
  if(tool==='ads') el('clip').addEventListener('click',async()=>{
    const field=el('generated');
    if(!field.value)return;
    try { await navigator.clipboard.writeText(field.value); txt('confirm','Copied'); }
    catch {field.focus();field.select();txt('confirm','Selected. Copy with Ctrl+C or ⌘C.');}
  });
  update();
})();

