import{a as xt,b as Mt,c as kt,e as Lt}from"./chunk-UJDQQELY.js";import{c as Q}from"./chunk-WQW562TU.js";import{L as U,N as T,O as ot,P,Q as K,a as v,b as f,e as r,h as G}from"./chunk-VJOM7GU2.js";var Tt="sh1an-playlists",Pt="sh1an-song-requests-cache-v1",Ct="sh1an-song-requests-local-v1";function g(){try{return JSON.parse(localStorage.getItem(Tt)||"[]")}catch{return[]}}function M(t){try{localStorage.setItem(Tt,JSON.stringify(t))}catch{}}function Y(t){let e=g(),s={id:String(Date.now()),name:t.trim(),createdAt:new Date().toISOString(),streams:[]};return e.unshift(s),M(e),s}function Rt(t){M(g().filter(e=>e.id!==t))}function ct(t,e){let s=g(),a=s.find(n=>n.id===t);return!a||a.streams.includes(e)?!1:(a.streams.push(e),M(s),!0)}function It(t,e){let s=g(),a=s.find(n=>n.id===t);a&&(a.streams=a.streams.filter(n=>n!==e),M(s))}function E(t){return g().some(e=>e.streams.includes(t))}function C(){try{let t=JSON.parse(localStorage.getItem(Pt)||"null");return Array.isArray(t?.items)?t.items:[]}catch{return[]}}function B(t){try{localStorage.setItem(Pt,JSON.stringify({items:t,cachedAt:Date.now()}))}catch{}}function V(){try{return JSON.parse(localStorage.getItem(Ct)||"[]")}catch{return[]}}function z(t){try{localStorage.setItem(Ct,JSON.stringify(t))}catch{}}function Et(t){let e={id:Date.now(),title:t.title,artist:t.artist||"",note:t.note||null,requesterName:t.requesterName||null,status:"unregistered",voteCount:1,createdAt:new Date().toISOString()},s=[e,...V()];return z(s),e}function At(t){return`sh1an-song-request-voted:${t}`}function ut(t){try{return localStorage.getItem(At(t))==="1"}catch{return!1}}function dt(t){try{localStorage.setItem(At(t),"1")}catch{}}var W=null,Z=!1,pt=!1;function _(){if(W===null){let t=xt();t.length&&(W=t)}return W||[]}function mt(){return Z}function ft(t){pt||(pt=!0,Z=!0,Mt().then(e=>{W=e,Z=!1,t()}))}function Vt(){Z||(pt=!1)}function H(t){if(!t?.startsWith("mv:"))return null;let e=t.slice(3);return _().find(s=>s.id===e)||null}function F(t){let e=kt(t);switch(t.type){case"cover":return{label:e,cls:"mv-badge-cover",sub:t.originalArtist||"\u30AB\u30D0\u30FC\u66F2"};case"office":return{label:e,cls:"mv-badge-office",sub:"Re:AcT"};case"character":return{label:e,cls:"mv-badge-character",sub:t.character||"\u30AD\u30E3\u30E9\u30BD\u30F3"};default:return{label:e,cls:"mv-badge-original",sub:"sh1an"}}}var j='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 4h12a1 1 0 0 1 1 1v15l-7-4-7 4V5a1 1 0 0 1 1-1z"/></svg>';var bt=24,X=1,gt="newest",be=[{key:"newest",label:"\u65B0\u3057\u3044\u9806"},{key:"oldest",label:"\u53E4\u3044\u9806"},{key:"most-songs",label:"\u66F2\u6570\u2193"},{key:"fewest-songs",label:"\u66F2\u6570\u2191"}];function ge(t,e){let s=t.slice();return e==="oldest"?s.reverse():e==="most-songs"?s.sort((a,n)=>(n.songs?.length??0)-(a.songs?.length??0)):e==="fewest-songs"?s.sort((a,n)=>(a.songs?.length??0)-(n.songs?.length??0)):s}function vt(t){if(!t.length)return`
      <div class="pl-empty-state">
        <p>\u914D\u4FE1\u30C7\u30FC\u30BF\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u3044\u307E\u3059\u2026</p>
        <p class="pl-empty-hint">\u5148\u306B\u30BF\u30A4\u30E0\u30E9\u30A4\u30F3\u30BF\u30D6\u3092\u958B\u304F\u3068\u3059\u3050\u306B\u8868\u793A\u3055\u308C\u307E\u3059</p>
      </div>`;let e=ge(t,gt),s=e.length,a=Math.max(1,Math.ceil(s/bt)),n=Math.min(Math.max(1,X),a),l=(n-1)*bt,o=e.slice(l,l+bt).map(u=>{let m=T(u),b=P(u.url),c=K(u.url),y=u.songs?.length??0;return`
      <button class="pl-sg-card" type="button" data-stream-play="${r(m)}"
        title="${r(u.title||"\u914D\u4FE1")}">
        <div class="pl-sg-thumb-wrap">
          ${b?`<img class="pl-sg-thumb" src="${r(b)}"
                data-fallback="${r(c)}"
                alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="pl-sg-thumb-placeholder"></div>'}
          <span class="pl-sg-song-badge">${y}<span class="pl-sg-badge-unit">\u66F2</span></span>
          <span class="pl-sg-add${E(m)?" is-saved":""}" role="button" tabindex="0"
            aria-label="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"
            data-playlist-add="${r(m)}" data-stream-title="${r(u.title||"\u914D\u4FE1")}"
            title="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0">${j}</span>
        </div>
        <div class="pl-sg-info">
          <span class="pl-sg-title">${r(u.title||"\u914D\u4FE1")}</span>
          <span class="pl-sg-date">${r(U(u.date)||"")}</span>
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
          ${be.map(u=>`<option value="${u.key}"${gt===u.key?" selected":""}>${u.label}</option>`).join("")}
        </select>
      </label>
    </div>`}<div class="pl-stream-grid" id="pl-stream-grid">${o}</div>${d}`}function Nt(){X=1}function Bt(t){let e=f("#pl-subtab-body");e&&(e.innerHTML=vt(t),e.scrollIntoView({behavior:"smooth",block:"start"}))}function Ht(t,e){let s=t.target.closest("[data-pl-page]");s&&!s.disabled&&(X=Number(s.dataset.plPage),Bt(e))}function jt(t,e){let s=t.target.closest("#pl-stream-sort");s&&(gt=s.value,X=1,Bt(e))}var tt=null;function ve(t){let e=Q.data?.streams||[];for(let s of t.streams||[])if(s.startsWith("mv:")){let a=H(s);if(a?.url)return a.url}else{let a=e.find(n=>T(n)===s);if(a?.url)return a.url}return""}function et(t,e,s={}){let a=Array.isArray(t)?t.filter(Boolean):[t].filter(Boolean);if(!a.length)return;let n=a.length>1,l=()=>{try{s.onChange?.(a.some(c=>E(c)))}catch{}},i=f("#pl-add-modal");i||(i=document.createElement("div"),i.id="pl-add-modal",i.setAttribute("role","dialog"),i.setAttribute("aria-modal","true"),document.body.appendChild(i));let o=c=>a.every(y=>(c.streams||[]).includes(y)),d=c=>{let y=o(c),S=ve(c),L=S?P(S):"";return`
      <button class="pl-modal-item${y?" is-saved":""}" data-pl-add="${r(c.id)}"
        type="button" role="checkbox" aria-checked="${y}">
        <span class="pl-modal-item-cover">
          ${L?`<img src="${r(L)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<span class="pl-modal-item-cover--empty">\u266A</span>'}
        </span>
        <span class="pl-modal-item-info">
          <span class="pl-modal-item-name">${r(c.name)}</span>
          <span class="pl-modal-item-count">${c.streams.length}\u66F2</span>
        </span>
        <span class="pl-modal-bookmark${y?" is-saved":""}" aria-hidden="true">${j}</span>
      </button>`},$=()=>{let c=g();return c.length?c.map(d).join(""):'<p class="pl-modal-empty">\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093<br><span style="font-size:11px">\u4E0B\u306E\u300C\u65B0\u3057\u3044\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3092\u4F5C\u6210\u300D\u304B\u3089\u8FFD\u52A0\u3067\u304D\u307E\u3059</span></p>'};document.removeEventListener("keydown",tt);let u=()=>{i.hidden=!0,document.removeEventListener("keydown",tt)},m=n?`${a.length}\u66F2\u3092\u307E\u3068\u3081\u3066\u4FDD\u5B58`:e||"\u914D\u4FE1";(()=>{i.innerHTML=`
      <div class="pl-modal-backdrop" id="pl-modal-backdrop"></div>
      <div class="pl-modal-box" role="dialog" aria-modal="true" aria-label="\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58">
        <div class="pl-modal-head">
          <span class="pl-modal-head-title">\u4FDD\u5B58\u5148</span>
          <button class="pl-modal-close" id="pl-modal-close" type="button" aria-label="\u9589\u3058\u308B">${v("close")}</button>
        </div>
        <div class="pl-modal-sub">${r(m)}</div>
        <div class="pl-modal-list" id="pl-modal-list">${$()}</div>
        <button class="pl-modal-new" id="pl-modal-new" type="button">
          <span class="pl-modal-new-icon">${v("plus")}</span> \u65B0\u3057\u3044\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3092\u4F5C\u6210
        </button>
      </div>`,i.hidden=!1,i.querySelector("#pl-modal-close").addEventListener("click",u),i.querySelector("#pl-modal-backdrop").addEventListener("click",u),i.querySelector("#pl-modal-new").addEventListener("click",()=>{let c=prompt("\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u540D")?.trim();if(!c)return;let y=Y(c);a.forEach(q=>ct(y.id,q)),yt(n?`\u300C${c}\u300D\u306B${a.length}\u66F2\u4FDD\u5B58\u3057\u307E\u3057\u305F`:`\u300C${c}\u300D\u306B\u4FDD\u5B58\u3057\u307E\u3057\u305F`);let S=i.querySelector("#pl-modal-list");S?.querySelector(".pl-modal-empty")&&(S.innerHTML=""),S&&S.insertAdjacentHTML("afterbegin",d(g().find(q=>q.id===y.id))),l()}),i.querySelector("#pl-modal-list").addEventListener("click",c=>{let y=c.target.closest("[data-pl-add]");if(!y)return;let S=y.dataset.plAdd,L=g(),q=L.find(I=>I.id===S);q&&(Array.isArray(q.streams)||(q.streams=[]),o(q)?(a.forEach(I=>{q.streams=q.streams.filter(fe=>fe!==I)}),M(L),yt(n?`${a.length}\u66F2\u3092\u524A\u9664\u3057\u307E\u3057\u305F`:"\u524A\u9664\u3057\u307E\u3057\u305F")):(a.forEach(I=>{q.streams.includes(I)||q.streams.push(I)}),M(L),yt(n?`\u300C${q.name}\u300D\u306B${a.length}\u66F2\u4FDD\u5B58\u3057\u307E\u3057\u305F`:`\u300C${q.name}\u300D\u306B\u4FDD\u5B58\u3057\u307E\u3057\u305F`)),y.outerHTML=d(g().find(I=>I.id===S)),l())})})(),tt=c=>{c.key==="Escape"&&u()},document.addEventListener("keydown",tt)}function yt(t){let e=f("#pl-toast");e||(e=document.createElement("div"),e.id="pl-toast",document.body.appendChild(e)),e.textContent=t,e.classList.add("pl-toast--show"),clearTimeout(e._timer),e._timer=setTimeout(()=>e.classList.remove("pl-toast--show"),2500)}var A="grid",J="",$t=null,N=!1,x=new Set;function at(){let t=_();return ye(t)+`<div id="pl-music-results">${Kt(t)}</div>`}function wt(){let t=f("#pl-subtab-body");t&&(f("#pl-music-search")?nt():t.innerHTML=at())}function Ot(t){J=t}function ye(t){let e=qt(),a=rt(t).length;return`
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
        <button class="pl-music-view-btn${A==="grid"?" active":""}" data-music-view="grid"     type="button">\u30B0\u30EA\u30C3\u30C9</button>
        <button class="pl-music-view-btn${A==="list"?" active":""}" data-music-view="list"     type="button">\u30EA\u30B9\u30C8</button>
        <button class="pl-music-view-btn${A==="category"?" active":""}" data-music-view="category" type="button">\u30AB\u30C6\u30B4\u30EA</button>
        <button class="pl-music-view-btn pl-music-select-toggle${N?" active":""}" data-music-select-toggle="1" type="button" ${a?"":"disabled"} title="\u8907\u6570\u9078\u629E\u3057\u3066\u307E\u3068\u3081\u3066\u8FFD\u52A0">\u2611 \u9078\u629E</button>
      </div>
    </div>
    ${N?he():""}`}function he(){let t=x.size;return`
    <div class="pl-music-selbar">
      <span class="pl-music-selcount" id="pl-music-selcount">${t}\u66F2\u3092\u9078\u629E\u4E2D</span>
      <div class="pl-music-selactions">
        <button class="pl-sel-btn" data-music-select-all="1" type="button">\u8868\u793A\u4E2D\u3092\u3059\u3079\u3066\u9078\u629E</button>
        <button class="pl-sel-btn" data-music-select-clear="1" type="button" ${t?"":"disabled"}>\u9078\u629E\u89E3\u9664</button>
        <button class="pl-sel-btn primary" data-music-select-add="1" type="button" ${t?"":"disabled"}>${v("plus")} ${t}\u66F2\u3092\u307E\u3068\u3081\u3066\u8FFD\u52A0</button>
        <button class="pl-sel-btn" data-music-select-toggle="1" type="button">\u5B8C\u4E86</button>
      </div>
    </div>`}function Kt(t){let e=rt(t);return mt()&&!t.length?'<div class="pl-empty-state"><p>\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026</p><p class="pl-empty-hint">\u691C\u7D22\u6B04\u306F\u3053\u306E\u307E\u307E\u5165\u529B\u3067\u304D\u307E\u3059</p></div>':t.length?e.length?A==="grid"?Dt(e):A==="list"?qe(e):A==="category"?Se(e):Dt(e):mt()?`<div class="pl-empty-state"><p>\u6700\u65B0\u30C7\u30FC\u30BF\u3092\u78BA\u8A8D\u4E2D\u2026</p><p class="pl-empty-hint">\u300C${r(qt())}\u300D\u306E\u5019\u88DC\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u3044\u307E\u3059</p></div>`:'<div class="pl-empty-state"><p>\u4E00\u81F4\u3059\u308B\u52D5\u753B\u304C\u3042\u308A\u307E\u305B\u3093</p><p class="pl-empty-hint">\u300C\u66F2\u540D / \u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u300D\u306E\u3088\u3046\u306B\u533A\u5207\u3063\u3066\u691C\u7D22\u3067\u304D\u307E\u3059</p></div>':'<div class="pl-empty-state"><p>\u52D5\u753B\u304C\u767B\u9332\u3055\u308C\u3066\u3044\u307E\u305B\u3093</p><p class="pl-empty-hint">\u7BA1\u7406\u753B\u9762\u304B\u3089\u767B\u9332\u3067\u304D\u307E\u3059</p></div>'}function qt(){let t=f("#pl-music-search");return t&&(J=t.value||""),J}function ht(){let t=f("#pl-subtab-body");t&&(t.innerHTML=at())}function $e(){let t=x.size,e=f("#pl-music-selcount");e&&(e.textContent=`${t}\u66F2\u3092\u9078\u629E\u4E2D`);let s=document.querySelector("[data-music-select-add]");s&&(s.disabled=!t,s.innerHTML=`${v("plus")} ${t}\u66F2\u3092\u307E\u3068\u3081\u3066\u8FFD\u52A0`);let a=document.querySelector("[data-music-select-clear]");a&&(a.disabled=!t)}function nt(){let t=_(),e=f(".pl-music-count");if(e){let a=rt(t).length;e.textContent=`${a}${a===t.length?"":` / ${t.length}`}\u4EF6`}document.querySelectorAll("[data-music-view]").forEach(a=>{a.classList.toggle("active",a.dataset.musicView===A)});let s=f("#pl-music-results");s&&(s.innerHTML=Kt(t))}function rt(t){let e=new Set(Lt(t,qt()));return t.map((s,a)=>({v:s,i:a})).filter(({v:s})=>e.has(s))}function st(t){return t.publishedAt?G(t.publishedAt):"\u516C\u958B\u65E5\u672A\u767B\u9332"}function Yt(t,e){let s=P(t.url),a=K(t.url),{label:n,cls:l}=F(t),i=E("mv:"+t.id);if(N){let o=x.has(t.id);return`
    <div class="mv-card mv-card--select${o?" is-selected":""}">
      <button class="mv-card-thumb-btn" type="button" data-mv-select="${r(t.id)}" aria-pressed="${o}">
        ${s?`<img class="mv-card-thumb" src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="mv-card-thumb mv-card-thumb-placeholder"></div>'}
        <span class="mv-card-checkbox">${o?v("check"):""}</span>
        <span class="mv-type-badge ${l}">${n}</span>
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
        <span class="mv-card-play-icon">${v("play")}</span>
        <span class="mv-type-badge ${l}">${n}</span>
      </a>
      <button class="pl-sg-add mv-add-btn mv-add-btn--overlay${i?" is-saved":""}" type="button"
        data-playlist-add-mv="${r(t.id)}"
        data-stream-title="${r(t.title||"")}"
        aria-label="${i?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"}"
        title="${i?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"}">${j}</button>
      <div class="mv-card-info">
        <span class="mv-card-title">${r(t.title||"\u2014")}</span>
        <span class="mv-card-sub">${r(st(t))}</span>
      </div>
    </div>`}function we(t,e){let s=P(t.url),a=K(t.url),{label:n,cls:l}=F(t),i=E("mv:"+t.id);if(N){let o=x.has(t.id);return`
    <div class="mv-list-row mv-list-row--select${o?" is-selected":""}" data-mv-select="${r(t.id)}" role="button" aria-pressed="${o}">
      <span class="mv-list-checkbox">${o?v("check"):""}</span>
      <span class="mv-list-thumb">
        ${s?`<img src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:""}
      </span>
      <div class="mv-list-info">
        <span class="mv-list-title">${r(t.title||"\u2014")}</span>
        <span class="mv-list-sub">${r(st(t))}</span>
      </div>
      <span class="mv-type-badge ${l}">${n}</span>
    </div>`}return`
    <div class="mv-list-row">
      <a class="mv-list-thumb" href="${r(t.url||"#")}" target="_blank" rel="noopener" aria-label="YouTube\u3067\u958B\u304F">
        ${s?`<img src="${r(s)}" data-fallback="${r(a)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:""}
      </a>
      <div class="mv-list-info">
        <span class="mv-list-title">${r(t.title||"\u2014")}</span>
        <span class="mv-list-sub">${r(st(t))}</span>
      </div>
      <span class="mv-type-badge ${l}">${n}</span>
      <button class="mv-add-btn${i?" is-saved":""}" type="button"
        data-playlist-add-mv="${r(t.id)}"
        data-stream-title="${r(t.title||"")}"
        title="${i?"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u4FDD\u5B58\u6E08\u307F":"\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306B\u8FFD\u52A0"}">${v("bookmark")}</button>
    </div>`}function Dt(t){return`<div class="mv-grid">${t.map(({v:e,i:s})=>Yt(e,s)).join("")}</div>`}function qe(t){return`<div class="mv-list">${t.map(({v:e,i:s})=>we(e,s)).join("")}</div>`}function Se(t){return`
    <div class="mv-category">
      ${[{key:"original",label:"\u30AA\u30EA\u30B8\u30CA\u30EB\u66F2\uFF08\u500B\u4EBA\uFF09"},{key:"office",label:"Re:AcT \u30AA\u30EA\u66F2"},{key:"character",label:"\u30AD\u30E3\u30E9\u30BD\u30F3 / \u58F0\u512A\u30AA\u30EA\u66F2"},{key:"cover",label:"\u30AB\u30D0\u30FC\u66F2\uFF08\u6B4C\u307F\u305F\uFF09"}].map(({key:s,label:a})=>({label:a,items:t.filter(({v:n})=>n.type===s)})).filter(({items:s})=>s.length>0).map(({label:s,items:a})=>`
      <div class="mv-cat-section">
        <h3 class="mv-cat-heading">${s} <span class="mv-cat-count">${a.length}</span></h3>
        <div class="mv-grid">${a.map(({v:n,i:l})=>Yt(n,l)).join("")}</div>
      </div>`).join("")}
    </div>`}function zt(t){let e=t.target.closest("[data-music-view]:not([data-music-select-toggle])");if(e){A=e.dataset.musicView,nt();return}if(t.target.closest("[data-music-select-toggle]")){N=!N,N||x.clear(),ht();return}let s=t.target.closest("[data-mv-select]");if(s){let l=s.dataset.mvSelect,i=!x.has(l);i?x.add(l):x.delete(l);let o=s.classList.contains("mv-list-row")?s:s.closest(".mv-card");o&&o.classList.toggle("is-selected",i);let d=o?.querySelector(".mv-card-checkbox, .mv-list-checkbox");d&&(d.innerHTML=i?v("check"):""),s.setAttribute("aria-pressed",String(i)),$e();return}if(t.target.closest("[data-music-select-all]")){rt(_()).forEach(({v:l})=>x.add(l.id)),ht();return}if(t.target.closest("[data-music-select-clear]")){x.clear(),ht();return}if(t.target.closest("[data-music-select-add]")){if(!x.size)return;let l=_().filter(i=>x.has(i.id)).map(i=>"mv:"+i.id);et(l);return}let a=t.target.closest("[data-playlist-add-mv]");if(a){let l=a.dataset.playlistAddMv,i=a.dataset.streamTitle||"";et("mv:"+l,i);return}let n=t.target.closest("[data-mv-watch]");if(n&&_().length){if(t.metaKey||t.ctrlKey||t.shiftKey||t.button===1)return;t.preventDefault();let l=_()[Number(n.dataset.mvWatch)];l?.url&&window.__openStreamViewer?.({url:l.url,title:l.title,isMv:!0});return}}function Ft(t){let e=t.target.closest("#pl-music-search");e&&(J=e.value||"",clearTimeout($t),$t=setTimeout(nt,100))}function Jt(t){let e=t.target.closest("#pl-music-search");e&&(J=e.value||"",clearTimeout($t),nt())}function Gt(t){let e=JSON.stringify({n:t.name,s:t.streams});return btoa(String.fromCharCode(...new TextEncoder().encode(e))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Qt(t){let e=g();return e.length?`
    <div class="pl-my-actions">
      <span class="pl-my-count">${e.length}\u4EF6\u306E\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8</span>
      <button class="pl-new-btn" id="pl-new-btn" type="button">${v("plus")} \u65B0\u898F\u4F5C\u6210</button>
    </div>
    <div class="pl-grid">
      ${e.map(s=>_e(s,t)).join("")}
    </div>`:`
      <div class="pl-empty-state">
        <p>\u307E\u3060\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093</p>
        <p class="pl-empty-hint">\u30BF\u30A4\u30E0\u30E9\u30A4\u30F3\u306E\u914D\u4FE1\u67A0\u304B\u3089 <strong>\u681E\u30DC\u30BF\u30F3</strong> \u3092\u62BC\u3057\u3066\u8FFD\u52A0\u3067\u304D\u307E\u3059</p>
      </div>
      <div class="pl-my-actions">
        <button class="pl-new-btn" id="pl-new-btn" type="button">${v("plus")} \u65B0\u898F\u4F5C\u6210</button>
      </div>`}function _e(t,e){let s=t.streams.map(o=>{let d=o.startsWith("mv:"),$=d?H(o):null;return{skey:o,isMv:d,mv:$,stream:d?null:e.find(u=>T(u)===o)}}),a=s.find(({stream:o,mv:d})=>o?.url||d?.url)?.stream?.url||s.find(({mv:o})=>o?.url)?.mv?.url,n=a?`<img class="pl-card-cover" src="${r(P(a))}" alt="" loading="lazy" referrerpolicy="no-referrer">`:"",l=s.map(({skey:o,isMv:d,mv:$,stream:u})=>{let m=r(t.id+"|:|"+o),b='<span class="pl-drag-handle" aria-hidden="true" title="\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u4E26\u3073\u66FF\u3048">\u283F</span>',c=`<button class="pl-rm-btn" data-pl-rm-stream="${m}" type="button" title="\u524A\u9664">${v("close")}</button>`;if(d){if(!$)return`
        <div class="pl-stream-row pl-stream-missing" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">${b}
          <div class="pl-stream-info"><span class="pl-stream-title">\uFF08\u52D5\u753B\u30C7\u30FC\u30BF\u306A\u3057\uFF09</span></div>
          <div class="pl-stream-actions">${c}</div>
        </div>`;let{label:y,sub:S}=F($),L=$.type||"original",q=_().indexOf($);return`
        <div class="pl-stream-row" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">
          ${b}
          <div class="pl-stream-info">
            <span class="pl-stream-date"><span class="mv-badge-inline mv-type-${r(L)}">${y}</span></span>
            <span class="pl-stream-title">${r($.title||"\u2014")}</span>
            <span class="pl-stream-meta">${r(S)}</span>
          </div>
          <div class="pl-stream-actions">
            ${q>=0?`<button class="pl-play-stream-btn" data-play-music-pl="${q}" type="button" title="\u518D\u751F">${v("play")}</button>`:""}
            ${c}
          </div>
        </div>`}return u?`
      <div class="pl-stream-row" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">
        ${b}
        <div class="pl-stream-info">
          <span class="pl-stream-date">${U(u.date)}</span>
          <span class="pl-stream-title">${r(u.title||"\u914D\u4FE1")}</span>
          <span class="pl-stream-meta">\u7B2C${u.index}\u67A0 \xB7 ${u.songs?.length??0}\u66F2</span>
        </div>
        <div class="pl-stream-actions">
          ${u.url?`<button class="pl-play-stream-btn" data-pl-play-stream="${r(o)}"
                type="button" title="\u518D\u751F">${v("play")}</button>`:""}
          ${c}
        </div>
      </div>`:`
      <div class="pl-stream-row pl-stream-missing" data-pl-skey="${r(o)}" data-pl-id="${r(t.id)}">${b}
        <div class="pl-stream-info"><span class="pl-stream-title">\uFF08\u914D\u4FE1\u30C7\u30FC\u30BF\u306A\u3057\uFF09</span></div>
        <div class="pl-stream-actions">${c}</div>
      </div>`}).join(""),i=Wt(t,e);return`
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
        ${l||'<div class="pl-stream-empty">\u914D\u4FE1\u304C\u8FFD\u52A0\u3055\u308C\u3066\u3044\u307E\u305B\u3093</div>'}
      </div>
      ${i.length||t.streams.length?`
      <div class="pl-card-footer">
        ${i.length?`
        <button class="pl-yt-share-btn" data-pl-yt-share="${r(t.id)}"
          type="button" title="YouTube\u3067\u9023\u7D9A\u518D\u751F\uFF08\u4E00\u6642\u7684\u306A\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u3068\u3057\u3066\u958B\u304D\u307E\u3059\uFF09">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>
          YouTube\u3067\u9023\u7D9A\u518D\u751F (${i.length}\u672C)
        </button>`:""}
        ${t.streams.length?`
        <button class="pl-yt-share-btn" data-pl-share="${r(t.id)}"
          type="button" title="\u3053\u306E\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u306E\u5171\u6709\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC">${v("link")} \u30EA\u30F3\u30AF\u3092\u5171\u6709</button>`:""}
      </div>`:""}
    </div>`}function Wt(t,e){return(t.streams||[]).map(s=>{if(s.startsWith("mv:")){let n=H(s);return n?.url?ot(n.url):""}let a=e.find(n=>T(n)===s);return a?.url?ot(a.url):""}).filter(Boolean)}function xe(t){if(!t.length){alert("YouTube\u3067\u518D\u751F\u3067\u304D\u308B\u52D5\u753B\u304C\u3042\u308A\u307E\u305B\u3093");return}let e;if(t.length===1)e=`https://www.youtube.com/watch?v=${t[0]}`;else{let s=t.slice(0,50);t.length>50&&alert(`\u52D5\u753B\u304C${t.length}\u672C\u3042\u308A\u307E\u3059\u3002\u5148\u982D50\u672C\u3067\u9023\u7D9A\u518D\u751F\u3057\u307E\u3059\u3002`),e=`https://www.youtube.com/watch_videos?video_ids=${s.join(",")}`}window.open(e,"_blank","noopener noreferrer")}function Ut(t,e){let s=g().find(l=>l.id===t.dataset.plId);if(!s||!window.__playMyListInViewer)return!1;let a=[];for(let l of s.streams)if(l.startsWith("mv:")){let i=H(l);i?.url&&a.push({kind:"mv",key:l,video:i})}else{let i=e.find(o=>T(o)===l);i?.url&&a.push({kind:"stream",key:l,stream:i})}if(!a.length)return!1;let n=a.findIndex(l=>l.key===t.dataset.plSkey);return n<0&&(n=0),window.__playMyListInViewer({name:s.name||"\u30DE\u30A4\u30EA\u30B9\u30C8",items:a,idx:n}),!0}function Zt(t,e,s){if(t.target.closest("#pl-new-btn")){Me(s);return}let a=t.target.closest("[data-pl-share]");if(a){let u=g().find(c=>c.id===a.dataset.plShare);if(!u)return;let m=`${location.origin}${location.pathname}?pl=${Gt(u)}`,b=c=>{a.innerHTML=c?`${v("check")} \u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F`:"\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093",setTimeout(()=>{a.innerHTML=`${v("link")} \u30EA\u30F3\u30AF\u3092\u5171\u6709`},1600)};navigator.clipboard?.writeText(m).then(()=>b(!0)).catch(()=>{try{let c=document.createElement("textarea");c.value=m,c.style.cssText="position:fixed;opacity:0;",document.body.appendChild(c),c.select();let y=document.execCommand("copy");c.remove(),b(y)}catch{b(!1)}});return}let n=t.target.closest("[data-pl-del]");if(n){let u=n.dataset.plDel,m=g().find(b=>b.id===u);m&&confirm(`\u300C${m.name}\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F`)&&(Rt(u),s());return}let l=t.target.closest("[data-pl-rm-stream]");if(l){let[u,m]=l.dataset.plRmStream.split("|:|");It(u,m),s();return}let i=t.target.closest("[data-pl-play-stream]");if(i){let u=i.closest(".pl-stream-row");if(u&&Ut(u,e))return;let m=i.dataset.plPlayStream,b=e.find(c=>T(c)===m);b?.url&&window.__openStreamViewer?.(b);return}let o=t.target.closest("[data-play-music-pl]");if(o){let u=o.closest(".pl-stream-row");if(u&&Ut(u,e))return;if(_().length){let m=Number(o.dataset.playMusicPl);import("./chunk-ZZUDGW56.js").then(b=>b.playMusicQueue(_(),m))}return}let d=t.target.closest("[data-pl-rename]");if(d){let u=d.dataset.plRename,m=g().find(c=>c.id===u);if(!m)return;let b=prompt("\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u540D",m.name)?.trim();if(b){let c=g(),y=c.find(S=>S.id===u);y&&(y.name=b,M(c),s())}return}let $=t.target.closest("[data-pl-yt-share]");if($){let u=$.dataset.plYtShare,m=g().find(b=>b.id===u);if(!m)return;xe(Wt(m,e));return}}function Me(t){let e=prompt("\u30D7\u30EC\u30A4\u30EA\u30B9\u30C8\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044")?.trim();e&&(Y(e),t())}var R=class extends Error{};async function D(t,e){let s=await fetch(t,e);if(s.ok)return s;if(s.status>=400&&s.status<500){let a=await s.json().catch(()=>null);throw new R(a?.error||`HTTP ${s.status}`)}throw new Error(`${t} ${s.status}`)}var p=null,lt=!1,w="";function _t(){return p?.length??""}function Xt(){let t=p||C();return`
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
          ${v("plus")} \u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u8FFD\u52A0
        </button>
      </form>
      ${te()}
      <div class="song-request-list" id="song-request-list">
        ${ee(t)}
      </div>
    </section>`}function k(){let t=f("#song-request-form"),e=f("#song-request-list");!t||!e||(t.parentElement.querySelector(".song-request-status")?.remove(),e.insertAdjacentHTML("beforebegin",te()),e.innerHTML=ee(p||C()))}function te(){return w?`<p class="song-request-status is-error">${r(w)}</p>`:lt?'<p class="song-request-status">\u5171\u6709\u30EA\u30B9\u30C8\u3092\u8AAD\u307F\u8FBC\u3093\u3067\u3044\u307E\u3059\u2026</p>':""}function ee(t){return t.length?t.map(e=>{let s=ut(e.id),a=e.status||"unregistered";return`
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
            <span>${r(e.requesterName||"\u533F\u540D")}</span>
            <span>${r(ke(e.createdAt))}</span>
          </div>
        </div>
        <button class="song-request-vote${s?" is-voted":""}" type="button"
          data-song-request-vote="${r(String(e.id))}" ${s?"disabled":""}>
          ${s?"\u53C2\u52A0\u6E08\u307F":"\u81EA\u5206\u3082\u8074\u304D\u305F\u3044"}
        </button>
        <div class="song-request-tools">
          <div class="song-request-status-tabs" aria-label="\u6B4C\u5531\u30B9\u30C6\u30FC\u30BF\u30B9">
            ${St(e.id,a,"singable","\u6B4C\u3048\u308B")}
            ${St(e.id,a,"practicing","\u7DF4\u7FD2\u4E2D")}
            ${St(e.id,a,"unregistered","\u672A\u767B\u9332")}
          </div>
          <button class="song-request-mini" type="button" data-song-request-edit="${r(String(e.id))}">\u7DE8\u96C6</button>
          <button class="song-request-mini danger" type="button" data-song-request-delete="${r(String(e.id))}">\u524A\u9664</button>
        </div>
      </article>`}).join(""):`
      <div class="pl-empty-state song-request-empty">
        <p>\u307E\u3060\u5171\u6709\u30EA\u30AF\u30A8\u30B9\u30C8\u304C\u3042\u308A\u307E\u305B\u3093</p>
        <p class="pl-empty-hint">\u6700\u521D\u306E1\u66F2\u3092\u8FFD\u52A0\u3057\u3066\u3001\u6B4C\u3063\u3066\u307B\u3057\u3044\u66F2\u30EA\u30B9\u30C8\u3092\u80B2\u3066\u3089\u308C\u307E\u3059</p>
      </div>`}function St(t,e,s,a){return`<button class="song-request-status-btn${e===s?" active":""}" type="button"
    data-song-request-status="${r(String(t))}" data-status="${s}">${a}</button>`}function ke(t){if(!t)return"";let e=new Date(t);return Number.isNaN(e.getTime())?String(t).slice(0,10):G(e)}async function se(){if(!lt){lt=!0,w="",k();try{let t=await Re();p=t,B(t)}catch(t){t instanceof R?w=`\u5171\u6709\u30EA\u30B9\u30C8\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${t.message}`:(p=V(),w=p.length?"\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u306E\u4EEE\u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u8868\u793A\u3057\u3066\u3044\u307E\u3059":"\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u307E\u305B\u3093\u3002\u30C7\u30D7\u30ED\u30A4\u74B0\u5883\u307E\u305F\u306FD1\u8A2D\u5B9A\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044")}finally{lt=!1,k()}}}async function ae(t){let e=t.target.closest("[data-song-request-submit]");if(e){await Le(e);return}let s=t.target.closest("[data-song-request-vote]");if(s&&!s.disabled){await Te(s);return}let a=t.target.closest("[data-song-request-status]");if(a){await re(a.dataset.songRequestStatus,{status:a.dataset.status});return}let n=t.target.closest("[data-song-request-edit]");if(n){await Pe(Number(n.dataset.songRequestEdit));return}let l=t.target.closest("[data-song-request-delete]");l&&await Ce(Number(l.dataset.songRequestDelete))}function ne(t){return t.sort((e,s)=>(s.voteCount||0)-(e.voteCount||0)||String(s.createdAt).localeCompare(String(e.createdAt)))}async function Le(t){let e=f("#song-request-form"),s=f("#song-request-title")?.value?.trim()||"",a=f("#song-request-artist")?.value?.trim()||"",n=f("#song-request-note")?.value?.trim()||"",l=f("#song-request-name")?.value?.trim()||"";if(!s){w="\u66F2\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044",k(),f("#song-request-title")?.focus();return}let i=t.innerHTML;t.disabled=!0,t.textContent="\u8FFD\u52A0\u4E2D\u2026";try{let o=await Ie({title:s,artist:a,note:n,requesterName:l});p=ne([o,...p||C()]),B(p),w="",e?.reset()}catch(o){if(o instanceof R)w=`\u30EA\u30AF\u30A8\u30B9\u30C8\u3092\u8FFD\u52A0\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${o.message}`;else{let d=Et({title:s,artist:a,note:n,requesterName:l});p=[d,...V().filter($=>$.id!==d.id)],w="\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u306E\u4EEE\u30EA\u30AF\u30A8\u30B9\u30C8\u3068\u3057\u3066\u4FDD\u5B58\u3057\u307E\u3057\u305F",e?.reset()}}finally{t.disabled=!1,t.innerHTML=i,k()}}async function Te(t){let e=Number(t.dataset.songRequestVote);if(!(!e||ut(e))){t.disabled=!0,t.textContent="\u53CD\u6620\u4E2D\u2026";try{let s=await Ee(e);dt(e),p=ne((p||C()).map(a=>a.id===e?s:a)),B(p),w=""}catch(s){s instanceof R?w=`\u6295\u7968\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${s.message}`:(dt(e),p=(p||V()).map(a=>a.id===e?{...a,voteCount:Number(a.voteCount||0)+1}:a),z(p),w="\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u4E0A\u3067\u6295\u7968\u3092\u53CD\u6620\u3057\u307E\u3057\u305F")}finally{k()}}}async function Pe(t){let e=(p||C()).find(n=>Number(n.id)===Number(t));if(!e)return;let s=prompt("\u30EA\u30AF\u30A8\u30B9\u30C8\u66F2",e.title||"");if(s===null)return;let a=prompt("\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u540D",e.artist||"");a!==null&&await re(t,{title:s,artist:a})}async function Ce(t){let e=(p||C()).find(s=>Number(s.id)===Number(t));if(!(!e||!confirm(`\u300C${e.title}\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F`))){try{await D(`/api/song-requests/${encodeURIComponent(t)}`,{method:"DELETE"}),w=""}catch(s){if(s instanceof R){w=`\u524A\u9664\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${s.message}`,k();return}z(V().filter(a=>Number(a.id)!==Number(t))),w="\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u4E0A\u3067\u524A\u9664\u3057\u307E\u3057\u305F"}p=(p||C()).filter(s=>Number(s.id)!==Number(t)),B(p),k()}}async function re(t,e){try{let a=await(await D(`/api/song-requests/${encodeURIComponent(t)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)})).json();p=(p||C()).map(n=>Number(n.id)===Number(t)?a.item:n),B(p),w=""}catch(s){s instanceof R?w=`\u5909\u66F4\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A${s.message}`:(p=(p||V()).map(a=>Number(a.id)===Number(t)?{...a,...e}:a),z(p),w="\u5171\u6709API\u306B\u63A5\u7D9A\u3067\u304D\u306A\u3044\u305F\u3081\u3001\u3053\u306E\u7AEF\u672B\u4E0A\u3067\u5909\u66F4\u3057\u307E\u3057\u305F")}k()}async function Re(){let e=await(await D("/api/song-requests?limit=80",{cache:"no-store"})).json();return Array.isArray(e?.items)?e.items:[]}async function Ie(t){return(await(await D("/api/song-requests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t)})).json()).item}async function Ee(t){return(await(await D(`/api/song-requests/${encodeURIComponent(t)}/vote`,{method:"POST"})).json()).item}function le(t,e){ie=e,t.querySelectorAll(".pl-stream-list").forEach(s=>{s.addEventListener("pointerdown",Ae,{passive:!1})})}var O=null,ie=null;function Ae(t){if(O)return;let e=t.target.closest(".pl-drag-handle");if(!e)return;let s=e.closest(".pl-stream-row"),a=e.closest(".pl-stream-list");if(!s||!a)return;t.preventDefault();let n=Array.from(a.querySelectorAll(".pl-stream-row")),l=n.indexOf(s);if(l<0)return;let i=n.map(d=>{let $=d.getBoundingClientRect();return $.top+$.height/2}),o=s.getBoundingClientRect();O={list:a,row:s,rows:n,mids:i,startIdx:l,targetIdx:l,startY:t.clientY,rowH:o.height+(parseFloat(getComputedStyle(a).rowGap||getComputedStyle(a).gap)||0),plId:s.dataset.plId,moved:!1},s.classList.add("is-dragging"),a.classList.add("is-drag-active");try{s.setPointerCapture(t.pointerId)}catch{}s.addEventListener("pointermove",oe,{passive:!1}),s.addEventListener("pointerup",ce),s.addEventListener("pointercancel",ue)}function oe(t){let e=O;if(!e)return;t.preventDefault();let s=t.clientY-e.startY;if(!e.moved&&Math.abs(s)<3)return;e.moved=!0,e.row.style.transform=`translateY(${s}px)`;let a=e.mids[e.startIdx]+s,n=0;for(let l=0;l<e.mids.length;l++)l!==e.startIdx&&a>e.mids[l]&&n++;n!==e.targetIdx&&(e.targetIdx=n,e.rows.forEach((l,i)=>{if(i===e.startIdx)return;let o=0;e.startIdx<n&&i>e.startIdx&&i<=n?o=-e.rowH:e.startIdx>n&&i>=n&&i<e.startIdx&&(o=e.rowH),l.style.transform=o?`translateY(${o}px)`:""}))}function ce(){let t=O;if(!t)return;let{plId:e,startIdx:s,targetIdx:a,moved:n}=t;if(de(),!n||a===s)return;let l=g(),i=l.find(o=>o.id===e);if(i&&s<i.streams.length){let o=i.streams.slice(),[d]=o.splice(s,1);o.splice(a,0,d),i.streams=o,M(l)}ie?.()}function ue(){de()}function de(){let t=O;t&&(t.rows.forEach(e=>{e.style.transform=""}),t.row.classList.remove("is-dragging"),t.list.classList.remove("is-drag-active"),t.row.removeEventListener("pointermove",oe),t.row.removeEventListener("pointerup",ce),t.row.removeEventListener("pointercancel",ue),O=null)}var h="all-streams",pe=new WeakSet;function it(){let t=f("#panel-playlists");if(!t)return;let e=Q.data?.streams||[];h==="requests"&&t.querySelector("#song-request-form")?(Be(t),k()):Ve(t,e),h==="music"&&(ft(me),wt()),h==="my-playlists"&&ft(me),h==="requests"&&se(),He(t,e)}function me(){h==="music"&&wt(),h==="my-playlists"&&it()}function Ve(t,e){let s=document.activeElement?.id==="pl-music-search",a=null;if(s){try{a=document.activeElement.selectionStart}catch{}Ot(document.activeElement.value||"")}if(t.innerHTML=`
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
          <span class="pl-subtab-count">${g().length}</span>
        </button>
        <button class="pl-subtab${h==="requests"?" active":""}"
          data-pl-subtab="requests" role="tab"
          aria-selected="${h==="requests"}">
          \u30EA\u30AF\u30A8\u30B9\u30C8
          <span class="pl-subtab-count">${_t()}</span>
        </button>
      </nav>
      <div class="pl-subtab-body" id="pl-subtab-body">
        ${Ne(e)}
      </div>
    </div>
  `,s){let n=f("#pl-music-search");if(n&&(n.focus(),a!==null))try{n.setSelectionRange(a,a)}catch{}}h==="my-playlists"&&le(t,it)}function Ne(t){switch(h){case"all-streams":return vt(t);case"music":return at();case"my-playlists":return Qt(t);default:return Xt()}}function Be(t){let e=(s,a)=>{let n=t.querySelector(`[data-pl-subtab="${s}"] .pl-subtab-count`);n&&(n.textContent=a)};e("my-playlists",g().length),e("requests",_t())}function He(t,e){t.onclick=s=>{let a=s.target.closest("[data-pl-subtab]");if(a){h=a.dataset.plSubtab,h==="all-streams"&&Nt(),Vt(),it();return}switch(h){case"all-streams":Ht(s,e);break;case"music":zt(s);break;case"my-playlists":Zt(s,e,it);break;case"requests":ae(s);break}},t.oninput=Ft,t.oncompositionend=Jt,t.onchange=s=>jt(s,e),pe.has(t)||(pe.add(t),t.addEventListener("error",s=>{let a=s.target;if(!a.classList.contains("pl-sg-thumb"))return;let n=a.dataset.fallback;n&&a.src!==n&&(a.src=n,delete a.dataset.fallback)},!0))}export{Y as a,ct as b,E as c,et as d,it as e};
