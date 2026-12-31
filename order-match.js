'use strict';
(() => {
  const el=id=>document.getElementById(id);
  function demo(clean){
    el('original').setAttribute('aria-pressed',String(!clean));
    el('retest').setAttribute('aria-pressed',String(clean));
    document.querySelector('.sheet').classList.toggle('clean',clean);
    el('count').textContent=clean?'6 matched':'3 to review';
    const before=['2 × $80','None','$140'],after=['$80','$100','$120'],delta=['+$80','−$100','+$20'];
    for(let i=0;i<3;i++){
      el('r'+(i+2)).textContent=clean?after[i]:before[i];
      el('g'+(i+2)).textContent=clean?'$0':delta[i];
    }
    el('finding').textContent=clean?'Each order now has one matching purchase row. The totals still agree. You’d need a separate check to verify what Google Ads uses for bidding.':'An extra $80 row and a $20 overstatement cancel out a missing $100 purchase. The other three IDs match.';
  }
  async function openFile(fragment){
    el('store').hidden=true;
    document.body.classList.add('delivered');
    el('delivery').hidden=false;
    document.title='Download Order Match · ConvertTag';
    el('ready').focus();
    try{
      if(!/^[A-Za-z0-9_-]{43}$/.test(fragment)||!window.isSecureContext)throw Error();
      const bytes=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
      const secret=bytes(fragment.replace(/-/g,'+').replace(/_/g,'/')+'=');
      const key=await crypto.subtle.importKey('raw',secret,'AES-GCM',false,['decrypt']);
      const response=await fetch('order-match.pack',{cache:'no-store',mode:'same-origin',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
      if(!response.ok)throw Error();
      const payload=bytes((await response.text()).trim());
      const file=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12),additionalData:new TextEncoder().encode('ConvertTag Order Match v1'),tagLength:128},key,payload.slice(12));
      const url=URL.createObjectURL(new Blob([file],{type:'text/html;charset=utf-8'}));
      el('download').href=url;
      el('ready').textContent='Your file is ready.';
      el('notice').textContent='Download your copy now. You can use it without an internet connection.';
      el('download').hidden=false;
      el('open').hidden=false;
    }catch{
      el('ready').textContent='Let’s recover your file.';
      el('notice').textContent='We couldn’t open the download. Check your connection and reload this page, or reopen the complete link in Chrome or Edge.';
    }
  }
  function init(){
    if(location.hash.startsWith('#download'))openFile(location.hash.slice('#download='.length));
    else{
      const route=new URLSearchParams(location.search).get('via');
      const origin=['home','check','sample','discount','csv','ads','roas'].includes(route)?route:'direct';
      for(const [index,button] of [...document.querySelectorAll('a.buy')].entries()){
        const url=new URL(button.href);
        if(url.origin==='https://buy.stripe.com'){
          url.searchParams.set('client_reference_id','match_'+origin+(index?'_bottom':'_top'));
          button.href=url.href;
        }
      }
      el('original').onclick=()=>demo(false);
      el('retest').onclick=()=>demo(true);
    }
  }
  window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#download')||!el('delivery').hidden) location.reload();});
  init();
})();

