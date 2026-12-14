/* 生活方式健康城（示例）· 首页动态城市图  —  院后健康 Yuanhou
   Front-page interactive city map (step 1 front page, from combined draft v4).
   Plain SVG + CSS animation, no libraries. Every icon is a real link. Sample only (示例). */
(function () {
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var PATHS = {
    "🏠": '<path d="M3 11.2 12 3.5 21 11.2V21H14v-6h-4v6H3z"/>',
    "🏡": '<path d="M3 11.2 12 3.5 21 11.2V21H14v-6h-4v6H3z"/><path d="M16 3.5h2.2V8" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    "🌆": '<path d="M2 19.5h20V21H2zM3.2 19.5V9.2h4.2v10.3H3.2zm5.2 0V4.2h5.6v15.3H8.4zm6.6 0V8.2h5v11.3h-5z"/>',
    "✍️": '<path d="M3 17.5 14.6 5.9l3.5 3.5L6.5 21H3z"/>',
    "👪": '<path d="M12 19.6 5.2 12.9a3.7 3.7 0 0 1 5.2-5.3L12 9.2l1.6-1.6a3.7 3.7 0 0 1 5.2 5.3z"/>',
    "🩺": '<path d="M8 3.2v6.2a4 4 0 0 0 8 0V3.2h-1.7v6.2a2.3 2.3 0 0 1-4.6 0V3.2z"/>',
    "💬": '<path d="M5 5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H10l-4.2 3.2V16H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
    "🌙": '<path d="M14.5 3.2a7.2 7.2 0 1 0 6.2 10.6 6.2 6.2 0 0 1-6.2-10.6z"/>',
    "🥗": '<path d="M5 14c0 4 3.1 6.5 7 6.5s7-2.5 7-6.5H5z"/>',
    "🚶": '<circle cx="13" cy="4.2" r="2"/><path d="M8 21l2.2-6.2 2.2 2.2 1.6 4"/>',
    "🧘": '<circle cx="12" cy="5" r="2"/><path d="M4.5 15.5c2.2-1.2 4.4-1.6 7.5-1.6s5.3.4 7.5 1.6"/>',
    "🤝": '<path d="M8 12.5 4.5 9.8 6 8.2 9.2 11l1.2-1.2 2.2 2.2-2.6 2.6a2 2 0 0 1-2.8 0z"/>',
    "🚭": '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 17 17 7" fill="none" stroke="currentColor" stroke-width="2"/>',
    "❤️": '<path d="M12 19.2 5.2 12.6a3.6 3.6 0 0 1 5.1-5.1L12 9.2l1.7-1.7a3.6 3.6 0 0 1 5.1 5.1z"/>',
    "🌱": '<path d="M12 20V11"/><path d="M12 14c-3.2-.2-5-2.2-5.2-5.2C10 9 12 11 12 14z"/>',
    "📒": '<path d="M6 4h12v16H6z"/>',
    "🗂️": '<path d="M3 7.5h7l2 2H21V19H3z"/>',
    "🏥": '<path fill-rule="evenodd" d="M4 20V9.2L12 3.5 20 9.2V20H4zm7-8.2h2V14h2v2h-2v2h-2v-2H9v-2h2z"/>',
    "🌿": '<path d="M12 20c0-6 1-9 1-9s4 1 5 5c-3 .2-5 1.6-6 4z"/>',
    "🌼": '<circle cx="12" cy="12" r="2.4"/><circle cx="12" cy="6.2" r="2.3"/><circle cx="12" cy="17.8" r="2.3"/><circle cx="6.2" cy="12" r="2.3"/><circle cx="17.8" cy="12" r="2.3"/>',
    "🚩": '<path d="M5.5 3h1.8v18H5.5z"/><path d="M7.5 4.2H19l-2.5 3.4 2.5 3.4H7.5z"/>',
    "👩‍⚕️": '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
    "🧑‍⚕️": '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>'
  };
  function glyph(em, x, y, size, color) {
    var p = PATHS[em]; if (!p) return "";
    var s = size / 24;
    return '<g fill="' + color + '" stroke="' + color + '" transform="translate(' + (x - size / 2) + " " + (y - size / 2) + ") scale(" + s + ')">' + p + "</g>";
  }
  function ico(em) {
    var p = PATHS[em]; if (!p) return "";
    return '<svg class="yhc-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + "</svg>";
  }
  function render(el, base) {
    base = base || "";
    var T = base + "test/";
    var LOGIN = T + "index.html?next=home";
    var soon = function (p) { return T + "soon.html?p=" + p; };
    var INST = [
      { k: "hospital", ic: "🏥", t: "医院", s: "看病、检查、出院后交回社区", x: 170, y: 140, href: soon("hospital") },
      { k: "clinic", ic: "🩺", t: "诊所", s: "家门口的医生，复诊和就医协助", x: 830, y: 140, href: soon("clinic") },
      { k: "lry", ic: "🏡", t: "养老院", s: "院后健康 · 养老院版（示例，可进入）", x: 170, y: 500, href: T + "laorenyuan/" },
      { k: "xiaoyuan", ic: "🌿", t: "小院", list: "社区养老小院", s: "服务可以在小院做，也可以在本人家里做", x: 830, y: 500, href: T + "xiaoyuan/index.html#home" }
    ];
    var PIL = [
      { k: "sleep", ic: "🌙", t: "睡眠", plain: "规律作息" }, { k: "food", ic: "🥗", t: "营养", plain: "多样均衡" }, { k: "move", ic: "🚶", t: "运动", plain: "选适合自己的活动" },
      { k: "stress", ic: "🧘", t: "减压", plain: "学会放松、需要时找人帮忙" }, { k: "connect", ic: "🤝", t: "联结", plain: "常和家人朋友联系" }, { k: "avoid", ic: "🚭", t: "远离有害", plain: "不吸烟、少喝酒、避开有害暴露" }
    ];
    var ROOMS = [["health", "❤️", "健康"], ["life", "🌱", "生活方式"], ["family", "👪", "家人"], ["ledger", "📒", "账本"], ["affairs", "🗂️", "事务"]];
    var cx = 500, cy = 320, h = "";
    h += '<div class="yhc-head"><p class="yhc-brand">院后健康 · Yuanhou</p><h2 class="yhc-title">生活方式健康城 <span class="yhc-tag">示例</span></h2>'
      + '<p class="yhc-one">医生给建议，顾问做咨询，照护团队和家人一起陪着。不替代医院、不停你的药、不承诺治好。「我的家」是你自己的，你是主人。家里的房间连在一起，叫家脉。</p></div>';
    h += '<div class="yhc-mapwrap"><svg class="yhc-map" viewBox="0 0 1000 830" role="img" aria-label="服务关系图，示意、非实时：医院、诊所、养老院、小院连到中间的生活方式中心，下面是我的家">';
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
      var a = (i / 6) * Math.PI * 2 - Math.PI / 2, px = cx + Math.cos(a) * 112, py = cy + Math.sin(a) * 112;
      h += '<a class="yhc-node yhc-pil" href="' + (T + "xiaoyuan/index.html#m/" + ({ sleep: "sleep", food: "nutrition", move: "move", stress: "stress", connect: "connect", avoid: "avoid" }[p.k] || p.k)) + '" aria-label="' + p.t + "：" + p.plain + '"><title>' + p.t + " · " + p.plain + '</title>'
        + '<ellipse cx="' + px + '" cy="' + py + '" rx="50" ry="42" class="yhc-petal" transform="rotate(' + (i * 60) + ' ' + px + ' ' + py + ')"/>'
        + glyph(p.ic, px, py - 8, 26, "#6b4a00") + '<text x="' + px + '" y="' + (py + 22) + '" class="yhc-pl"' + (p.t.length > 4 ? ' style="font-size:15px"' : '') + '>' + p.t + '</text></a>';
    });
    h += '<a class="yhc-node" href="' + T + 'xiaoyuan/index.html#lifestyle" aria-label="生活方式中心"><title>生活方式中心 · 这一扇门连到七根支柱</title><circle cx="' + cx + '" cy="' + cy + '" r="56" class="yhc-core"/>'
      + '<text x="' + cx + '" y="' + (cy - 6) + '" class="yhc-ct">生活方式</text><text x="' + cx + '" y="' + (cy + 22) + '" class="yhc-ct">中心</text></a>';
    /* institutions: big icons */
    INST.forEach(function (n) {
      h += '<a class="yhc-node yhc-inst" href="' + n.href + '" aria-label="' + n.t + '：' + n.s + '"><title>' + n.t + ' · ' + n.s + '</title>'
        + '<circle cx="' + n.x + '" cy="' + n.y + '" r="78" class="yhc-ring"/><circle cx="' + n.x + '" cy="' + n.y + '" r="66" class="yhc-ib"/>'
        + glyph(n.ic, n.x, n.y - 2, 46, "#0f5f50")
        + '<text x="' + n.x + '" y="' + (n.y + 108) + '" class="yhc-it">' + n.t + '</text></a>';
    });
    /* my home with five rooms */
    h += '<a class="yhc-node yhc-home" href="' + LOGIN + '" aria-label="我的家：登录后进入自己的首页"><title>我的家 · 登录后进入自己的首页</title>'
      + '<rect x="330" y="600" width="340" height="100" rx="22" class="yhc-hb"/>' + glyph("🏠", 430, 642, 32, "#e08a3c") + '<text x="530" y="648" class="yhc-it">我的家</text>'
      + '<text x="500" y="680" class="yhc-hs">五间房 · 点房间进入</text></a>';
    ROOMS.forEach(function (r, i) {
      var px = 180 + i * 160, py = 770;
      h += '<path class="yhc-line" d="M500 700 L' + px + ' ' + (py - 46) + '" style="stroke-width:4"/>';
      h += '<a class="yhc-node yhc-room" href="' + soon("room-" + r[0]) + '" aria-label="我的家 · ' + r[2] + '"><title>我的家 · ' + r[2] + '</title>'
        + '<circle cx="' + px + '" cy="' + py + '" r="50" class="yhc-rb"/>' + glyph(r[1], px, py - 10, 26, "#e08a3c")
        + '<text x="' + px + '" y="' + (py + 26) + '" class="yhc-rl">' + r[2] + '</text></a>';
    });
    h += '</svg><div class="yhc-tip" aria-live="polite">点任何一个图标就能进去 · 都是示例</div></div>';
    /* fifth room (事务) + loop + three ways, large text */
    h += '<div class="yhc-rooms">我的家五间房：' + ROOMS.map(function (r) { return '<a href="' + soon("room-" + r[0]) + '">' + ico(r[1]) + " " + r[2] + "</a>"; }).join("") + '</div>';
    h += '<div class="yhc-rooms">居家线还有：<a href="' + T + 'xiaoyuan/index.html#m/station">' + ico("🚩") + " 健康驿站</a>（社区健康教育、健康指导、居家养老协调、就医协助，不做诊疗） · <a href=\"" + T + "xiaoyuan/index.html#m/cognition\">认知·脑健康</a></div>";
    h += '<div class="yhc-loop"><b>一个循环：</b>' + ["评估", "和顾问一起定目标", "与团队制定行动计划", "记录与陪伴", "顾问反馈 / 医生与团队审阅", "再评估"].map(function (s) { return "<span>" + s + "</span>"; }).join("<i>→</i>") + "</div>";
    h += '<div class="yhc-ways"><b>三种用法：</b><span>' + ico("✍️") + " 自己记</span><span>" + ico("🧑‍⚕️") + " 顾问陪</span><span>" + ico("👩‍⚕️") + " 医生审阅</span></div>";
    h += '<details class="yhc-list" open><summary>大字列表（点这里也能进去）</summary><ul>'
      + INST.map(function (n) { return '<li><a href="' + n.href + '">' + ico(n.ic) + " " + (n.list || n.t) + "</a> <span>" + n.s + "</span></li>"; }).join("")
      + '<li><a href="' + T + 'xiaoyuan/index.html#m/station">' + ico("🚩") + " 健康驿站</a> <span>居家线。不做诊疗。</span></li>"
      + '<li><a href="' + T + 'xiaoyuan/index.html#lifestyle">' + ico("🌼") + ' 生活方式中心</a> <span>' + PIL.map(function (p) { return '<a href="' + T + "xiaoyuan/index.html#m/" + ({ sleep: "sleep", food: "nutrition", move: "move", stress: "stress", connect: "connect", avoid: "avoid" }[p.k] || p.k) + '">' + ico(p.ic) + p.t + " · " + p.plain + "</a>"; }).join(" ") + ' <a href="' + T + 'xiaoyuan/index.html#m/cognition">认知·脑健康</a></span></li>'
      + '<li><a href="' + LOGIN + '">' + ico("🏠") + " 我的家</a> <span>你是主人。登录后进入。</span></li></ul></details>";
    h += '<p class="yhc-note">说明：全部是示例数据。每条建议都写明是谁给的、是否已审阅；网站不是 24 小时有人看护，医生的建议由医生本人给出并签名。上面这张图是示意、非实时。</p>';
    h += '<p class="yhc-note"><a href="' + (base ? "internal.html" : "test/internal.html") + '">内部入口：以前的首页</a></p>';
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
    + ".yhc-list li{margin:.5rem 0;line-height:1.8}.yhc-list a{font-weight:800;color:#0f5f50;display:inline-block;min-height:44px;line-height:44px;padding:0 .3rem}.yhc-list span{color:#3b5b55}.yhc-note{font-size:1rem;color:#4a5f5a;line-height:1.6}.yhc-note a{color:#0f5f50;font-weight:800}.yhc{overflow-x:hidden}.yhc-ico{width:1.15em;height:1.15em;vertical-align:-.2em;display:inline-block}.yhc-ico path:not([fill='none']),.yhc-ico circle:not([fill='none']){fill:currentColor}.yhc-ico [stroke]{stroke:currentColor}.yhc-loop span{max-width:100%;box-sizing:border-box}"
    + "@media (prefers-reduced-motion:reduce){.yhc-flow,.yhc-halo,.yhc-ring,.yhc-hb{animation:none}}@media (max-width:600px){.yhc-title{font-size:1.55rem}.yhc-one{font-size:1.08rem}}";
  function boot() {
    if (!document.getElementById("yhc-css")) { var s = document.createElement("style"); s.id = "yhc-css"; s.textContent = css; document.head.appendChild(s); }
  }
  window.YHCity = { render: function (el, base) { boot(); el.classList.add("yhc"); render(el, base); } };
})();
