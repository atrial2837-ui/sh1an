import{a as Mt,b as kt,c as Lt,e as Tt}from"./chunk-UJDQQELY.js";import{c as Q}from"./chunk-WQW562TU.js";import{L as G,N as L,O as ot,P as T,Q as K,a as g,b as m,e as r,h as J}from"./chunk-VJOM7GU2.js";var Ct="sh1an-playlists",Pt="sh1an-song-requests-cache-v1",Rt="sh1an-song-requests-local-v1";function b(){try{return JSON.parse(localStorage.getItem(Ct)||"[]")}catch{return[]}}function M(t){try{localStorage.setItem(Ct,JSON.stringify(t))}catch{}}function D(t){let e=b(),s={id:String(Date.now()),name:t.trim(),createdAt:new Date().toISOString(),streams:[]};return e.unshift(s),M(e),s}function It(t){M(b().filter(e=>e.id!==t))}function ct(t,e){let s=b(),a=s.find(n=>n.id===t);return!a||a.streams.includes(e)?!1:(a.streams.push(e),M(s),!0)}function At(t,e){let s=b(),a=s.find(n=>n.id===t);a&&(a.streams=a.streams.filter(n=>n!==e),M(s))}function R(t){return b().some(e=>e.streams.includes(t))}function B(){try{let t=JSON.parse(localStorage.getItem(Pt)||"null");return Array.isArray(t?.items)?t.items:[]}catch{return[]}}function j(t){try{localStorage.setItem(Pt,JSON.stringify({items:t,cachedAt:Date.now()}))}catch{}}function E(){try{return JSON.parse(localStorage.getItem(Rt)||"[]")}catch{return[]}}function U(t){try{localStorage.setItem(Rt,JSON.stringify(t))}catch{}}function Et(t){let e={id:Date.now(),title:t.title,artist:t.artist||"",note:t.note||null,requesterName:t.requesterName||null,status:"unregistered",voteCount:1,createdAt:new Date().toISOString()},s=[e,...E()];return U(s),e}function Vt(t){return`sh1an-song-request-voted:${t}`}function ut(t){try{return localStorage.getItem(Vt(t))==="1"}catch{return!1}}function dt(t){try{localStorage.setItem(Vt(t),"1")}catch{}}var pt=t=>`sh1an-song-request-owner:${t}`;function mt(t){try{return localStorage.getItem(pt(t))||""}catch{return""}}function Bt(t,e){try{localStorage.setItem(pt(t),e)}catch{}}function Nt(t){try{localStorage.removeItem(pt(t))}catch{}}var W=null,Z=!1,ft=!1;function _(){if(W===null){let t=Mt();t.length&&(W=t)}return W||[]}function bt(){return Z}function gt(t){ft||(ft=!0,Z=!0,kt().then(e=>{W=e,Z=!1,t()}))}function Ot(){Z||(ft=!1)}function N(t){if(!t?.startsWith("mv:"))return null;let e=t.slice(3);return _().find(s=>s.id===e)||null}function Y(t){let e=Lt(t);switch(t.type){case"cover":return{label:e,cls:"mv-badge-cover",sub:t.originalArtist||"\u30AB\u30D0\u30FC\u66F2"};case"office":return{label:e,cls:"mv-badge-office",sub:"Re:AcT"};case"character":return{label:e,cls:"mv-badge-character",sub:t.character||"\u30AD\u30E3\u30E9\u30BD\u30F3"};default:return{label:e,cls:"mv-badge-original",sub:"sh1an"}}}var O='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>';var vt=24,X=1,yt="newest",ve=[{key:"newest",label:"\u65B0\u3057\u3044\u9806"},{key:"oldest",label:"\u53E4\u3044\u9806"},{key:"most-songs",label:"\u66F2\u6570\u2193"},{key:"fewest-songs",label:"\u66F2\u6570\u2191"}];function ye(t,e){let s=t.slice();return e==="oldest"?s.reverse():e==="most-songs"?s.sort((a,n)=>(n.songs?.length??0)-(a.songs?.length??0)):e==="fewest-songs"?s.sort((a,n)=>(a.songs?.length??0)-(n.songs?.length??0)):s}function ht(t){if(!t.length)return`
      <div class="pl-empty-state">
        <p>\u914D\u4FE1\u30C7\u30FC\u30BF\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u3044\u307E\u3059\u2026</p>
        <p class="pl-empty-hint">\u5148\u306B\u30BF\u30A4\u30E0\u30E9\u30A4\u30F3\u30BF\u30D6\u3092\u958B\u304F\u3068\u3059\u3050\u306B\u8868\u793A\u3055\u308C\u307E\u3059</p>
      </div>`;let e=ye(t,yt),s=e.length,a=Math.max(1,Math.ceil(s/vt)),n=Math.min(Math.max(1,X),a),i=(n-1)*vt,o=e.slice(i,i+vt).map(u=>{let p=L(u),f=T(u.url),c=K(u.url),v=u.songs?.length??0;return`
      <button class="pl-sg-card" type="button" data-stream-play="${r(p)}"
        title="${r(u.title||"\u914D\u4FE1")}">
        <div class="pl-sg-thumb-wrap">
          ${f?`<img class="pl-sg-thumb" src="${r(f)}"
                data-fallback="${r(c)}"
                alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="pl-sg-thumb-placeholder"></div>'}
          <span class="pl-sg-song-badge">${v}<span class="pl-sg-badge-unit">\u66F2</span></span>
          <span class="pl-sg-add${R(p)?" is-saved":""}" role="button" tabindex="0"
            aria-label="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"
            data-playlist-add="${r(p)}" data-stream-title="${r(u.title||"\u914D\u4FE1")}"
            title="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0">${O}</span>
        </div>
        <div class="pl-sg-info">
          <span class="pl-sg-title">${r(u.title||"\u914D\u4FE1")}</span>
          <span class="pl-sg-date">${r(G(u.date)||"")}</span>
        </div>
      </button>`}).join(""),d=a>1?`
    <div class="pl-pagination">
      <button class="pl-page-btn" data-pl-page="${n-1}"
        ${n<=1?"disabled":""} type="button" aria-label="\u524D\u306E\u30DA\u30FC\u30B8">\u524D\u3078</button>
      <span class="pl-page-info">${n} / ${a}</span>
      <button class="pl-page-btn" data-pl-page="${n+1}"
        ${n>=a?"disabled":""} type="button" aria-label="\u6B21\u306E\u30DA\u30FC\u30B8">\u6B21\u3078</button>
    </div>`:"";return`${`
    <div class="pl-sort-bar">
      <label class="pl-sort-field">
        <span class="pl-sort-label">\u4E26\u3073\u66FF\u3048</span>
        <select class="select-input" id="pl-stream-sort">
          ${ve.map(u=>`<option value="${u.key}"${yt===u.key?" selected":""}>${u.label}</option>`).join("")}
        </select>
      </label>
    </div>`}<div class="pl-stream-grid" id="pl-stream-grid">${o}</div>${d}`}function Ht(){X=1}function Kt(t){let e=m("#pl-subtab-body");e&&(e.innerHTML=ht(t),e.scrollIntoView({behavior:"smooth",block:"start"}))}function Dt(t,e){let s=t.target.closest("[data-pl-page]");s&&!s.disabled&&(X=Number(s.dataset.plPage),Kt(e))}function jt(t,e){let s=t.target.closest("#pl-stream-sort");s&&(yt=s.value,X=1,Kt(e))}var tt=null;function he(t){let e=Q.data?.streams||[];for(let s of t.streams||[])if(s.startsWith("mv:")){let a=N(s);if(a?.url)return a.url}else{let a=e.find(n=>L(n)===s);if(a?.url)return a.url}return""}function et(t,e,s={}){let a=Array.isArray(t)?t.filter(Boolean):[t].filter(Boolean);if(!a.length)return;let n=a.length>1,i=()=>{try{s.onChange?.(a.some(c=>R(c)))}catch{}},l=m("#pl-add-modal");l||(l=document.createElement("div"),l.id="pl-add-modal",l.setAttribute("role","dialog"),l.setAttribute("aria-modal","true"),document.body.appendChild(l));let o=c=>a.every(v=>(c.streams||[]).includes(v)),d=c=>{let v=o(c),S=he(c),k=S?T(S):"";return`
      <button class="pl-modal-item${v?" is-saved":""}" data-pl-add="${r(c.id)}"
        type="button" role="checkbox" aria-checked="${v}">
        <span class="pl-modal-item-cover">
          ${k?`<img src="${r(k)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<span class="pl-modal-item-cover--empty">\u266A</span>'}
        </span>
        <span class="pl-modal-item-info">
          <span class="pl-modal-item-name">${r(c.name)}</span>
          <span class="pl-modal-item-count">${c.streams.length}\u66F2</span>
        </span>
        <span class="pl-modal-bookmark${v?" is-saved":""}" aria-hidden="true">${O}</span>
      </button>`},$=()=>{let c=b();return c.length?c.map(d).join(""):'<p class="pl-modal-empty">\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093<br><span style="font-size:11px">\u4E0B\u306E\u300C\u65B0\u3057\u3044\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3092\u4F5C\u6210\u300D\u304B\u3089\u8FFD\u52A0\u3067\u304D\u307E\u3059</span></p>'};document.removeEventListener("keydown",tt);let u=()=>{l.hidden=!0,document.removeEventListener("keydown",tt)},p=n?`${a.length}\u66F2\u3092\u307E\u3068\u3081\u3066\u4FDD\u5B58`:e||"\u914D\u4FE1";(()=>{l.innerHTML=`
      <div class="pl-modal-backdrop" id="pl-modal-backdrop"></div>
      <div class="pl-modal-box" role="dialog" aria-modal="true" aria-label="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58">
        <div class="pl-modal-head">
          <span class="pl-modal-head-title">\u4FDD\u5B58\u5148</span>
          <button class="pl-modal-close" id="pl-modal-close" type="button" aria-label="\u9589\u3058\u308B">${g("close")}</button>
        </div>
        <div class="pl-modal-sub">${r(p)}</div>
        <div class="pl-modal-list" id="pl-modal-list">${$()}</div>
        <button class="pl-modal-new" id="pl-modal-new" type="button">
          <span class="pl-modal-new-icon">${g("plus")}</span> \u65B0\u3057\u3044\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3092\u4F5C\u6210
        </button>
      </div>`,l.hidden=!1,l.querySelector("#pl-modal-close").addEventListener("click",u),l.querySelector("#pl-modal-backdrop").addEventListener("click",u),l.querySelector("#pl-modal-new").addEventListener("click",()=>{let c=prompt("\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u540D")?.trim();if(!c)return;let v=D(c);a.forEach(w=>ct(v.id,w)),$t(n?`\u300C${c}\u300D\u306B${a.length}\u66F2\u4FDD\u5B58\u3057\u307E\u3057\u305F`:`\u300C${c}\u300D\u306B\u4FDD\u5B58\u3057\u307E\u3057\u305F`);let S=l.querySelector("#pl-modal-list");S?.querySelector(".pl-modal-empty")&&(S.innerHTML=""),S&&S.insertAdjacentHTML("afterbegin",d(b().find(w=>w.id===v.id))),i()}),l.querySelector("#pl-modal-list").addEventListener("click",c=>{let v=c.target.closest("[data-pl-add]");if(!v)return;let S=v.dataset.plAdd,k=b(),w=k.find(P=>P.id===S);w&&(Array.isArray(w.streams)||(w.streams=[]),o(w)?(a.forEach(P=>{w.streams=w.streams.filter(ge=>ge!==P)}),M(k),$t(n?`${a.length}\u66F2\u3092\u524A\u9664\u3057\u307E\u3057\u305F`:"\u524A\u9664\u3057\u307E\u3057\u305F")):(a.forEach(P=>{w.streams.includes(P)||w.streams.push(P)}),M(k),$t(n?`\u300C${w.name}\u300D\u306B${a.length}\u66F2\u4FDD\u5B58\u3057\u307E\u3057\u305F`:`\u300C${w.name}\u300D\u306B\u4FDD\u5B58\u3057\u307E\u3057\u305F`)),v.outerHTML=d(b().find(P=>P.id===S)),i())})})(),tt=c=>{c.key==="Escape"&&u()},document.addEventListener("keydown",tt)}function $t(t){let e=m("#pl-toast");e||(e=document.createElement("div"),e.id="pl-toast",document.body.appendChild(e)),e.textContent=t,e.classList.add("pl-toast--show"),clearTimeout(e._timer),e._timer=setTimeout(()=>e.classList.remove("pl-toast--show"),2500)}var I="grid",z="",St=null,V=!1,x=new Set;function at(){let t=_();return $e(t)+`<div id="pl-music-results">${Ft(t)}</div>`}function qt(){let t=m("#pl-subtab-body");t&&(m("#pl-music-search")?nt():t.innerHTML=at())}function zt(t){z=t}function $e(t){let e=_t(),a=rt(t).length;return`
    <div class="pl-music-viewbar">
      <label class="pl-music-search-wrap">
        <span class="pl-music-search-icon" aria-hidden="true">\u2315</span>
        <input id="pl-music-search" class="pl-music-search" type="search"
          value="${r(e)}"
          placeholder="\u66F2\u540D / \u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u3067\u691C\u7D22"
          aria-label="\u6B4C\u307F\u305F\u30FB\u30AA\u30EA\u66F2\u3092\u691C\u7D22">
      </label>
      <span class="pl-music-count">${a}${a===t.length?"":` / ${t.length}`}\u4EF6</span>
      <div class="pl-music-views">
        <button class="pl-music-view-btn${I==="grid"?" active":""}" data-music-view="grid"     type="button">\u30B0\u30EA\u30C3\u30C9</button>
        <button class="pl-music-view-btn${I==="list"?" active":""}" data-music-view="list"     type="button">\u30EA\u30B9\u30C8</button>
        <button class="pl-music-view-btn${I==="category"?" active":""}" data-music-view="category" type="button">\u30AB\u30C6\u30B4\u30EA</button>
        <button class="pl-music-view-btn pl-music-select-toggle${V?" active":""}" data-music-select-toggle="1" type="button" ${a?"":"disabled"} title="\u8907\u6570\u9078\u629E\u3057\u3066\u307E\u3068\u3081\u3066\u8FFD\u52A0">\u2611 \u9078\u629E</button>
      </div>
    </div>
    ${V?we():""}`}function we(){let t=x.size;return`
    <div class="pl-music-selbar">
      <span class="pl-music-selcount" id="pl-music-selcount">${t}\u66F2\u3092\u9078\u629E\u4E2D</span>
      <div class="pl-music-selactions">
        <button class="pl-sel-btn" data-music-select-all="1" type="button">\u8868\u793A\u4E2D\u3092\u3059\u3079\u3066\u9078\u629E</button>
        <button class="pl-sel-btn" data-music-select-clear="1" type="button" ${t?"":"disabled"}>\u9078\u629E\u89E3\u9664</button>
        <button class="pl-sel-btn primary" data-music-select-add="1" type="button" ${t?"":"disabled"}>${g("plus")} ${t}\u66F2\u3092\u307E\u3068\u3081\u3066\u8FFD\u52A0</button>
        <button class="pl-sel-btn" data-music-select-toggle="1" type="button">\u5B8C\u4E86</button>
      </div>
    </div>`}function Ft(t){let e=rt(t);return bt()&&!t.length?'<div class="pl-empty-state"><p>\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026</p><p class="pl-empty-hint">\u691C\u7D22\u6B04\u306F\u3053\u306E\u307E\u307E\u5165\u529B\u3067\u304D\u307E\u3059</p></div>':t.length?e.length?I==="grid"?Yt(e):I==="list"?_e(e):I==="category"?xe(e):Yt(e):bt()?`<div class="pl-empty-state"><p>\u6700\u65B0\u30C7\u30FC\u30BF\u3092\u78BA\u8A8D\u4E2D\u2026</p><p class="pl-empty-hint">\u300C${r(_t())}\u300D\u306E\u5019\u88DC\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u3044\u307E\u3059</p></div>`:'<div class="pl-empty-state"><p>\u4E00\u81F4\u3059\u308B\u52D5\u753B\u304C\u3042\u308A\u307E\u305B\u3093</p><p class="pl-empty-hint">\u300C\u66F2\u540D / \u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u300D\u306E\u3088\u3046\u306B\u533A\u5207\u3063\u3066\u691C\u7D22\u3067\u304D\u307E\u3059</p></div>':'<div class="pl-empty-state"><p>\u52D5\u753B\u304C\u767B\u9332\u3055\u308C\u3066\u3044\u307E\u305B\u3093</p><p class="pl-empty-hint">\u7BA1\u7406\u753B\u9762\u304B\u3089\u767B\u9332\u3067\u304D\u307E\u3059</p></div>'}function _t(){let t=m("#pl-music-search");return t&&(z=t.value||""),z}function wt(){let t=m("#pl-subtab-body");t&&(t.innerHTML=at())}function Se(){let t=x.size,e=m("#pl-music-selcount");e&&(e.textContent=`${t}\u66F2\u3092\u9078\u629E\u4E2D`);let s=document.querySelector("[data-music-select-add]");s&&(s.disabled=!t,s.innerHTML=`${g("plus")} ${t}\u66F2\u3092\u307E\u3068\u3081\u3066\u8FFD\u52A0`);let a=document.querySelector("[data-music-select-clear]");a&&(a.disabled=!t)}function nt(){let t=_(),e=m(".pl-music-count");if(e){let a=rt(t).length;e.textContent=`${a}${a===t.length?"":` / ${t.length}`}\u4EF6`}document.querySelectorAll("[data-music-view]").forEach(a=>{a.classList.toggle("active",a.dataset.musicView===I)});let s=m("#pl-music-results");s&&(s.innerHTML=Ft(t))}function rt(t){let e=new Set(Tt(t,_t()));return t.map((s,a)=>({v:s,i:a})).filter(({v:s})=>e.has(s))}function st(t){return t.publishedAt?J(t.publishedAt):"\u516C\u958B\u65E5\u672A\u767B\u9332"}function Jt(t,e){let s=T(t.url),a=K(t.url),{label:n,cls:i}=Y(t),l=R("mv:"+t.id);if(V){let o=x.has(t.id);return`
    <div class="mv-card mv-card--select${o?" is-selected":""}">
      <button class="mv-card-thumb-btn" type="button" data-mv-select="${r(t.id)}" aria-pressed="${o}">
        ${s?`<img class="mv-card-thumb" src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="mv-card-thumb mv-card-thumb-placeholder"></div>'}
        <span class="mv-card-checkbox">${o?g("check"):""}</span>
        <span class="mv-type-badge ${i}">${n}</span>
      </button>
      <div class="mv-card-info">
        <span class="mv-card-title">${r(t.title||"\u2014")}</span>
        <span class="mv-card-sub">${r(st(t))}</span>
      </div>
    </div>`}return`
    <div class="mv-card">
      <a class="mv-card-thumb-btn" href="${r(t.url||"#")}" target="_blank" rel="noopener"
        data-mv-watch="${e}" aria-label="\u52D5\u753B\u30D3\u30E5\u30FC\u30EF\u30FC\u3067\u898B\u308B">
        ${s?`<img class="mv-card-thumb" src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="mv-card-thumb mv-card-thumb-placeholder"></div>'}
        <span class="mv-card-play-icon">${g("play")}</span>
        <span class="mv-type-badge ${i}">${n}</span>
      </a>
      <button class="pl-sg-add mv-add-btn mv-add-btn--overlay${l?" is-saved":""}" type="button"
        data-playlist-add-mv="${r(t.id)}"
        data-stream-title="${r(t.title||"")}"
        aria-label="${l?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"}"
        title="${l?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"}">${O}</button>
      <div class="mv-card-info">
        <span class="mv-card-title">${r(t.title||"\u2014")}</span>
        <span class="mv-card-sub">${r(st(t))}</span>
      </div>
    </div>`}function qe(t,e){let s=T(t.url),a=K(t.url),{label:n,cls:i}=Y(t),l=R("mv:"+t.id);if(V){let o=x.has(t.id);return`
    <div class="mv-list-row mv-list-row--select${o?" is-selected":""}" data-mv-select="${r(t.id)}" role="button" aria-pressed="${o}">
      <span class="mv-list-checkbox">${o?g("check"):""}</span>
      <span class="mv-list-thumb">
        ${s?`<img src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:""}
      </span>
      <div class="mv-list-info">
        <span class="mv-list-title">${r(t.title||"\u2014")}</span>
        <span class="mv-list-sub">${r(st(t))}</span>
      </div>
      <span class="mv-type-badge ${i}">${n}</span>
    </div>`}return`
    <div class="mv-list-row">
      <a class="mv-list-thumb" href="${r(t.url||"#")}" target="_blank" rel="noopener" aria-label="YouTube\u3067\u958B\u304F">
        ${s?`<img src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:""}
      </a>
      <div class="mv-list-info">
        <span class="mv-list-title">${r(t.title||"\u2014")}</span>
        <span class="mv-list-sub">${r(st(t))}</span>
      </div>
      <span class="mv-type-badge ${i}">${n}</span>
      <button class="mv-add-btn${l?" is-saved":""}" type="button"
        data-playlist-add-mv="${r(t.id)}"
        data-stream-title="${r(t.title||"")}"
        title="${l?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"}">${g("bookmark")}</button>
    </div>`}function Yt(t){return`<div class="mv-grid">${t.map(({v:e,i:s})=>Jt(e,s)).join("")}</div>`}function _e(t){return`<div class="mv-list">${t.map(({v:e,i:s})=>qe(e,s)).join("")}</div>`}function xe(t){return`
    <div class="mv-category">
      ${[{key:"original",label:"\u30AA\u30EA\u30B8\u30CA\u30EB\u66F2\uFF08\u500B\u4EBA\uFF09"},{key:"office",label:"Re:AcT \u30AA\u30EA\u66F2"},{key:"character",label:"\u30AD\u30E3\u30E9\u30BD\u30F3 / \u58F0\u512A\u30AA\u30EA\u66F2"},{key:"cover",label:"\u30AB\u30D0\u30FC\u66F2\uFF08\u6B4C\u307F\u305F\uFF09"}].map(({key:s,label:a})=>({label:a,items:t.filter(({v:n})=>n.type===s)})).filter(({items:s})=>s.length>0).map(({label:s,items:a})=>`
      <div class="mv-cat-section">
        <h3 class="mv-cat-heading">${s} <span class="mv-cat-count">${a.length}</span></h3>
        <div class="mv-grid">${a.map(({v:n,i})=>Jt(n,i)).join("")}</div>
      </div>`).join("")}
    </div>`}function Gt(t){let e=t.target.closest("[data-music-view]:not([data-music-select-toggle])");if(e){I=e.dataset.musicView,nt();return}if(t.target.closest("[data-music-select-toggle]")){V=!V,V||x.clear(),wt();return}let s=t.target.closest("[data-mv-select]");if(s){let i=s.dataset.mvSelect,l=!x.has(i);l?x.add(i):x.delete(i);let o=s.classList.contains("mv-list-row")?s:s.closest(".mv-card");o&&o.classList.toggle("is-selected",l);let d=o?.querySelector(".mv-card-checkbox, .mv-list-checkbox");d&&(d.innerHTML=l?g("check"):""),s.setAttribute("aria-pressed",String(l)),Se();return}if(t.target.closest("[data-music-select-all]")){rt(_()).forEach(({v:i})=>x.add(i.id)),wt();return}if(t.target.closest("[data-music-select-clear]")){x.clear(),wt();return}if(t.target.closest("[data-music-select-add]")){if(!x.size)return;let i=_().filter(l=>x.has(l.id)).map(l=>"mv:"+l.id);et(i);return}let a=t.target.closest("[data-playlist-add-mv]");if(a){let i=a.dataset.playlistAddMv,l=a.dataset.streamTitle||"";et("mv:"+i,l);return}let n=t.target.closest("[data-mv-watch]");if(n&&_().length){if(t.metaKey||t.ctrlKey||t.shiftKey||t.button===1)return;t.preventDefault();let i=_()[Number(n.dataset.mvWatch)];i?.url&&window.__openStreamViewer?.({url:i.url,title:i.title,isMv:!0});return}}function Qt(t){let e=t.target.closest("#pl-music-search");e&&(z=e.value||"",clearTimeout(St),St=setTimeout(nt,100))}function Ut(t){let e=t.target.closest("#pl-music-search");e&&(z=e.value||"",clearTimeout(St),nt())}function Wt(t){let e=JSON.stringify({n:t.name,s:t.streams});return btoa(String.fromCharCode(...new TextEncoder().encode(e))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Xt(t){let e=b();return e.length?`
    <div class="pl-my-actions">
      <span class="pl-my-count">${e.length}\u4EF6\u306E\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8</span>
      <button class="pl-new-btn" id="pl-new-btn" type="button">${g("plus")} \u65B0\u898F\u4F5C\u6210</button>
    </div>
    <div class="pl-grid">
      ${e.map(s=>Me(s,t)).join("")}
    </div>`:`
      <div class="pl-empty-state">
        <p>\u307E\u3060\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093</p>
        <p class="pl-empty-hint">\u30BF\u30A4\u30E0\u30E9\u30A4\u30F3\u306E\u914D\u4FE1\u67A0\u304B\u3089 <strong>\u681E\u30DC\u30BF\u30F3</strong> \u3092\u62BC\u3057\u3066\u8FFD\u52A0\u3067\u304D\u307E\u3059</p>
      </div>
      <div class="pl-my-actions">
        <button class="pl-new-btn" id="pl-new-btn" type="button">${g("plus")} \u65B0\u898F\u4F5C\u6210</button>
      </div>`}function Me(t,e){let s=t.streams.map(o=>{let d=o.startsWith("mv:"),$=d?N(o):null;return{skey:o,isMv:d,mv:$,stream:d?null:e.find(u=>L(u)===o)}}),a=s.find(({stream:o,mv:d})=>o?.url||d?.url)?.stream?.url||s.find(({mv:o})=>o?.url)?.mv?.url,n=a?`<img class="pl-card-cover" src="${r(T(a))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:"",i=s.map(({skey:o,isMv:d,mv:$,stream:u})=>{let p=r(t.id+"|:|"+o),f='<span class="pl-drag-handle" aria-hidden="true" title="\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u4E26\u3073\u66FF\u3048">\u283F</span>',c=`<button class="pl-rm-btn" data-pl-rm-stream="${p}" type="button" title="\u524A\u9664">${g("close")}</button>`;if(d){if(!$)return`
        <div class="pl-stream-row pl-stream-missing" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">${f}
          <div class="pl-stream-info"><span class="pl-stream-title">\uFF08\u52D5\u753B\u30C7\u30FC\u30BF\u306A\u3057\uFF09</span></div>
          <div class="pl-stream-actions">${c}</div>
        </div>`;let{label:v,sub:S}=Y($),k=$.type||"original",w=_().indexOf($);return`
        <div class="pl-stream-row" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">
          ${f}
          <div class="pl-stream-info">
            <span class="pl-stream-date"><span class="mv-badge-inline mv-type-${r(k)}">${v}</span></span>
            <span class="pl-stream-title">${r($.title||"\u2014")}</span>
            <span class="pl-stream-meta">${r(S)}</span>
          </div>
          <div class="pl-stream-actions">
            ${w>=0?`<button class="pl-play-stream-btn" data-play-music-pl="${w}" type="button" title="\u518D\u751F">${g("play")}</button>`:""}
            ${c}
          </div>
        </div>`}return u?`
      <div class="pl-stream-row" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">
        ${f}
        <div class="pl-stream-info">
          <span class="pl-stream-date">${G(u.date)}</span>
          <span class="pl-stream-title">${r(u.title||"\u914D\u4FE1")}</span>
          <span class="pl-stream-meta">\u7B2C${u.index}\u67A0 \xB7 ${u.songs?.length??0}\u66F2</span>
        </div>
        <div class="pl-stream-actions">
          ${u.url?`<button class="pl-play-stream-btn" data-pl-play-stream="${r(o)}"
                type="button" title="\u518D\u751F">${g("play")}</button>`:""}
          ${c}
        </div>
      </div>`:`
      <div class="pl-stream-row pl-stream-missing" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">${f}
        <div class="pl-stream-info"><span class="pl-stream-title">\uFF08\u914D\u4FE1\u30C7\u30FC\u30BF\u306A\u3057\uFF09</span></div>
        <div class="pl-stream-actions">${c}</div>
      </div>`}).join(""),l=te(t,e);return`
    <div class="pl-card">
      <div class="pl-card-head">
        ${n?`<div class="pl-card-cover-wrap">${n}</div>`:""}
        <div class="pl-card-head-info">
          <button class="pl-card-name" data-pl-rename="${r(t.id)}"
            type="button" title="\u30AF\u30EA\u30C3\u30AF\u3067\u540D\u524D\u5909\u66F4">${r(t.name)}</button>
          <span class="pl-card-count">${t.streams.length}\u4EF6</span>
        </div>
        <button class="pl-del-btn" data-pl-del="${r(t.id)}"
          type="button" title="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3092\u524A\u9664">\u{1F5D1}</button>
      </div>
      <div class="pl-stream-list">
        ${i||'<div class="pl-stream-empty">\u914D\u4FE1\u304C\u8FFD\u52A0\u3055\u308C\u3066\u3044\u307E\u305B\u3093</div>'}
      </div>
      ${l.length||t.streams.length?`
      <div class="pl-card-footer">
        ${l.length?`
        <button class="pl-yt-share-btn" data-pl-yt-share="${r(t.id)}"
          type="button" title="YouTube\u3067\u9023\u7D9A\u518D\u751F\uFF08\u4E00\u6642\u7684\u306A\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3068\u3057\u3066\u958B\u304D\u307E\u3059\uFF09">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>
          YouTube\u3067\u9023\u7D9A\u518D\u751F (${l.length}\u672C)
        </button>`:""}
        ${t.streams.length?`
        <button class="pl-yt-share-btn" data-pl-share="${r(t.id)}"
          type="button" title="\u3053\u306E\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306E\u5171\u6709\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC">${g("link")} \u30EA\u30F3\u30AF\u3092\u5171\u6709</button>`:""}
      </div>`:""}
    </div>`}function te(t,e){return(t.streams||[]).map(s=>{if(s.startsWith("mv:")){let n=N(s);return n?.url?ot(n.url):""}let a=e.find(n=>L(n)===s);return a?.url?ot(a.url):""}).filter(Boolean)}function ke(t){if(!t.length){alert("YouTube\u3067\u518D\u751F\u3067\u304D\u308B\u52D5\u753B\u304C\u3042\u308A\u307E\u305B\u3093");return}let e;if(t.length===1)e=`https://www.youtube.com/watch?v=${t[0]}`;else{let s=t.slice(0,50);t.length>50&&alert(`\u52D5\u753B\u304C${t.length}\u672C\u3042\u308A\u307E\u3059\u3002\u5148\u982D50\u672C\u3067\u9023\u7D9A\u518D\u751F\u3057\u307E\u3059\u3002`),e=`https://www.youtube.com/watch_videos?video_ids=${s.join(",")}`}window.open(e,"_blank","noopener noreferrer")}function Zt(t,e){let s=b().find(i=>i.id===t.dataset.plId);if(!s||!window.__playMyListInViewer)return!1;let a=[];for(let i of s.streams)if(i.startsWith("mv:")){let l=N(i);l?.url&&a.push({kind:"mv",key:i,video:l})}else{let l=e.find(o=>L(o)===i);l?.url&&a.push({kind:"stream",key:i,stream:l})}if(!a.length)return!1;let n=a.findIndex(i=>i.key===t.dataset.plSkey);return n<0&&(n=0),window.__playMyListInViewer({name:s.name||"\u30DE\u30A4\u30EA\u30B9\u30C8",items:a,idx:n}),!0}function ee(t,e,s){if(t.target.closest("#pl-new-btn")){Le(s);return}let a=t.target.closest("[data-pl-share]");if(a){let u=b().find(c=>c.id===a.dataset.plShare);if(!u)return;let p=`${location.origin}${location.pathname}?pl=${Wt(u)}`,f=c=>{a.innerHTML=c?`${g("check")} \u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F`:"\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093",setTimeout(()=>{a.innerHTML=`${g("link")} \u30EA\u30F3\u30AF\u3092\u5171\u6709`},1600)};navigator.clipboard?.writeText(p).then(()=>f(!0)).catch(()=>{try{let c=document.createElement("textarea");c.value=p,c.style.cssText="position:fixed;opacity:0;",document.body.appendChild(c),c.select();let v=document.execCommand("copy");c.remove(),f(v)}catch{f(!1)}});return}let n=t.target.closest("[data-pl-del]");if(n){let u=n.dataset.plDel,p=b().find(f=>f.id===u);p&&confirm(`\u300C${p.name}\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F`)&&(It(u),s());return}let i=t.target.closest("[data-pl-rm-stream]");if(i){let[u,p]=i.dataset.plRmStream.split("|:|");At(u,p),s();return}let l=t.target.closest("[data-pl-play-stream]");if(l){let u=l.closest(".pl-stream-row");if(u&&Zt(u,e))return;let p=l.dataset.plPlayStream,f=e.find(c=>L(c)===p);f?.url&&window.__openStreamViewer?.(f);return}let o=t.target.closest("[data-play-music-pl]");if(o){let u=o.closest(".pl-stream-row");if(u&&Zt(u,e))return;if(_().length){let p=Number(o.dataset.playMusicPl);import("./chunk-ZZUDGW56.js").then(f=>f.playMusicQueue(_(),p))}return}let d=t.target.closest("[data-pl-rename]");if(d){let u=d.dataset.plRename,p=b().find(c=>c.id===u);if(!p)return;let f=prompt("\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u540D",p.name)?.trim();if(f){let c=b(),v=c.find(S=>S.id===u);v&&(v.name=f,M(c),s())}return}let $=t.target.closest("[data-pl-yt-share]");if($){let u=$.dataset.plYtShare,p=b().find(f=>f.id===u);if(!p)return;ke(te(p,e));return}}function Le(t){let e=prompt("\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044")?.trim();e&&(D(e),t())}var A=class extends Error{};async function F(t,e){let s=await fetch(t,e);if(s.ok)return s;if(s.status>=400&&s.status<500){let a=await s.json().catch(()=>null);throw new A(a?.error||`HTTP ${s.status}`)}throw new Error(`${t} ${s.status}`)}var Te={singable:"\u6B4C\u3048\u308B",practicing:"\u7DF4\u7FD2\u4E2D"},y=null,lt=!1,q="";function xt(){return y?.length??""}function se(){let t=y||B();return`
    <section class="song-request-board" aria-label="\u5171\u6709\u697D\u66F2\u30EA\u30AF\u30A8\u30B9\u30C8">
      <div class="song-request-head">
        <div>
          <p class="song-request-kicker">\u307F\u3093\u306A\u306E\u30EA\u30AF\u30A8\u30B9\u30C8</p>
          <h3>\u6B4C\u3063\u3066\u307B\u3057\u3044\u66F2</h3>
        </div>
        <p class="song-request-copy">\u66F2\u540D\u3060\u3051\u3067\u3082\u8FFD\u52A0\u3067\u304D\u307E\u3059\u3002\u307B\u304B\u306E\u4EBA\u306E\u30EA\u30AF\u30A8\u30B9\u30C8\u306B\u306F\u300C\u81EA\u5206\u3082\u8074\u304D\u305F\u3044\u300D\u3067\u53C2\u52A0\u3067\u304D\u307E\u3059\u3002</p>
      </div>
      <form class="song-request-form" id="song-request-form">
        <label>
          <span>\u66F2\u540D</span>
          <input id="song-request-title" name="title" maxlength="120" required placeholder="\u4F8B\uFF1A\u6708\u5149">
        </label>
        <label>
          <span>\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8</span>
          <input id="song-request-artist" name="artist" maxlength="120" placeholder="\u4F8B\uFF1A\u30AD\u30BF\u30CB\u30BF\u30C4\u30E4 \xD7 \u306F\u308B\u307E\u304D\u3054\u306F\u3093">
        </label>
        <label>
          <span>\u30E1\u30E2</span>
          <textarea id="song-request-note" name="note" maxlength="240" rows="3" placeholder="\u304A\u3059\u3059\u3081\u7406\u7531\u30FB\u8074\u304D\u305F\u3044\u96F0\u56F2\u6C17\u306A\u3069"></textarea>
        </label>
        <label>
          <span>\u540D\u524D</span>
          <input id="song-request-name" name="requesterName" maxlength="40" placeholder="\u4EFB\u610F">
        </label>
        <button class="song-request-submit" type="button" data-song-request-submit>
          ${g("plus")} \u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u8FFD\u52A0
        </button>
      </form>
      ${ae()}
      <div class="song-request-list" id="song-request-list">
        ${ne(t)}
      </div>
    </section>`}function C(){let t=m("#song-request-form"),e=m("#song-request-list");!t||!e||(t.parentElement.querySelector(".song-request-status")?.remove(),e.insertAdjacentHTML("beforebegin",ae()),e.innerHTML=ne(y||B()))}function ae(){return q?`<p class="song-request-status is-error">${r(q)}</p>`:lt?'<p class="song-request-status">\u5171\u6709\u30EA\u30B9\u30C8\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u3044\u307E\u3059\u2026</p>':""}function ne(t){return t.length?t.map(e=>{let s=ut(e.id),a=Te[e.status],n=mt(e.id)||Pe(e.id);return`
      <article class="song-request-item">
        <div class="song-request-rank">
          <span>${Number(e.voteCount||0)}</span>
          <small>votes</small>
        </div>
        <div class="song-request-main">
          <h4>${r(e.title||"\u2014")}</h4>
          <p>${r(e.artist||"\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u672A\u6307\u5B9A")}</p>
          ${e.note?`<blockquote>${r(e.note)}</blockquote>`:""}
          <div class="song-request-meta">
            ${a?`<span class="song-request-badge">${a}</span>`:""}
            ${n?'<span class="song-request-badge">\u81EA\u5206\u306E\u6295\u7A3F</span>':""}
            <span>${r(e.requesterName||"\u533F\u540D")}</span>
            <span>${r(Re(e.createdAt))}</span>
          </div>
        </div>
        <button class="song-request-vote${s?" is-voted":""}" type="button"
          data-song-request-vote="${r(String(e.id))}" ${s?"disabled":""}>
          ${s?"\u53C2\u52A0\u6E08\u307F":"\u81EA\u5206\u3082\u8074\u304D\u305F\u3044"}
        </button>
        ${n&&Ce(e)?`<button class="song-request-cancel" type="button" data-song-request-cancel="${r(String(e.id))}">\u53D6\u308A\u6D88\u3059</button>`:""}
      </article>`}).join(""):`
      <div class="pl-empty-state song-request-empty">
        <p>\u307E\u3060\u5171\u6709\u30EA\u30AF\u30A8\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093</p>
        <p class="pl-empty-hint">\u6700\u521D\u306E1\u66F2\u3092\u8FFD\u52A0\u3057\u3066\u3001\u6B4C\u3063\u3066\u307B\u3057\u3044\u66F2\u30EA\u30B9\u30C8\u3092\u80B2\u3066\u3089\u308C\u307E\u3059</p>
      </div>`}function Ce(t){return Number(t.voteCount||0)<=1&&(t.status||"unregistered")==="unregistered"}function Pe(t){return E().some(e=>Number(e.id)===Number(t))}function Re(t){if(!t)return"";let e=new Date(t);return Number.isNaN(e.getTime())?String(t).slice(0,10):J(e)}async function re(){if(!lt){lt=!0,q="",C();try{let t=await Ve();y=t,j(t)}catch(t){t instanceof A?q=`\u5171\u6709\u30EA\u30B9\u30C8\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${t.message}`:(y=E(),q=y.length?"\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u306E\u4EEE\u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u8868\u793A\u3057\u3066\u3044\u307E\u3059":"\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u307E\u305B\u3093\u3002\u30C7\u30D7\u30ED\u30A4\u74B0\u5883\u307E\u305F\u306FD1\u8A2D\u5B9A\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044")}finally{lt=!1,C()}}}async function le(t){let e=t.target.closest("[data-song-request-submit]");if(e){await Ie(e);return}let s=t.target.closest("[data-song-request-vote]");if(s&&!s.disabled){await Ae(s);return}let a=t.target.closest("[data-song-request-cancel]");a&&await Ee(Number(a.dataset.songRequestCancel))}function ie(t){return t.sort((e,s)=>(s.voteCount||0)-(e.voteCount||0)||String(s.createdAt).localeCompare(String(e.createdAt)))}async function Ie(t){let e=m("#song-request-form"),s=m("#song-request-title")?.value?.trim()||"",a=m("#song-request-artist")?.value?.trim()||"",n=m("#song-request-note")?.value?.trim()||"",i=m("#song-request-name")?.value?.trim()||"";if(!s){q="\u66F2\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",C(),m("#song-request-title")?.focus();return}let l=t.innerHTML;t.disabled=!0,t.textContent="\u8FFD\u52A0\u4E2D\u2026";try{let{item:o,ownerKey:d}=await Be({title:s,artist:a,note:n,requesterName:i});Bt(o.id,d),y=ie([o,...y||B()]),j(y),q="",e?.reset()}catch(o){if(o instanceof A)q=`\u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u8FFD\u52A0\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${o.message}`;else{let d=Et({title:s,artist:a,note:n,requesterName:i});y=[d,...E().filter($=>$.id!==d.id)],q="\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u306E\u4EEE\u30EA\u30AF\u30A8\u30B9\u30C8\u3068\u3057\u3066\u4FDD\u5B58\u3057\u307E\u3057\u305F",e?.reset()}}finally{t.disabled=!1,t.innerHTML=l,C()}}async function Ae(t){let e=Number(t.dataset.songRequestVote);if(!(!e||ut(e))){t.disabled=!0,t.textContent="\u53CD\u6620\u4E2D\u2026";try{let s=await Ne(e);dt(e),y=ie((y||B()).map(a=>a.id===e?s:a)),j(y),q=""}catch(s){s instanceof A?q=`\u6295\u7968\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${s.message}`:(dt(e),y=(y||E()).map(a=>a.id===e?{...a,voteCount:Number(a.voteCount||0)+1}:a),U(y),q="\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u4E0A\u3067\u6295\u7968\u3092\u53CD\u6620\u3057\u307E\u3057\u305F")}finally{C()}}}async function Ee(t){let e=y||B(),s=e.find(n=>Number(n.id)===t);if(!s||!confirm(`\u300C${s.title}\u300D\u306E\u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u53D6\u308A\u6D88\u3057\u307E\u3059\u304B\uFF1F`))return;let a=mt(t);if(a){try{await F(`/api/song-requests/${t}/cancel`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ownerKey:a})})}catch(n){q=n instanceof A?`\u53D6\u308A\u6D88\u305B\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${n.message}`:"\u901A\u4FE1\u3067\u304D\u306A\u3044\u305F\u3081\u53D6\u308A\u6D88\u305B\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u6642\u9593\u3092\u304A\u3044\u3066\u8A66\u3057\u3066\u304F\u3060\u3055\u3044",C();return}Nt(t)}else U(E().filter(n=>Number(n.id)!==t));q="",y=e.filter(n=>Number(n.id)!==t),j(y),C()}async function Ve(){let e=await(await F("/api/song-requests?limit=80",{cache:"no-store"})).json();return Array.isArray(e?.items)?e.items:[]}async function Be(t){return(await F("/api/song-requests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)})).json()}async function Ne(t){return(await(await F(`/api/song-requests/${encodeURIComponent(t)}/vote`,{method:"POST"})).json()).item}function oe(t,e){ce=e,t.querySelectorAll(".pl-stream-list").forEach(s=>{s.addEventListener("pointerdown",Oe,{passive:!1})})}var H=null,ce=null;function Oe(t){if(H)return;let e=t.target.closest(".pl-drag-handle");if(!e)return;let s=e.closest(".pl-stream-row"),a=e.closest(".pl-stream-list");if(!s||!a)return;t.preventDefault();let n=Array.from(a.querySelectorAll(".pl-stream-row")),i=n.indexOf(s);if(i<0)return;let l=n.map(d=>{let $=d.getBoundingClientRect();return $.top+$.height/2}),o=s.getBoundingClientRect();H={list:a,row:s,rows:n,mids:l,startIdx:i,targetIdx:i,startY:t.clientY,rowH:o.height+(parseFloat(getComputedStyle(a).rowGap||getComputedStyle(a).gap)||0),plId:s.dataset.plId,moved:!1},s.classList.add("is-dragging"),a.classList.add("is-drag-active");try{s.setPointerCapture(t.pointerId)}catch{}s.addEventListener("pointermove",ue,{passive:!1}),s.addEventListener("pointerup",de),s.addEventListener("pointercancel",pe)}function ue(t){let e=H;if(!e)return;t.preventDefault();let s=t.clientY-e.startY;if(!e.moved&&Math.abs(s)<3)return;e.moved=!0,e.row.style.transform=`translateY(${s}px)`;let a=e.mids[e.startIdx]+s,n=0;for(let i=0;i<e.mids.length;i++)i!==e.startIdx&&a>e.mids[i]&&n++;n!==e.targetIdx&&(e.targetIdx=n,e.rows.forEach((i,l)=>{if(l===e.startIdx)return;let o=0;e.startIdx<n&&l>e.startIdx&&l<=n?o=-e.rowH:e.startIdx>n&&l>=n&&l<e.startIdx&&(o=e.rowH),i.style.transform=o?`translateY(${o}px)`:""}))}function de(){let t=H;if(!t)return;let{plId:e,startIdx:s,targetIdx:a,moved:n}=t;if(me(),!n||a===s)return;let i=b(),l=i.find(o=>o.id===e);if(l&&s<l.streams.length){let o=l.streams.slice(),[d]=o.splice(s,1);o.splice(a,0,d),l.streams=o,M(i)}ce?.()}function pe(){me()}function me(){let t=H;t&&(t.rows.forEach(e=>{e.style.transform=""}),t.row.classList.remove("is-dragging"),t.list.classList.remove("is-drag-active"),t.row.removeEventListener("pointermove",ue),t.row.removeEventListener("pointerup",de),t.row.removeEventListener("pointercancel",pe),H=null)}var h="all-streams",fe=new WeakSet;function it(){let t=m("#panel-playlists");if(!t)return;let e=Q.data?.streams||[];h==="requests"&&t.querySelector("#song-request-form")?(De(t),C()):He(t,e),h==="music"&&(gt(be),qt()),h==="my-playlists"&&gt(be),h==="requests"&&re(),je(t,e)}function be(){h==="music"&&qt(),h==="my-playlists"&&it()}function He(t,e){let s=document.activeElement?.id==="pl-music-search",a=null;if(s){try{a=document.activeElement.selectionStart}catch{}zt(document.activeElement.value||"")}if(t.innerHTML=`
    <div class="pl-wrap">
      <nav class="pl-subtabs" role="tablist" aria-label="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u30B5\u30D6\u30BF\u30D6">
        <button class="pl-subtab${h==="all-streams"?" active":""}"
          data-pl-subtab="all-streams"  role="tab"
          aria-selected="${h==="all-streams"}">\u6B4C\u67A0\u4E00\u89A7</button>
        <button class="pl-subtab${h==="music"?" active":""}"
          data-pl-subtab="music" role="tab"
          aria-selected="${h==="music"}">\u6B4C\u307F\u305F\u30FB\u30AA\u30EA\u66F2</button>
        <button class="pl-subtab${h==="my-playlists"?" active":""}"
          data-pl-subtab="my-playlists" role="tab"
          aria-selected="${h==="my-playlists"}">
          \u30DE\u30A4\u30EA\u30B9\u30C8
          <span class="pl-subtab-count">${b().length}</span>
        </button>
        <button class="pl-subtab${h==="requests"?" active":""}"
          data-pl-subtab="requests" role="tab"
          aria-selected="${h==="requests"}">
          \u30EA\u30AF\u30A8\u30B9\u30C8
          <span class="pl-subtab-count">${xt()}</span>
        </button>
      </nav>
      <div class="pl-subtab-body" id="pl-subtab-body">
        ${Ke(e)}
      </div>
    </div>
  `,s){let n=m("#pl-music-search");if(n&&(n.focus(),a!==null))try{n.setSelectionRange(a,a)}catch{}}h==="my-playlists"&&oe(t,it)}function Ke(t){switch(h){case"all-streams":return ht(t);case"music":return at();case"my-playlists":return Xt(t);default:return se()}}function De(t){let e=(s,a)=>{let n=t.querySelector(`[data-pl-subtab="${s}"] .pl-subtab-count`);n&&(n.textContent=a)};e("my-playlists",b().length),e("requests",xt())}function je(t,e){t.onclick=s=>{let a=s.target.closest("[data-pl-subtab]");if(a){h=a.dataset.plSubtab,h==="all-streams"&&Ht(),Ot(),it();return}switch(h){case"all-streams":Dt(s,e);break;case"music":Gt(s);break;case"my-playlists":ee(s,e,it);break;case"requests":le(s);break}},t.oninput=Qt,t.oncompositionend=Ut,t.onchange=s=>jt(s,e),fe.has(t)||(fe.add(t),t.addEventListener("error",s=>{let a=s.target;if(!a.classList.contains("pl-sg-thumb"))return;let n=a.dataset.fallback;n&&a.src!==n&&(a.src=n,delete a.dataset.fallback)},!0))}export{D as a,ct as b,R as c,et as d,it as e};
