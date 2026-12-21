/* 21 Dec — Pradeep's comments on the walk-through (approved by Dipit):
   1  "Your insights" no longer ends with "Newest insights are at the top" (the step before already explains the order).
   2  "Ask Copilot" comes before "Followed insights". */
(function(){
  if(typeof V30_ON==='undefined' || !V30_ON || typeof V30_TOUR==='undefined') return;
  const card = V30_TOUR.find(s=>s[1]==='Your insights');
  if(card) card[2] = card[2].replace(/\s*Newest insights are at the top\.?$/, '');
  const f = V30_TOUR.findIndex(s=>s[1]==='Followed insights'), a = V30_TOUR.findIndex(s=>/^Ask (Copilot|about this page)$/.test(s[1]));
  if(f>-1 && a===f+1){ const t = V30_TOUR[f]; V30_TOUR[f] = V30_TOUR[a]; V30_TOUR[a] = t; }
})();
