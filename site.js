'use strict';
const get = id => document.getElementById(id);
const demos = {
  duplicate: ['Same ID sent twice','2 × $152.00','A repeated ID can be filtered by GA4. Check the campaign’s conversion actions before removing a tag.'],
  missing: ['Nothing in this sample','0 events','Confirm the test window and consent first. Then check whether the tag sent a purchase to the intended GA4 property.'],
  value: ['Amount differs','$162.00','The event is $10 higher than expected. Check whether shipping, tax or a discount explains the difference.']
};
const tabs = document.querySelectorAll('[data-demo]');
const address = 'amanda@converttag.com';
const entry = new URLSearchParams(location.search).get('via');
const channels = new Map([['ads','tracking template'],['roas','ROAS calculator'],
  ['check','purchase checker'],['sample','sample report'],['discount','discount example']]);
const originLabel = channels.get(entry) || '';
const subject = 'Shopify purchase check'+(originLabel?' / '+originLabel:'');
const helpText = get('form-message').textContent;
const domain = get('domain'), issue = get('issue');
const fallback = get('fallback');
if(originLabel) {
  const link = new URL(get('reserve').href);
  link.searchParams.set('client_reference_id','tool_'+entry);
  get('reserve').href=link.href;
  const fit = new URL(get('fit').href);
  fit.searchParams.set('client_reference_id','fit_'+entry);
  get('fit').href=fit.href;
  issue.value=entry==='ads'?'missing':entry==='discount'?'value':entry==='check'?'review':'duplicate';
}
function message(text, error=false) {
  get('form-message').textContent = text;
  get('form-message').classList.toggle('error',error);
}
function compose() {
  const store = domain.value.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/$/,'');
  const ok = !store || /^(?:[a-z0-9](?:[-a-z0-9]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(store);
  if (!ok) {
    message('Enter only the store domain, such as shop.example.com, or leave it blank.', true);
    get('draft').removeAttribute('href');
    domain.setAttribute('aria-invalid','true');
    return null;
  }
  domain.removeAttribute('aria-invalid');
  message(helpText);
  const body = ['Hi ConvertTag,', '', 'Could you check whether my store is a fit for the $99 purchase check?',
    ...(store ? ['Store — '+store] : []), 'Issue — '+issue.selectedOptions[0].textContent, '',
    'The most recent change I remember was …'].join('\r\n');
  get('draft').href='mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  return body;
}
function edit(){
  fallback.hidden=true;fallback.value='';compose();
}
function choose(key){
  tabs.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.demo===key)));
  ['event','money','finding'].forEach((id,i)=>{get(id).textContent=demos[key][i]});
  issue.value=key;edit();
}
tabs.forEach(el=>el.addEventListener('click',()=>choose(el.dataset.demo)));
domain.addEventListener('input',edit);
issue.addEventListener('change',edit);
get('draft').addEventListener('click',e=>{
  if (!compose()) {e.preventDefault();domain.focus()}
});
get('copy').addEventListener('click',async()=>{
  const body=compose();
  if (!body) {domain.focus();return}
  const content='To: '+address+'\r\nSubject: '+subject+'\r\n\r\n'+body;
  try{
    await navigator.clipboard.writeText(content);
    message('Copied. Paste into your email app and edit before sending.');
  }catch{
    fallback.value=content;fallback.hidden=false;fallback.select();
    message('Copy the selected text and paste it into your email app.');
  }
});
compose();
