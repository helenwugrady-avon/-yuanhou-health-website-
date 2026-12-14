/* 生活方式健康城（示例）· 首页动态城市图  —  院后健康 Yuanhou
   Front-page interactive city map (step 1 front page, from combined draft v4).
   Plain SVG + CSS animation, no libraries. Every icon is a real link. Sample only (示例). */
(function () {
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function render(el, base) {
    base = base || "";
    var T = base + "test/";
    var LOGIN = T + "index.html?next=home";
    var soon = function (p) { return T + "soon.html?p=" + p; };
    var INST = [
      { k: "hospital", ic: "🏥", t: "医院", s: "看病、检查、出院后交回社区", x: 170, y: 140, href: soon("hospital"), line: "org" },
      { k: "clinic", ic: "🚩", t: "健康驿站", s: "居家养老的服务枢纽，非医疗。和我的家在一条线上，上门服务。", x: 830, y: 140, href: T + "yizhan/index.html", line: "home" },
      { k: "lry", ic: "🏡", t: "养老院", s: "院后健康 · 养老院版（示例，可进入）", x: 170, y: 500, href: T + "laorenyuan/", line: "org" },
      { k: "xiaoyuan", ic: "🌿", t: "社区养老小院", s: "服务可以在社区养老小院做，也可以在本人家里做，不必搬进来。", x: 830, y: 500, href: T + "pc/index.html#/h/INS-0003", line: "org" }
    ];
    var PIL = [
      { k: "sleep", ic: "🌙", t: "睡眠" }, { k: "food", ic: "🥗", t: "营养" }, { k: "move", ic: "🚶", t: "运动" },
      { k: "stress", ic: "🧘", t: "减压" }, { k: "connect", ic: "🤝", t: "联结" }, { k: "avoid", ic: "🚭", t: "远离有害" },
      { k: "cognition", ic: "🧠", t: "认知·脑健康" }
    ];
    var ROOMS = [["health", "❤️", "健康"], ["life", "🌱", "生活方式"], ["family", "👪", "家人"], ["ledger", "📒", "账本"], ["affairs", "🗂️", "事务"]];
    var cx = 500, cy = 320, h = "";
    h += '<div class="yhc-head"><p class="yhc-brand">院后健康 · Yuanhou</p><h2 class="yhc-title">生活方式健康城 <span class="yhc-tag">示例</span></h2>'
      + '<p class="yhc-one">医生给建议，顾问做咨询，照护团队和家人一起陪着。生活方式医学是核心；人和家庭是自己家和自己数据的主人。网站只做三件事：<b>记录、提醒、把建议带回家</b>。</p></div>';
    h += '<div class="yhc-mapwrap"><svg class="yhc-map" viewBox="0 0 1000 830" role="img" aria-label="生活方式健康城示例地图：医院、健康驿站、养老院、社区养老小院连到中间的生活方式中心，下面是我的家">';
    h += '<defs><radialGradient id="yhcGlow"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#ffd36b" stop-opacity=".85"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>'
      + '<linearGradient id="yhcGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f6f1"/><stop offset="1" stop-color="#d4ece4"/></linearGradient></defs>';
    h += '<rect x="0" y="0" width="1000" height="830" rx="28" fill="url(#yhcGround)"/>';
    /* streets */
    h += '<path d="M0 320 H1000 M500 0 V830" stroke="#c7e2d8" stroke-width="26" fill="none"/>';
    /* flowing light lines institutions → center, home → center */
    INST.forEach(function (n, i) {
      var d = "M" + n.x + " " + n.y + " Q " + ((n.x + cx) / 2) + " " + (i < 2 ? n.y + 90 : n.y - 90) + " " + cx + " " + cy;
      h += '<path class="yhc-line" d="' + d + '"/><path class="yhc-flow" style="animation-delay:' + (i * 0.6) + 's" d="' + d + '"/>';
    });
    h += '<path class="yhc-line" d="M500 600 L500 ' + (cy + 70) + '"/><path class="yhc-flow" style="animation-delay:1.2s" d="M500 600 L500 ' + (cy + 70) + '"/>';
    /* center flower with pillars */
    h += '<circle class="yhc-halo" cx="' + cx + '" cy="' + cy + '" r="150" fill="url(#yhcGlow)"/>';
    PIL.forEach(function (p, i) {
      var a = (i / PIL.length) * Math.PI * 2 - Math.PI / 2, px = cx + Math.cos(a) * 130, py = cy + Math.sin(a) * 130;
      h += '<a class="yhc-node yhc-pil" href="' + soon("pillar-" + p.k) + '" aria-label="' + p.t + '（生活方式支柱）"><title>' + p.t + ' · 生活方式支柱（点进去看）</title>'
        + '<ellipse cx="' + px + '" cy="' + py + '" rx="40" ry="32" class="yhc-petal" transform="rotate(' + (i * (360 / PIL.length)) + ' ' + px + ' ' + py + ')"/>'
        + '<text x="' + px + '" y="' + (py - 4) + '" class="yhc-ic" font-size="22">' + p.ic + '</text><text x="' + px + '" y="' + (py + 18) + '" class="yhc-pl"' + (p.t.length > 3 ? ' style="font-size:12px"' : '') + '>' + p.t + '</text></a>';
    });
    h += '<a class="yhc-node" href="' + soon("center") + '" aria-label="生活方式中心"><title>生活方式中心 · 六根支柱都在这里</title><circle cx="' + cx + '" cy="' + cy + '" r="56" class="yhc-core"/>'
      + '<text x="' + cx + '" y="' + (cy - 6) + '" class="yhc-ct">生活方式</text><text x="' + cx + '" y="' + (cy + 22) + '" class="yhc-ct">中心</text></a>';
    /* institutions: big icons */
    INST.forEach(function (n) {
      h += '<a class="yhc-node yhc-inst" href="' + n.href + '" aria-label="' + n.t + '：' + n.s + '"><title>' + n.t + ' · ' + n.s + '</title>'
        + '<circle cx="' + n.x + '" cy="' + n.y + '" r="78" class="yhc-ring"/><circle cx="' + n.x + '" cy="' + n.y + '" r="66" class="yhc-ib"/>'
        + '<text x="' + n.x + '" y="' + (n.y + 4) + '" class="yhc-ic" font-size="52">' + n.ic + '</text>'
        + '<text x="' + n.x + '" y="' + (n.y + 108) + '" class="yhc-it"' + (n.t.length > 4 ? ' style="font-size:22px"' : '') + '>' + n.t + '</text></a>';
    });
    /* my home with five rooms */
    h += '<a class="yhc-node yhc-home" href="' + LOGIN + '" aria-label="我的家：登录后进入自己的首页"><title>我的家 · 登录后进入自己的首页</title>'
      + '<rect x="330" y="600" width="340" height="100" rx="22" class="yhc-hb"/><text x="500" y="646" class="yhc-it">🏠 我的家</text>'
      + '<text x="500" y="680" class="yhc-hs">五间房 · 点房间进入</text></a>';
    ROOMS.forEach(function (r, i) {
      var px = 180 + i * 160, py = 770;
      h += '<path class="yhc-line" d="M500 700 L' + px + ' ' + (py - 46) + '" style="stroke-width:4"/>';
      h += '<a class="yhc-node yhc-room" href="' + LOGIN + '&room=' + r[0] + '" aria-label="我的家 · ' + r[2] + '（登录后进入）"><title>我的家 · ' + r[2] + '（登录后进入）</title>'
        + '<circle cx="' + px + '" cy="' + py + '" r="50" class="yhc-rb"/><text x="' + px + '" y="' + (py - 6) + '" class="yhc-ic" font-size="28">' + r[1] + '</text>'
        + '<text x="' + px + '" y="' + (py + 26) + '" class="yhc-rl">' + r[2] + '</text></a>';
    });
    h += '</svg><div class="yhc-tip" aria-live="polite">点任何一个图标就能进去 · 都是示例</div></div>';
    /* fifth room (事务) + loop + three ways, large text */
    h += '<div class="yhc-rooms">我的家五间房：' + ROOMS.map(function (r) { return '<a href="' + LOGIN + '&room=' + r[0] + '">' + r[1] + ' ' + r[2] + '</a>'; }).join("") + '</div>';
    h += '<div class="yhc-loop"><b>一个循环：</b>' + ["评估", "和顾问一起定目标", "行动计划", "记录", "顾问反馈 / 医生审阅", "再评估"].map(function (s) { return "<span>" + s + "</span>"; }).join("<i>→</i>") + '</div>';
    h += '<div class="yhc-ways"><b>三种用法：</b><span>✍️ 自己记</span><span>🧑‍⚕️ 顾问陪</span><span>👩‍⚕️ 医生审阅</span></div>';
    var orgLine = INST.filter(function (n) { return n.line === "org"; });
    var homeLine = INST.filter(function (n) { return n.line === "home"; });
    function row(n) { return '<a href="' + n.href + '">' + n.ic + " " + n.t + "</a> "; }
    h += '<details class="yhc-list" open><summary>大字列表（点这里也能进去）</summary><ul>'
      + '<li><b>机构线</b> 医院 · 养老院 · 社区养老小院 ' + orgLine.map(row).join("") + "</li>"
      + '<li><a href="' + soon("center") + '">🌼 生活方式中心</a> <span>' + PIL.map(function (p) { return '<a href="' + soon("pillar-" + p.k) + '">' + p.ic + p.t + "</a>"; }).join(" ") + "</span></li>"
      + '<li><b>居家线</b> 我的家 + 健康驿站 <a href="' + LOGIN + '">🏠 我的家</a> ' + homeLine.map(row).join("") + "<span>登录后进入自己的首页。健康驿站不用登录就能看说明。</span></li></ul></details>";
    h += '<p class="yhc-note">说明：这是测试版，全部是示例数据。每条建议都写明是谁给的、是否已审阅；网站不是 24 小时有人看护，医生的建议由医生本人给出并签名，不会自动生成。不承诺疗效。</p>';
    el.innerHTML = h;
    var tip = el.querySelector(".yhc-tip");
    Array.prototype.forEach.call(el.querySelectorAll(".yhc-node"), function (a) {
      var t = a.getAttribute("aria-label");
      a.addEventListener("mouseenter", function () { tip.textContent = t; });
      a.addEventListener("focus", function () { tip.textContent = t; });
      a.addEventListener("touchstart", function () { tip.textContent = t; }, { passive: true });
    });
  }
  var css = ".yhc{font-family:inherit;max-width:1040px;margin:0 auto;padding:12px 14px 4px;color:#123b3a}"
    + ".yhc-brand{margin:0;font-size:1rem;color:#2f7a6a;font-weight:700}.yhc-title{margin:.1rem 0 .4rem;font-size:1.9rem}.yhc-tag{font-size:.9rem;background:#ffe9a8;border-radius:8px;padding:.1rem .5rem;vertical-align:middle}"
    + ".yhc-one{font-size:1.15rem;line-height:1.6;margin:.2rem 0 .7rem}.yhc-mapwrap{position:relative}.yhc-map{width:100%;height:auto;display:block;border-radius:22px;box-shadow:0 6px 24px rgba(18,59,58,.12)}"
    + ".yhc-line{stroke:#9fd3c3;stroke-width:6;fill:none}.yhc-flow{stroke:#ffbf3f;stroke-width:6;fill:none;stroke-linecap:round;stroke-dasharray:14 46;animation:yhcFlow 2.4s linear infinite}"
    + "@keyframes yhcFlow{to{stroke-dashoffset:-120}}.yhc-halo{animation:yhcPulse 3.2s ease-in-out infinite;transform-origin:500px 320px}@keyframes yhcPulse{0%,100%{opacity:.75;transform:scale(.94)}50%{opacity:1;transform:scale(1.06)}}"
    + ".yhc-petal{fill:#fff3d1;stroke:#f2b84b;stroke-width:3}.yhc-core{fill:#ffcf5a;stroke:#fff;stroke-width:5}.yhc-ct{font-size:24px;font-weight:800;text-anchor:middle;fill:#5a3b00}"
    + ".yhc-ic{text-anchor:middle;dominant-baseline:middle}.yhc-pl{font-size:19px;font-weight:700;text-anchor:middle;fill:#6b4a00}"
    + ".yhc-ring{fill:none;stroke:#2f9e83;stroke-width:4;stroke-dasharray:8 10;animation:yhcSpin 12s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes yhcSpin{to{transform:rotate(360deg)}}"
    + ".yhc-ib{fill:#fff;stroke:#2f9e83;stroke-width:5}.yhc-it{font-size:30px;font-weight:800;text-anchor:middle;fill:#123b3a}.yhc-hs{font-size:19px;text-anchor:middle;fill:#2f6b5e}"
    + ".yhc-hb{fill:#fff;stroke:#e08a3c;stroke-width:5;animation:yhcHome 2.8s ease-in-out infinite}@keyframes yhcHome{50%{stroke:#ffbf3f}}"
    + ".yhc-rb{fill:#fff8ee;stroke:#e08a3c;stroke-width:4}.yhc-rl{font-size:19px;font-weight:700;text-anchor:middle;fill:#7a3e00}"
    + ".yhc-node{cursor:pointer}.yhc-node:hover .yhc-ib,.yhc-node:focus .yhc-ib,.yhc-node:hover .yhc-rb,.yhc-node:hover .yhc-hb,.yhc-node:hover .yhc-petal{filter:drop-shadow(0 0 10px #ffbf3f)}.yhc-node:focus{outline:none}"
    + ".yhc-tip{margin:.5rem auto 0;background:rgba(18,59,58,.9);color:#fff;font-size:1.05rem;padding:.45rem .9rem;border-radius:12px;max-width:96%;text-align:center}"
    + ".yhc-rooms,.yhc-loop,.yhc-ways{font-size:1.1rem;margin:.7rem 0;line-height:2.1}.yhc-rooms a,.yhc-ways span,.yhc-loop span{display:inline-block;background:#fff;border:2px solid #cfe7df;border-radius:14px;padding:.15rem .7rem;margin:.15rem .25rem;color:#123b3a;text-decoration:none;min-height:44px;line-height:2}"
    + ".yhc-loop i{font-style:normal;color:#e08a3c;font-weight:800}.yhc-list{font-size:1.2rem;background:#fff;border-radius:16px;padding:.6rem 1rem;border:2px solid #cfe7df}.yhc-list summary{font-weight:800;cursor:pointer;min-height:44px;line-height:44px}"
    + ".yhc-list li{margin:.5rem 0;line-height:1.8}.yhc-list a{font-weight:800;color:#0f5f50;display:inline-block;min-height:44px;line-height:44px;padding:0 .3rem}.yhc-list span{color:#3b5b55}.yhc-note{font-size:1rem;color:#4a5f5a;line-height:1.6}"
    + "@media (prefers-reduced-motion:reduce){.yhc-flow,.yhc-halo,.yhc-ring,.yhc-hb{animation:none}}@media (max-width:600px){.yhc-title{font-size:1.55rem}.yhc-one{font-size:1.08rem}}";
  function boot() {
    if (!document.getElementById("yhc-css")) { var s = document.createElement("style"); s.id = "yhc-css"; s.textContent = css; document.head.appendChild(s); }
  }
  window.YHCity = { render: function (el, base) { boot(); el.classList.add("yhc"); render(el, base); } };
})();
