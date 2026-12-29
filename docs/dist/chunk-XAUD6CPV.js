import{d as g}from"./chunk-B2DNJIO6.js";import{c as s}from"./chunk-WQW562TU.js";import{G as C,H as w,I as L,L as S,a as f,b as y,e as o,i as M}from"./chunk-VJOM7GU2.js";function k(){let{songs:n,streams:i=[]}=s.data,e=s.rankingPeriod||"all",l=y("#panel-ranking");if(!l)return;let t=e==="all"?null:C(i,e,{now:new Date,month:s.rankingMonth,compareMonth:s.rankingCompareMonth}),c=t?w(n,t):[...n].sort((r,d)=>d.count-r.count||r.title.localeCompare(d.title,"ja")),a=s.rankingLimit,p=c.slice(0,a),u=!!s.channelData?.fullLoaded;l.innerHTML=`
    <div class="section-header">
      <h2>${f("rank")} \u30E9\u30F3\u30AD\u30F3\u30B0</h2>
      <span class="count-pill">${n.length}\u66F2\u4E2D</span>
    </div>
    <div class="ranking-toolbar">
      ${E(i,e,u)}
      ${I(c,t)}
    </div>
    ${t?P(t):""}
    ${t?.counts.size===0?`
      <div class="empty-state">\u3053\u306E\u671F\u9593\u306B\u6B4C\u5531\u8A18\u9332\u304C\u3042\u308A\u307E\u305B\u3093</div>
    `:""}
    ${t?.counts.size!==0||!t?`
      <div class="ranking-table-head${t?" has-delta":""}">
        <span>\u9806\u4F4D</span>
        <span>\u66F2\u540D</span>
        <span>\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8</span>
        <span>${t?"\u56DE\u6570\u30FB\u5897\u6E1B":"\u56DE\u6570"}</span>
        <span>${t?"\u30BF\u30B0":"\u6700\u5F8C\u306B\u6B4C\u3063\u305F\u65E5"}</span>
      </div>
      <div class="song-list ranking-list${t?" has-delta":""}">
        ${p.map((r,d)=>N(r,d+1,t)).join("")}
      </div>
      ${a<c.length?`
        <div class="timeline-controls">
          <button class="load-more-btn" id="rank-more">MORE (${c.length-a})</button>
        </div>`:""}
    `:""}
  `,l.onclick=r=>{let d=r.target.closest("[data-ranking-period]");if(!d)return;let b=d.dataset.rankingPeriod;b!==(s.rankingPeriod||"all")&&(s.rankingPeriod=b,s.rankingLimit=g,k())};let m=document.getElementById("ranking-month-select");m&&m.addEventListener("change",r=>{r.target.value&&(s.rankingMonth=r.target.value,s.rankingPeriod="month-select",s.rankingLimit=g,k())});let $=document.getElementById("ranking-compare-select");$&&$.addEventListener("change",r=>{s.rankingCompareMonth=r.target.value,k()});let v=document.getElementById("ranking-swap-compare");v&&v.addEventListener("click",()=>{let r=s.rankingMonth||"",d=s.rankingCompareMonth||"";!r||!d||(s.rankingMonth=d,s.rankingCompareMonth=r,s.rankingPeriod="month-select",s.rankingLimit=g,k())});let h=document.getElementById("rank-more");h&&h.addEventListener("click",()=>{s.rankingLimit+=50,k()})}function E(n,i,e){let l=[{key:"all",label:"\u5168\u671F\u9593"},{key:"month",label:"\u4ECA\u6708"},{key:"prev-month",label:"\u5148\u6708"},{key:"week",label:"\u76F4\u8FD17\u65E5"}],t=L(n),c=s.rankingMonth||"";return`
    <div class="ranking-period-selector">
      <div class="period-seg" role="tablist">
        ${l.map(a=>`
          <button
            class="period-btn${i===a.key?" active":""}"
            type="button"
            role="tab"
            aria-selected="${i===a.key}"
            data-ranking-period="${a.key}"
            ${!e&&a.key!=="all"?'disabled title="\u914D\u4FE1\u30C7\u30FC\u30BF\u8AAD\u307F\u8FBC\u307F\u4E2D"':""}
          >${a.key==="all"||e?a.label:a.label+" ..."}</button>
        `).join("")}
      </div>
      ${t.length&&e?`
        <select id="ranking-month-select" class="select-input period-month-select" title="\u6708\u3092\u6307\u5B9A">
          <option value="">\u6708\u3092\u9078\u3076</option>
          ${t.map(a=>{let[p,u]=a.split("-"),m=`${p}\u5E74${Number(u)}\u6708`;return`<option value="${a}"${i==="month-select"&&c===a?" selected":""}>${m}</option>`}).join("")}
        </select>
      `:""}
      ${i!=="all"&&t.length&&e?`
        <select id="ranking-compare-select" class="select-input period-month-select" title="\u5897\u6E1B\uFF08\u2191\u2193\uFF09\u306E\u6BD4\u8F03\u5148\u3092\u9078\u3076">
          <option value="">\u6BD4\u8F03: \u81EA\u52D5</option>
          ${t.map(a=>{let[p,u]=a.split("-"),m=`\u6BD4\u8F03: ${p}\u5E74${Number(u)}\u6708`;return`<option value="${a}"${(s.rankingCompareMonth||"")===a?" selected":""}>${m}</option>`}).join("")}
        </select>
        ${i==="month-select"&&c&&s.rankingCompareMonth?`
          <button id="ranking-swap-compare" class="period-btn ranking-swap-btn" type="button" title="\u8868\u793A\u6708\u3068\u6BD4\u8F03\u6708\u3092\u5165\u308C\u66FF\u3048\u308B">SWAP</button>
        `:""}
      `:""}
    </div>
  `}function I(n,i){let e=n[0],l=n.reduce((c,a)=>c+(i?a.periodCount||0:a.count||0),0),t=e?i?e.periodCount:e.count:0;return`
    <div class="ranking-summary">
      <div class="ranking-summary-item">
        <span>\u66F2\u6570</span>
        <strong>${n.length}</strong>
      </div>
      <div class="ranking-summary-item">
        <span>\u7DCF\u6B4C\u5531</span>
        <strong>${l}</strong>
      </div>
      <div class="ranking-summary-item ranking-summary-leader">
        <span>1\u4F4D\u306E\u66F2</span>
        <strong>${e?o(e.title):"-"}</strong>
        <small>${t}\u56DE</small>
      </div>
    </div>
  `}function P(n){let{label:i,prevLabel:e,counts:l,totalSongs:t}=n;return`
    <div class="ranking-period-header">
      <span class="ranking-period-label">${o(i)}</span>
      <span class="ranking-period-meta">${l.size}\u66F2\u30FB\u5408\u8A08${t}\u56DE\u6B4C\u5531
        ${e?`<span class="ranking-prev-label">\uFF08\u524D\uFF1A${o(e)}\u6BD4\uFF09</span>`:""}
      </span>
    </div>
  `}function N(n,i,e){let l=e?n.periodCount:n.count,t=e?n.periodRank:n.rank??i,c=t===1?"r1":t===2?"r2":t===3?"r3":"",a=e?`<div class="count">${l}<small>\u56DE</small></div>
       <div class="rank-delta ${R(n)}">${B(n)}</div>`:`<div class="count">${l}<small>\u56DE</small></div>`,p=e?j(n):n.lastSung?`<span class="last-date">${S(n.lastSung)}</span><span class="badge ${M(n.daysSinceLast)}">${n.daysSinceLast}\u65E5\u524D</span>`:'<span class="last-date">\u672A\u62AB\u9732</span><span class="badge never">-</span>';return`
    <div class="song-row ranking-row" data-songkey="${o(n.key)}" data-songtitle="${o(n.title)}" data-songartist="${o(n.artist)}" title="\u30AF\u30EA\u30C3\u30AF\u3067\u8A73\u7D30\u3092\u8868\u793A">
      <div class="rank ${c}">${t}</div>
      <div class="info">
        <div class="title">${o(n.title)}</div>
      </div>
      <div class="ranking-artist-cell">
        <button class="artist artist-search-btn" type="button" data-artist-search="${o(n.artist)}">${o(n.artist)}</button>
      </div>
      <div class="song-row-side ranking-count-cell">
        ${a}
      </div>
      <div class="ranking-history-cell">
        ${p}
      </div>
    </div>
  `}function j(n){let i=[];n.genre&&i.push(`<span class="genre-badge">${o(n.genre)}</span>`);for(let e of(n.tags||[]).slice(0,2))i.push(`<span class="tag-badge">${o(e)}</span>`);return i.length?i.join(""):'<span class="muted">-</span>'}function R(n){return n.isNew?"new":n.delta>0?"up":n.delta<0?"down":"same"}function B(n){return n.isNew?"NEW":n.delta>0?`\u25B2${n.delta}`:n.delta<0?`\u25BC${Math.abs(n.delta)}`:"\u2014"}export{k as renderRanking};
