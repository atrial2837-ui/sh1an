import{c as p,f}from"./chunk-WQW562TU.js";import{F as j,K as D,L,M as $,P as w,a as b,b as u,e as r,r as M,s as H,t as _}from"./chunk-VJOM7GU2.js";function J(){let{songs:t,streams:a}=p.data,c=a.slice(0,5),n=f(),d=u("#panel-dashboard"),i=_(a,n);d.innerHTML=`
    <div class="dashboard-grid" id="dashboard-grid">
      <div class="dashboard-overview-grid">
        ${B(a[0])}
        <div class="card dashboard-card dashboard-genre-card">
          <div class="card-title">\u30B8\u30E3\u30F3\u30EB\u5206\u5E03</div>
          ${N(t)}
        </div>
        <div class="card dashboard-card dashboard-heatmap-card">
          <div class="card-title">\u914D\u4FE1\u30D2\u30FC\u30C8\u30DE\u30C3\u30D7</div>
          ${O(i)}
        </div>
      </div>
      ${C()}
      ${Y(a,t,c)}
    </div>
  `,E()}var T="sh1an-watch-history-v1";function x(){try{return JSON.parse(localStorage.getItem(T)||"[]")}catch{return[]}}function A(t){let a=Math.max(0,Math.floor(t)),c=Math.floor(a/3600),n=Math.floor(a%3600/60),d=a%60;return c>0?`${c}:${String(n).padStart(2,"0")}:${String(d).padStart(2,"0")}`:`${n}:${String(d).padStart(2,"0")}`}function C(){let t=x().slice(0,6);return`
    <div class="card dashboard-card dashboard-resume-card">
      <div class="card-title">\u7D9A\u304D\u304B\u3089\u898B\u308B
        <span class="dashboard-resume-actions">
          <button class="dashboard-resume-clear dashboard-resume-queue" id="dashboard-resume-queue" type="button" title="\u5C65\u6B74\u3092\u30AD\u30E5\u30FC\u3068\u3057\u3066\u518D\u751F">\u30AD\u30E5\u30FC\u518D\u751F</button>
          <button class="dashboard-resume-clear" id="dashboard-resume-clear" type="button" title="\u5C65\u6B74\u3092\u6D88\u53BB">\u6D88\u53BB</button>
        </span>
      </div>
      <div class="dashboard-resume-list" id="dashboard-resume-list">
        ${t.length?t.map((a,c)=>{let n=w(a.url),d=Math.floor((Date.now()-(a.updatedAt||0))/864e5),i=d<=0?"\u4ECA\u65E5":`${d}\u65E5\u524D`;return`
          <button class="dashboard-resume-item" type="button" data-resume-idx="${c}" title="${r(a.title||"")}">
            ${n?`<img class="dashboard-resume-thumb" src="${r(n)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="dashboard-resume-thumb"></div>'}
            <span class="dashboard-resume-title">${r(a.title||"\u52D5\u753B")}</span>
            <span class="dashboard-resume-meta">${b("time")} ${A(a.t)} \u304B\u3089 \u30FB ${i}</span>
          </button>`}).join(""):'<div class="empty-state">\u518D\u751F\u5C65\u6B74\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093</div>'}
      </div>
    </div>`}function E(){let t=u("#dashboard-resume-list");t&&(t.onclick=n=>{let d=n.target.closest("[data-resume-idx]");if(!d)return;let i=x()[Number(d.dataset.resumeIdx)];if(!i?.url)return;let l=null;i.channel!=null&&i.index!=null&&(l=(p.channelData?.combined?.streams||p.data?.streams||[]).find(s=>s.channel===i.channel&&s.index===i.index)||null),window.__openStreamViewer?.(l||{url:i.url,title:i.title,isMv:!!i.isMv},i.t)});let a=u("#dashboard-resume-clear");a&&(a.onclick=()=>{try{localStorage.removeItem(T)}catch{}let n=u("#dashboard-resume-list");n&&(n.innerHTML='<div class="empty-state">\u518D\u751F\u5C65\u6B74\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093</div>')});let c=u("#dashboard-resume-queue");c&&(c.onclick=()=>{let n=x(),d=p.channelData?.combined?.streams||p.data?.streams||[],i=n.map((l,e)=>{let s=l.channel!=null&&l.index!=null?d.find(v=>v.channel===l.channel&&v.index===l.index):null;return s?.url?{kind:"stream",key:`${s.channel}:${s.index}`,stream:s}:l.url?{kind:"mv",key:`history:${e}`,video:{url:l.url,title:l.title||"\u52D5\u753B",isMv:!!l.isMv}}:null}).filter(Boolean);i.length&&window.__playMyListInViewer?.({name:"\u8996\u8074\u5C65\u6B74",items:i,idx:0})})}function Y(t,a,c){let n=a.filter(e=>e.daysSinceLast>=180).sort((e,s)=>s.count-e.count).slice(0,5),d=a.filter(e=>e.daysSinceLast!=null&&e.daysSinceLast<=30).sort((e,s)=>s.count-e.count).slice(0,5),i=M(t,"month",f()),l=M(t,"year",f());return`
    <div class="card dashboard-card dashboard-list-card dashboard-list-month">
      <div class="card-title">\u4ECA\u6708\u306E\u3088\u304F\u6B4C\u308F\u308C\u305F\u66F2</div>
      <div class="bar-list">
        ${i.length?i.slice(0,5).map((e,s)=>y(e,s,i[0].count)).join(""):'<div class="empty-state">\u4ECA\u6708\u306E\u6B4C\u5531\u5C65\u6B74\u306A\u3057</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-list-card dashboard-list-year">
      <div class="card-title">\u4ECA\u5E74\u306E\u3088\u304F\u6B4C\u308F\u308C\u305F\u66F2</div>
      <div class="bar-list">
        ${l.length?l.slice(0,5).map((e,s)=>y(e,s,l[0].count)).join(""):'<div class="empty-state">\u4ECA\u5E74\u306E\u6B4C\u5531\u5C65\u6B74\u306A\u3057</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-list-card dashboard-list-stale">
      <div class="card-title">\u4E45\u3057\u3076\u308A\u5019\u88DC</div>
      <div class="bar-list">
        ${n.length?n.map((e,s)=>y(e,s,n[0].count)).join(""):'<div class="empty-state">\u5019\u88DC\u306A\u3057</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-list-card dashboard-list-recent">
      <div class="card-title">\u6700\u8FD1\u6B4C\u3063\u305F\u5B9A\u756A</div>
      <div class="bar-list">
        ${d.length?d.map((e,s)=>y(e,s,d[0].count)).join(""):'<div class="empty-state">\u5019\u88DC\u306A\u3057</div>'}
      </div>
    </div>

    <div class="card dashboard-card dashboard-recent-card">
      <div class="card-title">\u76F4\u8FD1\u306E\u6B4C\u67A0</div>
      ${c.map(e=>`
        <div class="activity-row">
          <span class="a-date">${L(e.date)}</span>
          <span class="a-title">${e.url?`<a href="${r(e.url)}" target="_blank" rel="noopener">${r(e.title||"\u914D\u4FE1")}</a>`:r(e.title)}</span>
          <span class="a-meta">${b("mic")} ${e.songs.length}\u66F2</span>
        </div>
      `).join("")}
    </div>
  `}function y(t,a,c){let n=Math.round(t.count/c*100);return`
    <div class="bar-row clickable" data-songkey="${r(t.key)}" data-songtitle="${r(t.title)}" data-songartist="${r(t.artist)}" title="\u30AF\u30EA\u30C3\u30AF\u3067\u66F2\u8A73\u7D30\u3092\u8868\u793A">
      <div class="bar-rank">${a+1}</div>
      <div class="bar-content">
        <div class="bar-label">${r(t.title)} <span style="color:var(--ink-mute);font-size:11px;">/ ${r(t.artist)}</span></div>
        <div class="bar-bar" style="width:${n}%;"></div>
      </div>
      <div class="bar-value">${t.count}</div>
    </div>
  `}function B(t){if(!t)return`
      <div class="card dashboard-card dashboard-latest-card">
        <div class="card-title">\u6700\u65B0\u306E\u6B4C\u67A0</div>
        <div class="empty-state">\u76F4\u8FD1\u306E\u6B4C\u67A0\u306F\u307E\u3060\u3042\u308A\u307E\u305B\u3093</div>
      </div>
    `;let a=t.url?w(t.url):"",c=t.songs||[],n=5,d=(s,v)=>{let S=s.key?`<span class="latest-sl-title is-link" role="button" tabindex="0" data-songkey="${r(s.key)}">${r(s.title||"\u2014")}</span>`:`<span class="latest-sl-title">${r(s.title||"\u2014")}</span>`,o=s.artist?`<button class="latest-sl-artist" type="button" data-artist-search="${r(s.artist)}">${r(s.artist)}</button>`:"";return`<div class="latest-setlist-item"><strong class="latest-sl-num">${v+1}</strong><div class="latest-sl-info">${S}${o}</div></div>`},i=c.slice(0,n),l=c.slice(n),e=l.length?`<details class="latest-setlist-more">
         <summary>\u6B8B\u308A${l.length}\u66F2\u3092\u8868\u793A</summary>
         <div class="latest-setlist-rest">${l.map((s,v)=>d(s,v+n)).join("")}</div>
       </details>`:"";return`
    <div class="card dashboard-card dashboard-latest-card">
      <div class="card-title">\u6700\u65B0\u306E\u6B4C\u67A0</div>
      <div class="latest-stream-log">
        <a class="latest-stream-thumb" href="${r(t.url||"#")}" target="_blank" rel="noopener" aria-label="YouTube\u3067\u958B\u304F">
          ${a?`<img src="${r(a)}" alt="" width="1280" height="720" loading="eager" fetchpriority="high" decoding="async" referrerpolicy="no-referrer">`:""}
        </a>
        <div class="latest-stream-body">
          <h3>${r(t.title||"\u914D\u4FE1")}</h3>
          <p>${b("mic")} ${(t.songs||[]).length}\u66F2 \u30FB ${D(t.date)}\u65E5\u524D</p>
          <div class="latest-setlist">
            ${i.length?i.map(d).join("")+e:"<span>\u30BB\u30C3\u30C8\u30EA\u30B9\u30C8\u672A\u767B\u9332</span>"}
          </div>
        </div>
      </div>
    </div>
  `}function N(t){let{rows:a,classified:c,unclassified:n}=j(t);if(!a.length)return'<div class="empty-state">\u30B8\u30E3\u30F3\u30EB\u30C7\u30FC\u30BF\u306A\u3057</div>';let d=t.length||0,i=a[0],l=d?Math.round(i[1]/d*100):0;return`
    <div class="genre-meter" aria-label="\u30B8\u30E3\u30F3\u30EB\u5206\u5E03">
      <div class="genre-meter-track">
        ${a.map(([e,s],v)=>`
          <span class="genre-meter-segment g${v%8}" style="width:${Math.max(3,s/c*100)}%" title="${r(e)}: ${s}\u66F2"></span>
        `).join("")}
      </div>
      <div class="genre-breakdown">
        ${a.slice(0,8).map(([e,s],v)=>`
          <div class="genre-row">
            <span class="genre-dot g${v%8}"></span>
            <span class="genre-name">${r(e)}</span>
            <strong>${s}</strong>
          </div>
        `).join("")}
      </div>
      <div class="genre-insights" aria-label="\u30B8\u30E3\u30F3\u30EB\u96C6\u8A08">
        <div class="genre-insight">
          <span>\u5206\u985E\u6E08\u307F</span>
          <strong>${c}<small>\u66F2</small></strong>
        </div>
        <div class="genre-insight">
          <span>\u672A\u5206\u985E</span>
          <strong>${n}<small>\u66F2</small></strong>
        </div>
        <div class="genre-insight">
          <span>\u30B8\u30E3\u30F3\u30EB\u6570</span>
          <strong>${a.length}<small>\u7A2E</small></strong>
        </div>
        <div class="genre-insight">
          <span>${r(i[0])}</span>
          <strong>${l}<small>%</small></strong>
        </div>
      </div>
    </div>
  `}function O(t){let a=t.filter(o=>o.inRange),c=a.filter(o=>o.value>0),n=a.reduce((o,m)=>o+m.value,0),d=Math.max(0,...a.map(o=>o.value)),i=a[0]?.date,l=a[a.length-1]?.date,e=i&&l?`${$(i)} - ${$(l)}`:"\u2014",s=[],v=new Map;for(let o of a){let m=`${o.date.getFullYear()}-${String(o.date.getMonth()+1).padStart(2,"0")}`;if(!v.has(m)){let g={key:m,date:o.date,cells:[]};v.set(m,g),s.push(g)}v.get(m).cells.push(o)}let S=s.map(o=>{let m=o.cells.reduce((h,q)=>h+q.value,0),g=o.cells.filter(h=>h.value>0).length,I=Math.max(0,...o.cells.map(h=>h.value)),k=[...o.cells];for(;k.length<31;)k.push(null);let R=k.map(h=>h?`
      <span class="heatmap-day ${H(h.value)}" title="${h.iso}: ${h.value}\u66F2">
        <span>${h.date.getDate()}</span>
      </span>
    `:'<span class="heatmap-day is-empty" aria-hidden="true"></span>').join("");return`
      <section class="heatmap-month-card" aria-label="${$(o.date)} ${m}\u66F2 ${g}\u65E5\u914D\u4FE1">
        <div class="heatmap-month-head">
          <span>${o.date.getMonth()+1}\u6708</span>
          <strong>${m}</strong>
        </div>
        <div class="heatmap-month-meta">
          <span>\u914D\u4FE1 ${g}\u65E5</span>
          <span>\u6700\u591A ${I}\u66F2</span>
        </div>
        <div class="heatmap-days" aria-hidden="true">${R}</div>
      </section>
    `}).join("");return`
    <div class="heatmap-summary">
      <div><span>\u8868\u793A\u671F\u9593</span><strong>${e}</strong></div>
      <div><span>\u914D\u4FE1\u65E5</span><strong>${c.length}\u65E5</strong></div>
      <div><span>\u6B4C\u5531\u66F2\u6570</span><strong>${n}\u66F2</strong></div>
      <div><span>\u6700\u591A</span><strong>${d}\u66F2/\u65E5</strong></div>
    </div>
    <div class="heatmap-month-grid">${S}</div>
    <div class="heatmap-legend">
      <span>\u65E5\u3054\u3068\u306E\u6B4C\u5531\u66F2\u6570</span>
      <div class="scale">
        <div class="heatmap-cell"></div>
        <div class="heatmap-cell l1"></div>
        <div class="heatmap-cell l2"></div>
        <div class="heatmap-cell l3"></div>
        <div class="heatmap-cell l4"></div>
      </div>
      <span>\u591A\u3044\u307B\u3069\u660E\u308B\u3044</span>
    </div>
  `}export{J as renderDashboard};
