import{a as lt,e as dt,f as N,g as ct,h as ut,j as gt}from"./chunk-5G7IAG2L.js";import{b as E,c as s,d as rt,e as A}from"./chunk-WQW562TU.js";import{B as nt,C as it,D as x,E as P,J as at,L as C,R as ot,U as j,a as v,b as d,e as r,i as et,m as M,n as H,o as I,z as F}from"./chunk-VJOM7GU2.js";function pt(t,e){let n=t.lastSung?`<span class="last-date">${C(t.lastSung)}</span><span class="badge ${et(t.daysSinceLast)}">${t.daysSinceLast}\u65E5\u524D</span><span class="song-count-inline">${t.count}\u56DE</span>`:`<span class="last-date">\u5C65\u6B74\u672A\u78BA\u8A8D</span><span class="badge never">\u8981\u78BA\u8A8D</span><span class="song-count-inline">${t.count}\u56DE</span>`,i=j(t.title,e),l=j(t.artist,e),g=nt(t,s.songsQuery),u=A(t.key),a=`
    <span class="genre-badge">${r(x(t))}</span>
    ${kt(t)}
    ${g.map(o=>`<span class="match-badge">${r(o)}\u4E00\u81F4</span>`).join("")}
  `;return`
    <div class="song-row" data-songkey="${r(t.key)}" data-songtitle="${r(t.title)}" data-songartist="${r(t.artist)}" title="\u30AF\u30EA\u30C3\u30AF\u3067\u66F2\u8A73\u7D30\u3092\u8868\u793A">
      <div class="info song-details-cell">
        <div class="title song-title-line"><span class="song-title-text">${i}</span><button class="fav-btn ${u?"is-active":""}" type="button" data-fav-toggle="${r(t.key)}" aria-label="\u304A\u6C17\u306B\u5165\u308A" aria-pressed="${u?"true":"false"}" title="\u304A\u6C17\u306B\u5165\u308A">${v("heart")}</button></div>
      </div>
      <div class="song-artist-cell">
        <button class="artist artist-search-btn" type="button" data-artist-search="${r(t.artist)}">${l}</button>
      </div>
      <div class="song-history-cell">${n}</div>
      <div class="song-tags-cell">${a}</div>
      ${Tt(t)}
    </div>
  `}function kt(t){return[...(t.seasonTags||[]).map(n=>({tag:n,type:"season"})),...(t.moodTags||[]).map(n=>({tag:n,type:"mood"})),...s.singerMode?(t.singerTags||[]).map(n=>({tag:n,type:"tag"})):[]].slice(0,s.songsView==="compact"?2:5).map(({tag:n,type:i})=>`
    <button class="tag-badge tag-click" type="button" data-tag-type="${i}" data-tag-search="${r(n)}">${r(n)}</button>
  `).join("")}function Tt(t){return s.singerMode?`<div class="song-key-line song-key-actions">${`<button class="setlist-add-btn" type="button" data-setlist-action="add" data-songkey="${r(t.key)}">${v("plus")} \u30BB\u30C8\u30EA</button>`}</div>`:""}function O(t){let e=d("#todays-song-box");if(!e)return;if(!t.length){e.hidden=!1,e.innerHTML='<div class="empty-state">\u6761\u4EF6\u306B\u5408\u3046\u66F2\u304C\u3042\u308A\u307E\u305B\u3093</div>';return}let n=t[Math.floor(Math.random()*t.length)];e.hidden=!1,e.innerHTML=Mt(n)}function Mt(t){let e=t.lastSung?`${C(t.lastSung)} \xB7 ${t.daysSinceLast}\u65E5\u524D`:"\u5C65\u6B74\u672A\u78BA\u8A8D",n=s.singerMode?`<button class="btn primary" type="button" data-setlist-action="todays-song-add" data-songkey="${r(t.key)}">${v("plus")} \u30BB\u30C8\u30EA\u306B\u8FFD\u52A0</button>`:"";return`
    <div class="todays-song-card">
      <div class="todays-song-header">
        <span class="todays-song-label">${v("dice")} \u4ECA\u65E5\u306E\u4E00\u66F2</span>
        <button class="todays-song-dismiss" type="button" data-todays-song-dismiss aria-label="\u9589\u3058\u308B">\xD7</button>
      </div>
      <div class="todays-song-info">
        <div class="todays-song-title">${r(t.title)}</div>
        <div class="todays-song-artist">${r(t.artist)}</div>
        <div class="todays-song-meta">
          <span class="todays-song-count">${t.count}\u56DE</span>
          <span class="todays-song-last">${e}</span>
        </div>
      </div>
      <div class="todays-song-actions">
        ${n}
        <button class="btn ghost" type="button" data-todays-song-reroll>\u5225\u306E\u3082\u3046\u4E00\u56DE</button>
      </div>
    </div>
  `}function mt(){let t=d("#recommend-box"),e=F(I(H(M(s.data.songs,"all",x),s.songsFilter),{singerMode:s.singerMode,preset:s.singerPreset,keyPublished:s.data?.stats?.keyPublished}).filter(l=>l.lastSung),"oldest",!1);if(!e.length){t.hidden=!1,t.innerHTML='<div class="empty-state">\u6761\u4EF6\u306B\u5408\u3046\u304A\u3059\u3059\u3081\u5019\u88DC\u304C\u3042\u308A\u307E\u305B\u3093</div>';return}let n=e.slice(0,Math.min(80,e.length)),i=n[Math.floor(Math.random()*n.length)];t.hidden=!1,t.innerHTML=`
    <div class="recommend-card" data-songkey="${r(i.key)}" data-songtitle="${r(i.title)}" data-songartist="${r(i.artist)}">
      <div>
        <div class="recommend-label">\u4ECA\u65E5\u306E\u5019\u88DC</div>
        <strong>${r(i.title)}</strong>
        <span>/ ${r(i.artist)}</span>
      </div>
      <div class="recommend-meta">
        <span>${i.count}\u56DE</span>
        <span>${i.daysSinceLast??"\u2014"}\u65E5\u524D</span>
      </div>
      <button class="recommend-dismiss" type="button" data-recommend-dismiss aria-label="\u304A\u3059\u3059\u3081\u9078\u66F2\u3092\u9589\u3058\u308B">\xD7</button>
    </div>
  `}var D=null;function ft(t){D&&(D(),D=null);let e=document.querySelector(".setlist-items");if(!e)return;let n=null,i=()=>{n&&(n.rows.forEach(a=>{a.style.transform=""}),n.row.classList.remove("is-dragging"),e.classList.remove("is-drag-active"),n.row.removeEventListener("pointermove",l),n.row.removeEventListener("pointerup",g),n.row.removeEventListener("pointercancel",u),n=null)};function l(a){if(!n)return;a.preventDefault();let o=a.clientY-n.startY;if(!n.moved&&Math.abs(o)<3)return;n.moved=!0,n.row.style.transform=`translateY(${o}px)`;let f=n.mids[n.startIdx]+o,c=0;for(let h=0;h<n.mids.length;h++)h!==n.startIdx&&f>n.mids[h]&&c++;c!==n.targetIdx&&(n.targetIdx=c,n.rows.forEach((h,p)=>{if(p===n.startIdx)return;let b=0;n.startIdx<c&&p>n.startIdx&&p<=c?b=-n.rowH:n.startIdx>c&&p>=c&&p<n.startIdx&&(b=n.rowH),h.style.transform=b?`translateY(${b}px)`:""}))}function g(){if(!n)return;let{startIdx:a,targetIdx:o,moved:f}=n;if(i(),!f||o===a)return;let c=s.setlist.items;if(a<c.length){let[h]=c.splice(a,1);c.splice(o,0,h),t()}}function u(){i()}e.addEventListener("pointerdown",a=>{if(n||a.button!=null&&a.button!==0)return;let o=!!a.target.closest(".setlist-drag-handle");if(a.pointerType==="touch"&&!o||a.target.closest("button, a, input, select, textarea"))return;let f=a.target.closest(".setlist-item");if(!f)return;a.preventDefault();let c=Array.from(e.querySelectorAll(".setlist-item")),h=c.indexOf(f);if(h<0)return;let p=c.map(w=>{let m=w.getBoundingClientRect();return m.top+m.height/2}),b=f.getBoundingClientRect();n={rows:c,mids:p,startIdx:h,targetIdx:h,startY:a.clientY,rowH:b.height+(parseFloat(getComputedStyle(e).rowGap||getComputedStyle(e).gap)||0),row:f,moved:!1},f.classList.add("is-dragging"),e.classList.add("is-drag-active");try{f.setPointerCapture(a.pointerId)}catch{}f.addEventListener("pointermove",l,{passive:!1}),f.addEventListener("pointerup",g),f.addEventListener("pointercancel",u)}),D=i}var yt="sh1an-setlist-v1",B=null,vt=new URLSearchParams(at).get("setlist");function bt(){if(!s.singerMode)return;s.setlistExpanded=!s.setlistExpanded,y();let t=d("#setlist-planner");s.setlistExpanded&&t?.scrollIntoView({behavior:"smooth",block:"start"})}function Ht(){let t=new URL(window.location.href);t.searchParams.has("setlist")&&(t.searchParams.delete("setlist"),window.history.replaceState(null,"",t))}function $t(){try{let t=localStorage.getItem(yt);if(!t)return;let e=JSON.parse(t);s.setlist.theme=String(e.theme||""),s.setlist.copyFormat=e.copyFormat==="timestamp"?"timestamp":"simple",s.setlist.items=Array.isArray(e.items)?e.items:[]}catch{s.setlist.items=[]}}function It(){let t=s.setlist.items;if(!t.length)return window.location.href.split("?")[0];let e=btoa(unescape(encodeURIComponent(JSON.stringify(t)))),n=new URL(window.location.href.split("?")[0]);return n.searchParams.set("tab","songs"),n.searchParams.set("setlist",e),n.toString()}function St(){let t=vt;if(vt=null,!!t){Ht();try{let e=decodeURIComponent(escape(atob(t))),n=JSON.parse(e);if(!Array.isArray(n)||!n.length)return;let i=new Set(s.setlist.items.map(g=>g.key)),l=n.filter(g=>!i.has(g.key));l.length&&(s.setlist.items=[...s.setlist.items,...l],L())}catch{}}}async function Ft(){let t=It();if(!s.setlist.items.length){y("\u5171\u6709\u3059\u308B\u66F2\u304C\u3042\u308A\u307E\u305B\u3093");return}try{await navigator.clipboard.writeText(t),y("\u5171\u6709URL\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F")}catch{y("\u30B3\u30D4\u30FC\u306B\u5931\u6557\u3057\u307E\u3057\u305F")}}function L(){localStorage.setItem(yt,JSON.stringify(s.setlist))}function Y(t){return(s.data.songs||[]).find(e=>e.key===t)||null}function _(t){t&&(s.setlist.items.push({key:t.key,title:t.title,artist:t.artist,displayKey:t.displayKey||"",genre:t.genre||"",moodTags:t.moodTags||[],seasonTags:t.seasonTags||[],daysSinceLast:t.daysSinceLast}),L(),y("\u8FFD\u52A0\u3057\u307E\u3057\u305F"))}function V(){let t=d("#setlist-custom-title"),e=d("#setlist-custom-artist"),n=String(t?.value||"").trim(),i=String(e?.value||"").trim();if(!n){y("\u66F2\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");return}s.setlist.items.push({key:`custom:${Date.now()}:${Math.random().toString(36).slice(2,8)}`,custom:!0,title:n,artist:i,displayKey:"",genre:"\u65B0\u898F",moodTags:[],seasonTags:[],daysSinceLast:null}),L(),y("\u65B0\u3057\u3044\u66F2\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F")}function Pt(t){if(t.custom)return t;let e=Y(t.key);return e?{...t,...e}:t}function Lt(t,e){let n=t.dataset.setlistAction,i=Number(t.dataset.index);if(n==="add"&&_(Y(t.dataset.songkey)),n==="todays-song-add"&&_(Y(t.dataset.songkey)),n==="remove"&&s.setlist.items.splice(i,1),n==="up"&&i>0&&([s.setlist.items[i-1],s.setlist.items[i]]=[s.setlist.items[i],s.setlist.items[i-1]]),n==="down"&&i<s.setlist.items.length-1&&([s.setlist.items[i+1],s.setlist.items[i]]=[s.setlist.items[i],s.setlist.items[i+1]]),n==="copy-item"){Qt(i);return}if(n==="add-custom"){V();return}if(n==="random"&&Ct(e),n==="copy"&&_t(),n==="share"){Ft();return}n==="clear"&&confirm("\u30BB\u30C8\u30EA\u3092\u7A7A\u306B\u3057\u307E\u3059\u304B\uFF1F")&&(s.setlist.items=[]),L(),["add","random","copy"].includes(n)||y()}function Ct(t){let e=new Set(s.setlist.items.map(l=>l.key)),n=(t.length?t:s.data.songs).filter(l=>l.key&&!e.has(l.key));if(!n.length){y("\u8FFD\u52A0\u3067\u304D\u308B\u5019\u88DC\u304C\u3042\u308A\u307E\u305B\u3093");return}let i=n[Math.floor(Math.random()*n.length)];_(i)}function K(){return s.setlist.items.map(Pt)}function y(t=""){let e=d("#setlist-planner");if(!e)return;if(qt(),e.hidden=!s.singerMode||!s.setlistExpanded,e.classList.toggle("is-open",s.singerMode&&s.setlistExpanded),!s.singerMode){e.innerHTML="";return}let n=K(),i=it(n),l=n.length*5;e.innerHTML=`
    <div class="setlist-head">
      <div>
        <div class="recommend-label">\u30BB\u30C8\u30EA\u4F5C\u6210</div>
        <h3>\u4ECA\u65E5\u306E\u30BB\u30C8\u30EA</h3>
      </div>
      <div class="setlist-total">${n.length}\u66F2 / \u7D04${l}\u5206</div>
    </div>
    <input id="setlist-theme" class="text-input setlist-theme" type="text" placeholder="\u6B4C\u67A0\u30C6\u30FC\u30DE\u30E1\u30E2" value="${r(s.setlist.theme)}">
    <div class="setlist-search-add">
      <div class="setlist-search-wrap">
        <input id="setlist-search-input" class="text-input setlist-search-input"
               type="text" placeholder="\u66F2\u540D\u3092\u5165\u529B\u3057\u3066\u8FFD\u52A0\u2026" autocomplete="off" spellcheck="false">
        <div id="setlist-search-dropdown" class="setlist-search-dropdown" hidden></div>
      </div>
      <details class="setlist-custom-details">
        <summary>\u691C\u7D22\u3067\u898B\u3064\u304B\u3089\u306A\u3044\u66F2\u3092\u8FFD\u52A0\u3059\u308B</summary>
        <div class="setlist-custom-add">
          <input id="setlist-custom-title" class="text-input" type="text"
                 placeholder="\u66F2\u540D\uFF08\u4F8B\uFF1A\u30B7\u30E3\u30EB\u30EB\uFF09" autocomplete="off">
          <div class="setlist-custom-row2">
            <input id="setlist-custom-artist" class="text-input" type="text"
                   placeholder="\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u540D\uFF08\u4EFB\u610F\uFF09" autocomplete="off">
            <button class="btn primary" type="button" data-setlist-action="add-custom">\u8FFD\u52A0</button>
          </div>
        </div>
      </details>
    </div>
    <div class="setlist-balance">
      ${ht("\u30B8\u30E3\u30F3\u30EB",i.genres)}
      ${ht("\u96F0\u56F2\u6C17",i.moods)}
      <span>\u4E45\u3057\u3076\u308A ${i.stale}</span>
    </div>
    <div class="setlist-items">
      ${n.length?n.map((g,u)=>At(g,u)).join(""):'<div class="setlist-empty">\u66F2\u306E\u300C\u30BB\u30C8\u30EA\u300D\u30DC\u30BF\u30F3\u304B\u30E9\u30F3\u30C0\u30E0\u8FFD\u52A0\u304B\u3089\u4F5C\u308C\u307E\u3059</div>'}
    </div>
    <div class="setlist-actions">
      <select id="setlist-copy-format" class="select-input">
        <option value="simple"${s.setlist.copyFormat==="simple"?" selected":""}>\u66F2\u540D / \u30A2\u30FC\u30C6\u30A3\u30B9\u30C8</option>
        <option value="timestamp"${s.setlist.copyFormat==="timestamp"?" selected":""}>\u30BF\u30A4\u30E0\u30B9\u30BF\u30F3\u30D7\u5165\u529B\u7528</option>
      </select>
      <button class="btn ghost" type="button" data-setlist-action="random">\u30E9\u30F3\u30C0\u30E0\u8FFD\u52A0</button>
      <button class="btn primary" type="button" data-setlist-action="copy">\u30B3\u30D4\u30FC</button>
      <button class="btn ghost" type="button" data-setlist-action="share">${v("link")} \u5171\u6709</button>
      <button class="btn ghost" type="button" data-setlist-action="clear">\u30AF\u30EA\u30A2</button>
      ${t?`<span class="setlist-message">${r(t)}</span>`:""}
    </div>
  `,Dt(),ft(()=>{L(),y()})}function ht(t,e){return e.length?`<span>${t} ${e.map(([n,i])=>`${r(n)} ${i}`).join(" / ")}</span>`:`<span>${t} \u2014</span>`}function At(t,e){return`
    <div class="setlist-item" data-index="${e}">
      <div class="setlist-no">${e+1}</div>
      <div class="setlist-drag-handle" title="\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u4E26\u3073\u66FF\u3048" aria-label="\u30C9\u30E9\u30C3\u30B0\u30CF\u30F3\u30C9\u30EB">\u283F</div>
      <div class="setlist-info">
        <strong>${r(t.title)}</strong>
        <span>${t.artist?r(t.artist):"\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u672A\u5165\u529B"}${t.custom?" \xB7 \u65B0\u898F":""}</span>
      </div>
      <div class="setlist-move">
        <button class="setlist-copy-one" type="button" data-setlist-action="copy-item" data-index="${e}" aria-label="${r(t.title)}\u3092\u30B3\u30D4\u30FC">\u29C9</button>
        <button type="button" data-setlist-action="up" data-index="${e}" aria-label="\u4E0A\u3078">\u2191</button>
        <button type="button" data-setlist-action="down" data-index="${e}" aria-label="\u4E0B\u3078">\u2193</button>
        <button type="button" data-setlist-action="remove" data-index="${e}" aria-label="\u524A\u9664">\xD7</button>
      </div>
    </div>
  `}function Dt(){let t=document.getElementById("setlist-search-input"),e=document.getElementById("setlist-search-dropdown");if(!t||!e)return;let n=[],i=-1;function l(a){let o=a.trim().toLowerCase();if(!o){e.hidden=!0,n=[],i=-1;return}let c=(s.data?.songs||[]).filter(p=>p.title.toLowerCase().includes(o)||(p.artist||"").toLowerCase().includes(o)).sort((p,b)=>{let w=p.title.toLowerCase().startsWith(o)?2:p.title.toLowerCase().includes(o)?1:0,m=b.title.toLowerCase().startsWith(o)?2:b.title.toLowerCase().includes(o)?1:0;return w!==m?m-w:b.count-p.count}).slice(0,8),h={_isNew:!0,title:a.trim()};c.length?(e.innerHTML=c.map((p,b)=>`
          <div class="setlist-dd-item" data-dd-idx="${b}">
            <span class="setlist-dd-icon">${v("music")}</span>
            <div class="setlist-dd-body">
              <div class="setlist-dd-title">${r(p.title)}</div>
              <div class="setlist-dd-meta">${r(p.artist||"\u2014")} \xB7 ${p.count}\u56DE</div>
            </div>
          </div>`).join("")+`<div class="setlist-dd-item setlist-dd-new" data-dd-idx="${c.length}">
          <span class="setlist-dd-plus">${v("plus")}</span>
          <div class="setlist-dd-body">
            <div class="setlist-dd-title">\u300C${r(a.trim())}\u300D\u3092\u65B0\u898F\u8FFD\u52A0</div>
            <div class="setlist-dd-meta">\u66F2\u30EA\u30B9\u30C8\u306B\u306A\u3044\u66F2\u3068\u3057\u3066\u8FFD\u52A0</div>
          </div>
        </div>`,n=[...c,h]):(e.innerHTML=`
        <div class="setlist-dd-item setlist-dd-new" data-dd-idx="0">
          <span class="setlist-dd-plus">${v("plus")}</span>
          <div class="setlist-dd-body">
            <div class="setlist-dd-title">\u300C${r(a.trim())}\u300D\u3092\u65B0\u898F\u8FFD\u52A0</div>
            <div class="setlist-dd-meta">\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u540D\u3092\u5165\u529B\u3057\u3066\u8FFD\u52A0\u3067\u304D\u307E\u3059</div>
          </div>
        </div>`,n=[h]),i=-1,e.hidden=!1,g()}function g(){e.querySelectorAll("[data-dd-idx]").forEach((a,o)=>a.classList.toggle("is-selected",o===i))}function u(a){let o=n[a];if(o)if(e.hidden=!0,n=[],i=-1,o._isNew){let f=document.querySelector(".setlist-custom-details"),c=document.getElementById("setlist-custom-title");f&&c?(f.open=!0,c.value=o.title,t.value="",document.getElementById("setlist-custom-artist")?.focus()):t.value=""}else t.value="",_(o)}t.addEventListener("input",()=>l(t.value)),t.addEventListener("keydown",a=>{if(e.hidden)return;let o=n.length;a.key==="ArrowDown"?(a.preventDefault(),i=(i+1)%o,g()):a.key==="ArrowUp"?(a.preventDefault(),i=(i-1+o)%o,g()):a.key==="Enter"?(a.preventDefault(),a.stopPropagation(),u(i>=0?i:0)):a.key==="Escape"&&(e.hidden=!0,i=-1)}),e.addEventListener("mousedown",a=>{let o=a.target.closest("[data-dd-idx]");o&&(a.preventDefault(),u(Number(o.dataset.ddIdx)))}),B&&document.removeEventListener("click",B),B=a=>{!t.contains(a.target)&&!e.contains(a.target)&&(e.hidden=!0,i=-1)},document.addEventListener("click",B)}function Bt(){let t=K(),e=[];return s.setlist.theme&&e.push(`# ${s.setlist.theme}`,""),t.forEach(n=>{e.push(wt(n))}),e.join(`
`)}function wt(t){let e=String(t?.title||"").trim(),n=String(t?.artist||"").trim(),i=n?`${e} / ${n}`:e;return s.setlist.copyFormat==="timestamp"?`00:00\u3000${i}\u300000:00`:i}async function _t(){let t=Bt();if(!t.trim()){y("\u30B3\u30D4\u30FC\u3059\u308B\u66F2\u304C\u3042\u308A\u307E\u305B\u3093");return}try{await navigator.clipboard.writeText(t),y("\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F")}catch{y("\u30B3\u30D4\u30FC\u306B\u5931\u6557\u3057\u307E\u3057\u305F")}}async function Qt(t){let e=K()[t];if(!e){y("\u30B3\u30D4\u30FC\u3059\u308B\u66F2\u304C\u3042\u308A\u307E\u305B\u3093");return}try{await navigator.clipboard.writeText(wt(e)),y("1\u66F2\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F")}catch{y("\u30B3\u30D4\u30FC\u306B\u5931\u6557\u3057\u307E\u3057\u305F")}}function qt(){let t=d("#setlist-toggle-btn");if(!t)return;let e=s.setlist.items.length;t.setAttribute("aria-expanded",s.setlistExpanded?"true":"false"),t.textContent=s.setlistExpanded?`\u30BB\u30C8\u30EA\u5236\u4F5C\u3092\u9589\u3058\u308B${e?` (${e})`:""}`:`\u30BB\u30C8\u30EA\u5236\u4F5C\u3092\u958B\u304F${e?` (${e})`:""}`}var S,Q,k,X,Z,R,Et,G,U=[],T=null;function tt(){T&&(T.disconnect(),T=null)}function Rt(t){if(tt(),s.songsLimit>=t)return;let e=document.getElementById("songs-infinite-sentinel");e&&(T=new IntersectionObserver(n=>{n[0].isIntersecting&&(s.songsLimit+=100,$())},{rootMargin:"200px"}),T.observe(e))}function bs(){tt(),$t(),St(),lt(s.data?.songs||[]),s.singerPreset==="keyed"&&(s.singerPreset="all");let t=d("#panel-songs");t.innerHTML=`
    <div class="section-header">
      <h2>${s.singerMode?`${v("mic")} \u9078\u66F2\u30DC\u30FC\u30C9`:`${v("music")} \u5168\u66F2\u30EA\u30B9\u30C8`}</h2>
      <span class="count-pill" id="songs-count">\u2014</span>
    </div>
    <div id="songs-filter-panel">
      <div class="songs-search-shell">
        <div class="search-input-wrap">
          <span class="songs-search-icon" aria-hidden="true">\u2315</span>
          <input id="songs-search" class="text-input songs-search-input" type="search" placeholder="\u66F2\u540D\u30FB\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8\u30FB\u96F0\u56F2\u6C17\u3067\u691C\u7D22" value="${r(s.songsQuery)}">
          <div id="search-history-dropdown" class="search-history-dropdown" hidden></div>
        </div>
        <button class="songs-fav-toggle ${s.favoritesFilter?"is-active":""}" type="button" data-filter="favorites" aria-pressed="${s.favoritesFilter?"true":"false"}" title="\u304A\u6C17\u306B\u5165\u308A\u3060\u3051\u8868\u793A">${v("heart")}</button>
        ${s.singerMode?'<button class="songs-setlist-mini btn primary" id="setlist-toggle-btn" type="button" aria-controls="setlist-planner" aria-expanded="'+(s.setlistExpanded?"true":"false")+'">'+(s.setlistExpanded?"\u30BB\u30C8\u30EA\u3092\u9589\u3058\u308B":"\u30BB\u30C8\u30EA\u5236\u4F5C")+"</button>":""}
      </div>
      <!-- \u96F0\u56F2\u6C17\u30B5\u30B8\u30A7\u30B9\u30C8\u30C1\u30C3\u30D7\uFF08\u5E38\u6642\u8868\u793A\u30FB8\u7A2E\u306E\u307F\uFF09 -->
      <div id="search-suggest" class="suggest-strip songs-suggest-strip" role="group" aria-label="\u96F0\u56F2\u6C17\u3067\u7D20\u65E9\u304F\u691C\u7D22">
        ${[["\u30C1\u30EB","\u30C1\u30EB\u306A\u66F2"],["\u3042\u3064\u3044","\u3042\u3064\u3044\u66F2"],["\u3057\u3063\u3068\u308A","\u3057\u3063\u3068\u308A"],["\u30A8\u30E2\u3044","\u30A8\u30E2\u3044"],["\u304B\u308F\u3044\u3044","\u304B\u308F\u3044\u3044"]].map(([i,l])=>`<button type="button" class="suggest-chip" data-suggest="${r(l)}">${i}</button>`).join("")}
      </div>
      <details class="songs-advanced">
        <summary>
          <span>\u7D5E\u308A\u8FBC\u307F</span>
          <small>\u4E26\u3073\u9806\u30FB\u30B8\u30E3\u30F3\u30EB\u30FB\u72B6\u614B</small>
        </summary>
        <div class="songs-advanced-body">
          <div class="controls songs-control-grid">
        <select id="songs-sort" class="select-input">
          <option value="count-desc">\u56DE\u6570\uFF08\u591A\uFF09</option>
          <option value="count-asc">\u56DE\u6570\uFF08\u5C11\uFF09</option>
          <option value="recent">\u6700\u7D42\u62AB\u9732\uFF08\u65B0\uFF09</option>
          <option value="oldest">\u6700\u7D42\u62AB\u9732\uFF08\u53E4\uFF09</option>
          <option value="title">\u66F2\u540D\uFF08\u3042\u2192\u3093\uFF09</option>
          <option value="artist">\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8</option>
        </select>
        <select id="songs-genre" class="select-input genre-select" title="\u30B8\u30E3\u30F3\u30EB\u3067\u7D5E\u308A\u8FBC\u307F">
          ${Ut()}
        </select>
          </div>
      <!-- \u7D5E\u308A\u8FBC\u307F\u30DC\u30BF\u30F3\u884C -->
      <div class="controls songs-filter-row" id="songs-filters">
        <button class="btn ghost" data-filter="all">\u3059\u3079\u3066</button>
        <button class="btn ghost" data-filter="fresh">\u6700\u8FD1\u6B4C\u3063\u305F</button>
        <button class="btn ghost" data-filter="stale">\u4E45\u3057\u3076\u308A</button>
        <button class="btn ghost" data-filter="never">\u672A\u78BA\u8A8D</button>
        <button class="btn ghost songs-favorites-filter" data-filter="favorites">${v("heart")} \u304A\u6C17\u306B\u5165\u308A</button>
        ${s.singerMode?"":`<button class="btn ghost" id="recommend-btn" type="button">${v("lightbulb")} \u304A\u3059\u3059\u3081</button><button class="btn ghost" id="todays-song-btn" type="button">${v("dice")} \u4ECA\u65E5\u306E\u4E00\u66F2</button>`}
      </div>
      ${s.singerMode?`
        <div class="songs-tools">
          <button class="btn ghost" data-singer-preset="classic" type="button">\u5B9A\u756A</button>
          <button class="btn ghost" data-singer-preset="stale" type="button">\u4E45\u3057\u3076\u308A</button>
          <button class="btn ghost" data-singer-preset="rare" type="button">\u30EC\u30A2</button>
          <button class="btn ghost" data-singer-preset="chill" type="button">\u30C1\u30EB</button>
          <button class="btn ghost" data-singer-preset="energetic" type="button">\u6FC0\u3057\u3044</button>
          <button class="btn ghost" data-singer-preset="nostalgic" type="button">\u30CE\u30B9\u30BF\u30EB\u30B8\u30C3\u30AF</button>
          <button class="btn ghost" id="compact-btn" type="button">\u8868\u793A: ${s.songsView==="compact"?"\u30B3\u30F3\u30D1\u30AF\u30C8":"\u8A73\u7D30"}</button>
          <button class="btn ghost" id="todays-song-btn" type="button">${v("dice")} \u4ECA\u65E5\u306E\u4E00\u66F2</button>
        </div>
      `:""}
          <div class="genre-strip" id="songs-genre-chips">${jt()}</div>
        </div>
      </details>
    </div>
    ${s.singerMode?'<div id="setlist-planner" class="setlist-planner"></div>':""}
    <div id="recommend-box" class="recommend-box" hidden></div>
    <div id="todays-song-box" class="todays-song-box" hidden></div>
    <div class="song-list-head" aria-hidden="true">
      <span>\u66F2\u540D</span>
      <span>\u30A2\u30FC\u30C6\u30A3\u30B9\u30C8</span>
      <span>\u6700\u5F8C\u306B\u6B4C\u3063\u305F\u65E5\u30FB\u56DE\u6570</span>
      <span>\u30BF\u30B0</span>
    </div>
    <div id="songs-list" class="song-list"></div>
    <div class="timeline-controls" id="songs-more-wrap"></div>
  `,S=d("#songs-search"),Q=d("#songs-sort"),k=d("#songs-genre"),X=d("#songs-filters"),Z=d("#songs-genre-chips"),R=d("#songs-list"),Et=d("#songs-count"),G=d("#songs-more-wrap"),Q.value=s.songsSort,k.value=Gt(s.songsGenre)?s.songsGenre:"all",s.songsGenre=k.value,W(),z(),J();let e=document.getElementById("search-suggest"),n=ot(()=>{s.songsQuery=S.value,s.songsLimit=100,N(s.songsQuery),q(),E({tab:"songs",q:s.songsQuery},{replace:!0}),z(),$()},120);S.addEventListener("input",()=>{n()}),S.addEventListener("focus",()=>{xt()}),S.addEventListener("blur",()=>{setTimeout(()=>{q()},200)}),e&&e.addEventListener("click",i=>{let l=i.target.closest("[data-suggest]");if(!l)return;let g=l.dataset.suggest;S.value===g?(S.value="",s.songsQuery=""):(S.value=g,s.songsQuery=g),s.songsLimit=100,N(s.songsQuery||g),E({tab:"songs",q:s.songsQuery},{replace:!0}),z(),$()}),Q.addEventListener("change",()=>{s.songsSort=Q.value,$()}),k.addEventListener("change",()=>{s.songsGenre=k.value,s.songsLimit=100,J(),$()}),X.addEventListener("click",i=>{let l=i.target.closest("[data-filter]");l&&(l.dataset.filter==="favorites"?s.favoritesFilter=!s.favoritesFilter:(s.songsFilter=l.dataset.filter,s.favoritesFilter=!1),s.songsLimit=100,W(),$())}),t.querySelector(".songs-fav-toggle")?.addEventListener("click",()=>{s.favoritesFilter=!s.favoritesFilter,s.favoritesFilter&&(s.songsFilter="all"),s.songsLimit=100,W(),$()}),Z.addEventListener("click",i=>{let l=i.target.closest("[data-genre]");l&&(s.songsGenre=l.dataset.genre,k.value=s.songsGenre,s.songsLimit=100,J(),$())});for(let i of t.querySelectorAll("[data-singer-preset]"))i.addEventListener("click",()=>{s.singerMode=!0,s.singerPreset=s.singerPreset===i.dataset.singerPreset?"all":i.dataset.singerPreset,s.songsLimit=100,$()});d("#compact-btn")?.addEventListener("click",()=>{s.songsView=s.songsView==="compact"?"comfortable":"compact",$()}),d("#setlist-toggle-btn")?.addEventListener("click",()=>bt()),d("#recommend-btn")?.addEventListener("click",()=>mt()),d("#todays-song-btn")?.addEventListener("click",()=>O(U)),t.onclick=i=>{if(i.target.closest("#search-history-clear")){i.preventDefault(),i.stopPropagation(),ut(),q();return}let g=i.target.closest(".search-history-remove");if(g){i.preventDefault(),i.stopPropagation(),ct(g.dataset.remove),xt();return}let u=i.target.closest(".search-history-item");if(u){i.preventDefault(),i.stopPropagation();let m=u.dataset.query;s.songsQuery=m,S.value=m,s.songsLimit=100,q(),E({tab:"songs",q:m}),$();return}if(i.target.closest("[data-recommend-dismiss]")){i.preventDefault(),i.stopPropagation();let m=d("#recommend-box");m&&(m.hidden=!0,m.innerHTML="");return}if(i.target.closest("[data-todays-song-dismiss]")){i.preventDefault(),i.stopPropagation();let m=d("#todays-song-box");m&&(m.hidden=!0,m.innerHTML="");return}if(i.target.closest("[data-todays-song-reroll]")){i.preventDefault(),i.stopPropagation(),O(U);return}let c=i.target.closest("[data-setlist-action]");if(c){i.stopPropagation(),Lt(c,U);return}let h=i.target.closest("[data-artist-search]");if(h){i.stopPropagation();let m=String(h.dataset.artistSearch||"").replace(/"/g,"");s.songsQuery=`artist:"${m}"`,S.value=s.songsQuery,s.songsLimit=100,E({tab:"songs",q:s.songsQuery}),$();return}let p=i.target.closest("[data-fav-toggle]");if(p){i.preventDefault(),i.stopPropagation();let m=p.dataset.favToggle;rt(m);let st=A(m);p.classList.toggle("is-active",st),p.setAttribute("aria-pressed",String(st)),p.innerHTML=v("heart");return}let b=i.target.closest("[data-tag-search]");if(!b)return;i.stopPropagation();let w=b.dataset.tagType||"tag";s.songsQuery=`${w}:${b.dataset.tagSearch}`,S.value=s.songsQuery,s.songsLimit=100,E({tab:"songs",q:s.songsQuery}),$()},t.oninput=i=>{i.target.id==="setlist-theme"&&(s.setlist.theme=i.target.value,L())},t.onchange=i=>{i.target.id==="setlist-copy-format"&&(s.setlist.copyFormat=i.target.value,L())},t.onkeydown=i=>{i.key==="Enter"&&(!i.target.closest(".setlist-custom-add")&&!i.target.closest(".setlist-custom-details")||i.target.tagName!=="BUTTON"&&(i.preventDefault(),V()))},$()}function xt(){let t=dt(),e=d("#search-history-dropdown");e&&(t.length?e.innerHTML=`
      <div class="search-history-header">
        <span>\u691C\u7D22\u5C65\u6B74</span>
        <button class="search-history-clear-btn" type="button" id="search-history-clear">\u3059\u3079\u3066\u524A\u9664</button>
      </div>
      ${t.map(n=>`
        <div class="search-history-item" data-query="${r(n)}">
          <span class="search-history-query">${r(n)}</span>
          <button class="search-history-remove" type="button" data-remove="${r(n)}" aria-label="\u524A\u9664">\xD7</button>
        </div>
      `).join("")}
    `:e.innerHTML='<div class="search-history-empty">\u691C\u7D22\u5C65\u6B74\u304C\u3042\u308A\u307E\u305B\u3093</div>',e.hidden=!1)}function q(){let t=d("#search-history-dropdown");t&&(t.hidden=!0)}function Gt(t){return t==="all"||P(s.data.songs).some(([e])=>e===t)}function Ut(){let t=['<option value="all">\u5168\u30B8\u30E3\u30F3\u30EB</option>'];for(let[e,n]of P(s.data.songs))t.push(`<option value="${r(e)}">${r(e)} (${n})</option>`);return t.join("")}function jt(){let t=['<button class="genre-chip" type="button" data-genre="all">\u5168\u30B8\u30E3\u30F3\u30EB</button>'];for(let[e,n]of P(s.data.songs))t.push(`
      <button class="genre-chip" type="button" data-genre="${r(e)}">
        <span>${r(e)}</span><small>${n}</small>
      </button>
    `);return t.join("")}function J(){for(let t of Z.querySelectorAll("[data-genre]"))t.classList.toggle("active",t.dataset.genre===s.songsGenre)}function W(){for(let e of X.querySelectorAll("[data-filter]"))e.dataset.filter==="favorites"?(e.classList.toggle("primary",s.favoritesFilter),e.classList.toggle("ghost",!s.favoritesFilter)):(e.classList.toggle("primary",e.dataset.filter===s.songsFilter&&!s.favoritesFilter),e.classList.toggle("ghost",e.dataset.filter!==s.songsFilter||s.favoritesFilter));let t=document.querySelector(".songs-fav-toggle");t&&(t.classList.toggle("is-active",s.favoritesFilter),t.setAttribute("aria-pressed",String(s.favoritesFilter)),t.innerHTML=v("heart"))}function z(){let t=document.getElementById("search-suggest");if(!t)return;let e=(s.songsQuery||"").trim();for(let n of t.querySelectorAll("[data-suggest]"))n.classList.toggle("is-active",n.dataset.suggest===e)}function $(){let{songs:t}=s.data,e=M(t,s.songsGenre,x),n=I(e,{singerMode:s.singerMode,preset:s.singerPreset,keyPublished:s.data?.stats?.keyPublished}),i=H(n,s.songsFilter),{results:l,tokens:g}=gt(s.songsQuery,i),u=s.songsQuery.trim()?l.filter(o=>i.includes(o)):i;if(s.favoritesFilter&&(u=u.filter(o=>s.favorites.has(o.key))),u=F(u,s.songsSort,!!s.songsQuery.trim()),U=u,Et.textContent=`${u.length} / ${t.length}\u66F2`,!u.length){R.innerHTML='<div class="empty-state">\u8A72\u5F53\u3059\u308B\u66F2\u304C\u3042\u308A\u307E\u305B\u3093 \u{1F420}</div>',G.innerHTML="";return}let a=u.slice(0,s.songsLimit);R.classList.toggle("compact",s.songsView==="compact");for(let o of document.querySelectorAll("[data-singer-preset]")){let f=s.singerMode&&s.singerPreset===o.dataset.singerPreset;o.classList.toggle("primary",f),o.classList.toggle("ghost",!f)}d("#compact-btn")&&(d("#compact-btn").textContent=`\u8868\u793A: ${s.songsView==="compact"?"\u30B3\u30F3\u30D1\u30AF\u30C8":"\u8A73\u7D30"}`),R.innerHTML=a.map(o=>pt(o,g)).join(""),y(),s.songsLimit<u.length?(G.innerHTML=`
      <div id="songs-infinite-sentinel" style="height:1px;width:100%;"></div>
      <button class="load-more-btn" id="songs-more">\u25BC \u3082\u3063\u3068\u8868\u793A (\u6B8B\u308A${u.length-s.songsLimit}\u66F2)</button>
    `,d("#songs-more").addEventListener("click",()=>{s.songsLimit+=200,$()}),Rt(u.length)):(tt(),G.innerHTML="")}export{bs as renderSongs};
