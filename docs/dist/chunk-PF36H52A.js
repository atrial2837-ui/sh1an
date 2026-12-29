import{c as k}from"./chunk-NI7EFKYW.js";import"./chunk-UJDQQELY.js";import{b as v,c as S}from"./chunk-B2DNJIO6.js";import{c as r}from"./chunk-WQW562TU.js";import{L as y,N as b,a as $,b as u,e as m}from"./chunk-VJOM7GU2.js";function L(s){let n=new Map;for(let l of s){let i=l.date instanceof Date?l.date:new Date(l.date||NaN),c=!Number.isNaN(i.getTime()),d=c?`${i.getFullYear()}-${String(i.getMonth()+1).padStart(2,"0")}`:"unknown";n.has(d)||n.set(d,{key:d,label:c?`${i.getFullYear()}\u5E74${i.getMonth()+1}\u6708`:"\u65E5\u4ED8\u306A\u3057",streams:[],songCount:0});let p=n.get(d);p.streams.push(l),p.songCount+=l.songs?.length||0}return[...n.values()]}function T(s,n){let l=[...s],i=e=>e.date instanceof Date?e.date.getTime():new Date(e.date||0).getTime(),c=e=>Number(e.index)||0,d=e=>e.songs?.length||0,p=(e,a)=>i(a)-i(e)||c(a)-c(e);switch(n){case"date-asc":l.sort((e,a)=>i(e)-i(a)||c(e)-c(a));break;case"songs-desc":l.sort((e,a)=>d(a)-d(e)||p(e,a));break;case"songs-asc":l.sort((e,a)=>d(e)-d(a)||p(e,a));break;case"index-desc":l.sort((e,a)=>c(a)-c(e)||p(e,a));break;case"index-asc":l.sort((e,a)=>c(e)-c(a)||p(e,a));break;case"title":l.sort((e,a)=>String(e.title||"").localeCompare(String(a.title||""),"ja")||p(e,a));break;case"date-desc":default:l.sort(p);break}return l}function w(s){return(s.songs||[]).map(n=>{let l=String(n?.title||"").trim(),i=String(n?.artist||"").trim();return i?`${l} / ${i}`:l}).filter(Boolean).join(`
`)}var I='<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M9 4H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/></svg>',M='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';function f(){let{streams:s}=r.data,n=r.timelineFilter,l=n?s.filter(o=>o.songs.some(t=>t.key===n.key)):s,i=T(l,r.timelineSort),c=r.timelineSort.startsWith("date-")?L(i):null,d=u("#panel-timeline");d.innerHTML=`
    <div class="section-header">
      <h2>${$("calendar")} \u914D\u4FE1\u30BF\u30A4\u30E0\u30E9\u30A4\u30F3</h2>
      <span class="count-pill">${i.length}\u67A0</span>
    </div>
    <div class="timeline-tools">
      <label class="timeline-sort-field" for="timeline-sort">
        <span>\u4E26\u3073\u66FF\u3048</span>
        <select id="timeline-sort" class="select-input">
          <option value="date-desc"${r.timelineSort==="date-desc"?" selected":""}>\u914D\u4FE1\u65E5\uFF08\u65B0\u3057\u3044\u9806\uFF09</option>
          <option value="date-asc"${r.timelineSort==="date-asc"?" selected":""}>\u914D\u4FE1\u65E5\uFF08\u53E4\u3044\u9806\uFF09</option>
          <option value="songs-desc"${r.timelineSort==="songs-desc"?" selected":""}>\u66F2\u6570\uFF08\u591A\u3044\u9806\uFF09</option>
          <option value="songs-asc"${r.timelineSort==="songs-asc"?" selected":""}>\u66F2\u6570\uFF08\u5C11\u306A\u3044\u9806\uFF09</option>
          <option value="index-desc"${r.timelineSort==="index-desc"?" selected":""}>\u67A0\u756A\u53F7\uFF08\u5927\u304D\u3044\u9806\uFF09</option>
          <option value="index-asc"${r.timelineSort==="index-asc"?" selected":""}>\u67A0\u756A\u53F7\uFF08\u5C0F\u3055\u3044\u9806\uFF09</option>
          <option value="title"${r.timelineSort==="title"?" selected":""}>\u30BF\u30A4\u30C8\u30EB\u9806</option>
        </select>
      </label>
      ${c?.length>1?`<label class="timeline-sort-field" for="timeline-month-jump">
        <span>\u6708\u3078\u79FB\u52D5</span>
        <select id="timeline-month-jump" class="select-input">
          <option value="">\u9078\u629E</option>
          ${c.map(o=>`<option value="${o.key}">${o.label}\uFF08${o.streams.length}\u67A0\uFF09</option>`).join("")}
        </select>
      </label>`:""}
    </div>
    <div id="timeline-filter-banner"></div>
    <div id="timeline" class="timeline"></div>
    <div class="timeline-controls" id="timeline-controls"></div>
  `,u("#timeline-sort")?.addEventListener("change",o=>{r.timelineSort=o.target.value||"date-desc",r.timelineLimit=v,f()});let p=u("#timeline-filter-banner");if(n){let o=i.reduce((t,h)=>t+h.songs.filter(g=>g.key===n.key).length,0);p.innerHTML=`
      <div class="filter-banner">
        <span class="filter-icon">${$("search")}</span>
        <div class="filter-text">
          <strong>${m(n.title)}</strong>
          <span style="color:var(--ink-mute);"> / ${m(n.artist)}</span>
          <span class="meta">\u3053\u306E\u66F2\u3092\u6B4C\u3063\u305F\u914D\u4FE1\u306E\u307F\u8868\u793A\u4E2D\uFF08${i.length}\u67A0 / ${o}\u56DE\u6B4C\u5531\uFF09</span>
        </div>
        <button class="clear-btn" id="clear-filter">${$("close")} \u7D5E\u308A\u8FBC\u307F\u3092\u89E3\u9664</button>
      </div>
    `,u("#clear-filter").addEventListener("click",()=>{r.timelineFilter=null,r.timelineLimit=v,f()})}if(!i.length){u("#timeline").innerHTML='<div class="empty-state">\u8A72\u5F53\u3059\u308B\u914D\u4FE1\u304C\u3042\u308A\u307E\u305B\u3093 \u{1F420}</div>';return}let e=c?i:i.slice(0,r.timelineLimit);if(u("#timeline").innerHTML=c?c.map((o,t)=>E(o,n,t===0)).join(""):e.map(o=>x(o,n)).join(""),u("#timeline-month-jump")?.addEventListener("change",o=>{let t=document.getElementById(`tl-month-${o.target.value}`);o.target.value="",t&&(t.open=!0,t.scrollIntoView({behavior:"smooth",block:"start"}))}),r.timelineFocus){let t=document.querySelector(`[data-streamkey="${CSS.escape(r.timelineFocus)}"]`)?.closest(".timeline-item");t?.closest(".timeline-month")?.setAttribute("open",""),t?.classList.add("focus"),t?.scrollIntoView({behavior:"smooth",block:"center"}),r.timelineFocus=null}u("#timeline").onclick=async o=>{let t=o.target.closest("[data-copy-key]");if(!t)return;o.preventDefault(),o.stopPropagation();let h=i.find(g=>b(g)===t.dataset.copyKey);if(h)try{await navigator.clipboard.writeText(w(h)),t.classList.add("is-copied"),t.setAttribute("aria-label","\u30B3\u30D4\u30FC\u6E08\u307F"),t.title="\u30B3\u30D4\u30FC\u6E08\u307F",setTimeout(()=>{t.classList.remove("is-copied"),t.setAttribute("aria-label","\u30BB\u30C8\u30EA\u3092\u30B3\u30D4\u30FC"),t.title="\u30BB\u30C8\u30EA\u3092\u30B3\u30D4\u30FC"},1200)}catch{t.classList.add("is-error"),t.setAttribute("aria-label","\u30B3\u30D4\u30FC\u306B\u5931\u6557"),t.title="\u30B3\u30D4\u30FC\u306B\u5931\u6557",setTimeout(()=>{t.classList.remove("is-error"),t.setAttribute("aria-label","\u30BB\u30C8\u30EA\u3092\u30B3\u30D4\u30FC"),t.title="\u30BB\u30C8\u30EA\u3092\u30B3\u30D4\u30FC"},1200)}};let a=u("#timeline-controls");e.length<i.length&&(a.innerHTML=`<button class="load-more-btn" id="load-more">\u3082\u3063\u3068\u898B\u308B\uFF08\u6B8B\u308A${i.length-e.length}\u67A0\uFF09</button>`,u("#load-more").addEventListener("click",()=>{r.timelineLimit+=S,f()}))}function E(s,n,l){return`
    <details class="timeline-month" id="tl-month-${s.key}"${l||n?" open":""}>
      <summary class="timeline-month-summary">
        <span class="timeline-month-label">${s.label}</span>
        <span class="timeline-month-count">${s.streams.length}\u67A0\u30FB${s.songCount}\u66F2</span>
      </summary>
      <div class="timeline-month-items">${s.streams.map(i=>x(i,n)).join("")}</div>
    </details>`}function x(s,n){let l=s.songs.map((t,h)=>`
      <li class="setlist-item${n&&t.key===n.key?" hit":""}">
        <span class="setlist-num">${h+1}.</span>
        <button class="setlist-title" type="button"
          data-songkey="${m(t.key)}"
          data-songtitle="${m(t.title)}"
          data-songartist="${m(t.artist)}"
          title="\u66F2\u8A73\u7D30\u3092\u8868\u793A">${m(t.title)}</button>
        <span class="setlist-separator">/</span>
        <button class="setlist-artist" type="button"
          data-artist-search="${m(t.artist)}"
          title="\u5168\u66F2\u30EA\u30B9\u30C8\u3067\u7D5E\u308A\u8FBC\u307F">${m(t.artist)}</button>
      </li>`).join(""),i=s.url?`<a href="${m(s.url)}" target="_blank" rel="noopener">${m(s.title||"\u914D\u4FE1")}</a>`:m(s.title||"\u914D\u4FE1"),c=s.url?`<span class="watch-actions"><a class="watch-open-link" href="${m(s.url)}" target="_blank" rel="noopener" aria-label="YouTube\u3067\u958B\u304F" title="YouTube\u3067\u958B\u304F">${M}</a></span>`:"",d=b(s),p=k(d),e=`<button class="timeline-save-btn${p?" is-saved":""}" type="button" data-playlist-add="${m(d)}" data-stream-title="${m(s.title||"\u914D\u4FE1")}" title="${p?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58"}">${$("bookmark")}</button>`,a=`<button class="timeline-copy-btn" type="button" data-copy-key="${m(d)}" aria-label="\u30BB\u30C8\u30EA\u3092\u30B3\u30D4\u30FC" title="\u30BB\u30C8\u30EA\u3092\u30B3\u30D4\u30FC">${I}</button>`;return`
    <details class="timeline-item"${n?" open":""}>
      <span class="stream-anchor" data-streamkey="${m(b(s))}"></span>
      <summary class="timeline-summary">
        <span class="timeline-date-badge">${y(s.date).replace(/^\d{4}\//,"")}</span>
        <span class="timeline-summary-main">
          <span class="timeline-head">
            <span class="timeline-stream-no">\u7B2C${s.index}\u67A0</span>
            <span class="timeline-songcount">${$("check")} ${s.songs.length}\u66F2</span>
          </span>
          <span class="timeline-title">${i}</span>
        </span>
        <span class="timeline-actions">
          ${e}
          ${a}
          ${c}
        </span>
      </summary>
      <div class="timeline-setlist"><ol class="setlist-list">${l}</ol></div>
    </details>
  `}export{f as renderTimeline};
