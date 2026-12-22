/* ═══ v30 (22 Dec, Pradeep on Teams; approved by Dipit) — the insight tabs work the same way.
   1. Followed, Shared with me and Shared by me are views of the same feed as All insights (the v28 rule),
      so they have the same filters (Unread, Survey, Type, Priority, Topic, Date, Activity), the same
      "N insights · N unread" line and the same card actions, including Mark as unread.
      Archived gets the same filter bar too.
   2. Every number in the Insights menu is the number of unread insights in that tab (blank when none).
   3. Only the tab you are on is highlighted in the menu.
   4. The shared insight's "What customers say" quotes get the same sentiment highlighting as every other insight. ═══ */
(function(){
  if(typeof V30_ON==='undefined' || !V30_ON) return;

  window.v30Tab = 'all';
  let next = null;
  const TABS = {followed:['seg-followed','Followed insights'], shared:['seg-shared','Shared with me'], byme:['seg-sharedby','Shared by me']};
  const tabNow = ()=> (typeof feedView!=='undefined' && feedView==='closed') ? 'archived' : v30Tab;
  const byMe = id=> (typeof V26_BYME!=='undefined') ? V26_BYME.find(s=>s.id===id) : null;
  function inTab(c, t){
    t = t || tabNow(); const id = c.dataset.id;
    if(t==='followed') return typeof followed!=='undefined' && !!followed[id];
    if(t==='shared') return typeof v28ShareOf==='function' && !!v28ShareOf(id);
    if(t==='byme') return !!byMe(id);
    return true;
  }
  window.v30InTab = inTab;

  /* ── the tab is one more filter on the feed ── */
  const _match = v9Match; v9Match = function(c){ return _match.apply(this, arguments) && inTab(c); };
  const _cards = v9Cards; v9Cards = function(){ return _cards.apply(this, arguments).filter(c=>inTab(c)); };
  let archRender = false;
  const isArch = ()=>archRender || tabNow()==='archived';
  const _unread = v7Unread;
  v7Unread = function(){ return isArch() ? v9Cards().filter(c=>c.dataset.state!=='active' && v7IsUnread(c.dataset.id)).length : _unread.apply(this, arguments); };
  // Archived shows the same filter bar
  const _rf = v9RenderFilters;
  v9RenderFilters = function(){
    if(!isArch()) return _rf.apply(this, arguments);
    archRender = true; feedView = 'active'; try{ _rf.apply(this, arguments); } finally { feedView = 'closed'; archRender = false; }
  };

  /* ── going to a tab ── */
  const _seg = segNav;
  segNav = function(v){
    if(TABS[v]){ next = v; return segNav('insights'); }
    if(v==='insights'){ v30Tab = next || 'all'; next = null; }
    return _seg.apply(this, arguments);
  };
  if(typeof v26SharedBy==='function') v26SharedBy = function(){ segNav('byme'); };
  const _l2 = v30L2;
  v30L2 = function(id){
    const t = Object.keys(TABS).find(k=>TABS[k][0]===id);
    if(t){ next = t; return _l2.call(this, 'seg-insights'); }
    return _l2.apply(this, arguments);
  };

  /* ── after every feed refresh: hide what is outside the tab, tidy dates, counts, title ── */
  function tidy(){
    const grid = document.getElementById('card-grid'); if(!grid) return;
    const t = tabNow(), all = [...grid.querySelectorAll('.insight-card')];
    all.forEach(c=>{ if(c.style.display!=='none' && !inTab(c, t)) c.style.display = 'none'; });
    if(t==='archived'){
      all.forEach(c=>{ if(c.style.display!=='none' && (!_match(c) || (v7UnreadOnly && !v7IsUnread(c.dataset.id)))) c.style.display = 'none'; });
    }
    // date headings: hide empty ones, recount the rest
    let h = null, n = 0;
    const close = ()=>{ if(!h) return; h.style.display = n ? '' : 'none'; const s = h.querySelector('.n'); if(s && n && s.textContent!==String(n)) s.textContent = n; };
    [...grid.children].forEach(e=>{
      if(e.classList.contains('v7-date')){ close(); h = e; n = 0; }
      else if(e.classList.contains('insight-card') && e.style.display!=='none') n++;
    });
    close();
    // who you shared it with, on the card, in Shared by me
    grid.querySelectorAll('.v30-t22-by').forEach(e=>{ if(t!=='byme') e.remove(); });
    if(t==='byme') all.forEach(c=>{
      const s = byMe(c.dataset.id); if(!s || c.querySelector('.v30-t22-by')) return;
      c.insertAdjacentHTML('afterbegin', `<p class="v30-t22-by">You shared this with <b>${v30E(s.to)}</b> · ${v30E(s.date)}${s.note ? `<span>“${v30E(s.note)}”</span>` : ''}</p>`);
    });
    // count line
    const label = document.getElementById('feed-count-label');
    if(label && (t!=='all')){
      const vis = all.filter(c=>c.style.display!=='none').length, un = v7Unread();
      const word = t==='archived' ? (vis===1 ? 'archived insight' : 'archived insights') : (vis===1 ? 'insight' : 'insights');
      const html = `${vis} ${word}${un ? ` <span style="color:#1a73e8;font-weight:600">· ${un} unread</span>` : ''}`;
      if(label.innerHTML!==html) label.innerHTML = html;
    }
    // "Hide shared" makes no sense inside Shared with me or Shared by me
    const hs = document.querySelector('[data-v26-hs]'); if(hs) hs.style.display = (t==='shared' || t==='byme') ? 'none' : '';
    // empty tab
    const em = document.getElementById('v30-t22-empty');
    const none = (t==='followed'||t==='shared'||t==='byme') && !all.some(c=>c.style.display!=='none');
    if(none){
      const msg = {followed:['Nothing followed yet','Follow an insight to keep an eye on how it changes over the coming weeks.'],
                   shared:['Nothing shared with you','Insights colleagues send you appear here.'],
                   byme:['You haven’t shared anything','Insights you send to colleagues appear here.']}[t];
      const filtered = v9FilterCount() || v7UnreadOnly;
      const inner = filtered ? `<b>No insights match these filters</b><p>Clear the filters to see everything in this tab.</p><button class="btn-sec" onclick="v9ClearFilters()">Clear filters</button>` : `<b>${msg[0]}</b><p>${msg[1]}</p>`;
      if(!em) grid.insertAdjacentHTML('afterend', `<div id="v30-t22-empty" class="v30-t22-empty">${inner}</div>`);
      else if(em.innerHTML!==inner) em.innerHTML = inner;
    } else if(em) em.remove();
    title(); paint();
  }
  function title(){
    const t = tabNow(), h1 = document.getElementById('page-h1'); if(!h1 || !TABS[t]) return;
    const v = document.getElementById('view-insights'); if(!v || v.classList.contains('hidden')) return;
    if(h1.textContent!==TABS[t][1]) h1.textContent = TABS[t][1];
  }
  const _vis = applyFeedVisibility;
  applyFeedVisibility = function(){ const r = _vis.apply(this, arguments); try{ tidy(); }catch(e){} return r; };

  /* ── menu: unread numbers everywhere, one highlighted tab ── */
  function unreadIn(t){
    return [...document.querySelectorAll('#card-grid .insight-card')].filter(c=>v9InMode(c) && c.dataset.state==='active' && v7IsUnread(c.dataset.id) && inTab(c, t)).length;
  }
  function paint(){
    const nav = document.getElementById('v30-nav'); if(!nav) return;
    const ids = {all:'seg-insights', followed:'seg-followed', shared:'seg-shared', byme:'seg-sharedby', archived:'v3-nav-bin'};
    Object.keys(ids).forEach(t=>{
      const b = nav.querySelector(`[data-for="${ids[t]}"] .v30-c`); if(!b) return;
      const n = t==='archived' ? '' : String(unreadIn(t) || '');
      if(b.textContent!==n) b.textContent = n;
    });
    const l1 = document.getElementById('v30-n-l1'), a = nav.querySelector('[data-for="seg-insights"] .v30-c');
    if(l1 && a && l1.textContent!==a.textContent) l1.textContent = a.textContent;
    const items = [...nav.querySelectorAll('[data-for]')];
    if(items.some(b=>b.classList.contains('active'))){
      const on = ids[tabNow()];
      items.forEach(b=>{ const want = b.dataset.for===on; if(b.classList.contains('active')!==want) b.classList.toggle('active', want); });
    }
  }
  let raf = 0;
  const later = ()=>{ if(raf) return; raf = requestAnimationFrame(()=>{ raf = 0; paint(); title(); }); };
  const start = ()=>{
    const nav = document.getElementById('v30-nav');
    if(nav) new MutationObserver(later).observe(nav, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['class']});
    const h1 = document.getElementById('page-h1');
    if(h1) new MutationObserver(later).observe(h1, {childList:true, characterData:true, subtree:true});
    paint();
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);

  /* ── the shared insight's quotes: same look and highlighting as every other insight ── */
  const HL = [/declined|payment never reached/g, /card machine kept failing/g];
  const PERSON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"></path></svg>';
  function quotes(){
    document.querySelectorAll('.v30-q').forEach((q, i)=>{
      const meta = q.querySelector('.v30-qm'), txt = meta && meta.nextElementSibling; if(!txt) return;
      const parts = meta.textContent.split('·').map(s=>s.trim()).filter(Boolean); // Respondent · store · date
      const k = /card machine/.test(txt.textContent) ? 1 : 0;
      const body = txt.innerHTML.replace(HL[k], m=>`<mark class="v3-hl">${m}</mark>`);
      const d = document.createElement('div');
      d.className = 'rounded-md p-2.5 v3-q neg v30-t22-q';
      d.style.cssText = 'background:var(--surface-2);border:1px solid var(--line-soft)';
      d.innerHTML = `<span class="av neg">${PERSON}</span><div class="qb"><div class="qm"><b>Respondent</b>${parts.slice(1).map(p=>`<span>· ${v30E(p)}</span>`).join('')}<span>· Payment failure</span></div>
        <p class="text-[13px] text-txt-1 leading-snug">${body}</p></div><span class="v3-sent neg v6-sent">Negative</span>`;
      q.replaceWith(d);
    });
    document.querySelectorAll('.v30-t22-q').forEach(q=>{
      const p = q.previousElementSibling;
      if(!(p && p.classList.contains('v30-t22-q'))){ if(!q.parentElement.classList.contains('v30-t22-qs')){ const w = document.createElement('div'); w.className = 'space-y-2 v30-t22-qs'; q.before(w); let n = q; while(n && n.classList && n.classList.contains('v30-t22-q')){ const nx = n.nextElementSibling; w.appendChild(n); n = nx; } } }
    });
  }
  let qraf = 0;
  new MutationObserver(()=>{ if(qraf) return; qraf = requestAnimationFrame(()=>{ qraf = 0; if(document.querySelector('.v30-q')) quotes(); }); })
    .observe(document.body, {childList:true, subtree:true});
})();
