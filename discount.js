'use strict';
(() => {
 const options = new Map([
  ['items',['Matches expected value','Two items at $40 each give $80. Send $6 in shipping and $6 in tax in their separate fields. The $12 difference is expected.']],
  ['entire',['$12 above expected value','The event matches the amount paid. Check whether the tag included shipping and tax in the purchase value. They account for the full $12.']],
  ['gross',['$20 above expected value','The event matches the original subtotal. Check that the tag used $40 per shirt after the discount, even if the product page showed $50.']],
  ['repeat',['One ID, two requests','Both events carry D-02 and $80. GA4 can deduplicate purchases with the same transaction ID on the web. Check the reload trigger and the Ads actions before concluding the sale counted twice.']],
  ['missing',['No event captured','Check the test window, consent state and GA4 destination before changing tags. A missing row in this sample does not prove a sale went unreported.']]
 ]);
 const field = document.getElementById('outcome');
 function update() {
  const key = options.has(field.value) ? field.value : 'items';
  const [title, explanation] = options.get(key);
  document.getElementById('delta').textContent=title;
  document.getElementById('why').textContent=explanation;
  document.getElementById('replay').href='check.html?example='+key;
 }
 field.addEventListener('change',update);
 window.addEventListener('pageshow',update);
 update();
})();
