/* 生活方式健康城（示例）· 首页三个预览版共用的数据和外框  —  院后健康 Yuanhou
   Shared data + page frame for the three front-page preview versions (A 3D / B 2D map / C person-centred).
   Preview only: does not change the live site. Sample data only. No keys. */
(function () {
  var T = /\/test\/previews\//.test(location.pathname) ? "../" : "test/";   /* test/previews/ -> test/ ; site root -> test/ */
  var LOGIN = T + "index.html?next=home";
  function soon(p) { return T + "soon.html?p=" + p; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var D = {
    orgs: [
      { k: "hospital", ic: "🏥", t: "医院", s: "看病、检查。出院后的事可以带回社区。诊所和医院都保留。", href: soon("hospital") },
      { k: "clinic", ic: "🩺", t: "诊所", s: "家门口的医生：复诊、就医协助，并做风险研判。", href: soon("clinic") },
      { k: "lry", ic: "🏡", t: "养老院", s: "院后健康 · 养老院版（示例，可进入）", href: T + "laorenyuan/index.html" },
      { k: "xiaoyuan", ic: "🌿", t: "社区养老小院", map: "小院", s: "服务可以在小院做，也可以在本人家里做，不必搬进来。", href: T + "xiaoyuan/index.html#home" }
    ],
    center: { k: "center", ic: "🌼", t: "生活方式中心", s: "这一扇门连到七根支柱：六根标准支柱，加上认知·脑健康。", href: T + "xiaoyuan/index.html#lifestyle" },
    pil: [
      { k: "sleep", ic: "🌙", t: "睡眠", full: "规律作息", c: "#8b8df0" },
      { k: "food", ic: "🥗", t: "营养", full: "多样均衡", c: "#e8b923" },
      { k: "move", ic: "🚶", t: "运动", full: "选适合自己的活动", c: "#2fbf8a" },
      { k: "stress", ic: "🧘", t: "减压", full: "学会放松、需要时找人帮忙", c: "#b57be0" },
      { k: "connect", ic: "🤝", t: "联结", full: "常和家人朋友联系", c: "#f08a4b" },
      { k: "avoid", ic: "🚭", t: "远离有害", full: "不吸烟、少喝酒、避开有害暴露", c: "#e2606b" }
    ],
    home: { k: "home", ic: "🏠", t: "我的家", s: "你是主人。家里的房间连在一起，叫家脉。登录后进入。", href: LOGIN },
    station: { k: "station", ic: "🚩", t: "健康驿站", s: "社区健康教育、健康指导、居家养老协调、就医协助。不做诊疗。", href: T + "xiaoyuan/index.html#m/station" },
    seventh: { k: "cognition", ic: "🧠", t: "认知·脑健康", full: "健脑活动。脑食物在营养里。", c: "#3d7a9a", href: T + "xiaoyuan/index.html#m/cognition" },
    rooms: [["health", "❤️", "健康"], ["life", "🌱", "生活方式"], ["family", "👪", "家人"], ["ledger", "📒", "账本"], ["affairs", "🗂️", "事务"]],
    loop: ["评估", "和顾问一起定目标", "与团队制定行动计划", "记录与陪伴", "顾问反馈 / 医生与团队审阅", "再评估"],
    team: [
      { k: "lifedoc", ic: "🩺", t: "生活方式医生", s: "已开通（示例）· 生活方式中心。职责是医学安全把关，不代替医院和诊所医生诊疗。联系或预约：规划中。", href: soon("role-lifedoc"), c: "#2f9e83" },
      { k: "doctor", ic: "👩‍⚕️", t: "诊所和医院的医生", s: "已开通（示例）· 诊所 / 医院。职责是诊疗和风险研判，和生活方式医生的安全把关分开。联系或预约：规划中。", href: soon("role-doctor"), c: "#8a63d2" },
      { k: "coach", ic: "💬", t: "顾问 · 健康管理师", s: "已开通（示例）· 生活方式中心。陪你定目标，做记录和复评。联系或预约：规划中。", href: soon("role-coach"), c: "#e08a3c" },
      { k: "nurse", ic: "💊", t: "护士", s: "已开通（示例）· 养老院。核对体征、用药和记录。不和护工并成一个岗位。", href: soon("role-nurse"), c: "#4a90d9" },
      { k: "aide", ic: "👤", t: "护工", s: "已开通（示例）· 养老院。按照护计划做事，当场记下。不承担护士的核对工作。", href: soon("role-aide"), c: "#3d7a6a" },
      { k: "family", ic: "👪", t: "家人", s: "已开通（示例）· 我的家。家人参与可以支持目标执行。谁能看什么，要单独授权，这一项规划中。", href: soon("role-family"), c: "#e0607e" },
      { k: "pharmacist", ic: "🧪", t: "药师", out: true, s: "外圈外部伙伴，不设平台岗位。机构里发药多由护士做。不放真名、照片和电话。", href: T + "xiaoyuan/index.html#m/partners", c: "#7a8a99" },
      { k: "sleeper", ic: "🌙", t: "睡眠管理师", plan: true, s: "等资质、权限和操作卡定了再开通。不放真名、照片和电话。", href: soon("role-sleep"), c: "#8b8df0" },
      { k: "trainer", ic: "🚶", t: "训练教练", plan: true, s: "等资质、权限和操作卡定了再开通。不放真名、照片和电话。", href: soon("role-trainer"), c: "#2fbf8a" }
    ]
  };
  var ROOM_PAGE = { health: "framework", life: "lifestyle", family: "family", ledger: "m/ledger", affairs: "visit" };
  var PILLAR_PAGE = { sleep: "sleep", food: "nutrition", move: "move", stress: "stress", connect: "connect", avoid: "avoid" };
  D.rooms = D.rooms.map(function (r) { return { k: r[0], ic: r[1], t: r[2], href: T + "xiaoyuan/index.html#" + (ROOM_PAGE[r[0]] || "home") }; });
  D.pil.forEach(function (p) { p.href = T + "xiaoyuan/index.html#m/" + (PILLAR_PAGE[p.k] || p.k); });
  /* every destination, key -> href. The tests read this too. */
  var DEST = {};
  D.orgs.concat([D.center, D.home, D.station, D.seventh], D.pil, D.rooms, D.team).forEach(function (x) { if (x) DEST[x.k] = x.href; });
  D.dest = DEST;

  var VERS = [["A", "front-A.html", "3D 城市"], ["B", "front-B.html", "动画地图"], ["C", "front-C.html", "以人为中心"]];
  var css = ".yhf{font-family:system-ui,'PingFang SC','Noto Sans CJK SC','Microsoft YaHei',sans-serif;max-width:1040px;margin:0 auto;padding:10px 14px 28px;color:#123b3a;line-height:1.6}"
    + "body{margin:0;background:#eef7f3}.yhf *{box-sizing:border-box}"
    + ".yhf-pre{background:#fff3c4;border:2px solid #f2b84b;border-radius:14px;padding:.5rem .8rem;font-size:1.02rem;margin:0 0 .6rem}.yhf-pre small{display:block;color:#6b5200;font-size:.9rem}"
    + ".yhf-brand{margin:0;font-size:1.05rem;color:#2f7a6a;font-weight:700}.yhf-title{margin:.1rem 0 .3rem;font-size:1.9rem;line-height:1.3}"
    + ".yhf-tag{font-size:.9rem;background:#ffe9a8;border-radius:8px;padding:.1rem .5rem;vertical-align:middle;margin-left:.3rem}"
    + ".yhf-ver{display:inline-block;background:#123b3a;color:#fff;border-radius:10px;padding:.15rem .7rem;font-size:1rem;font-weight:800;margin-bottom:.3rem}"
    + ".yhf-one{font-size:1.15rem;margin:.2rem 0 .7rem}.yhf-login{display:block;text-align:center;margin:.3rem 0 .5rem;min-height:52px;line-height:52px;border-radius:16px;background:#e08a3c;color:#fff;font-size:1.25rem;font-weight:800;text-decoration:none;box-shadow:0 3px 10px rgba(122,62,0,.25)}.yhf-login:focus,.yhf-login:hover{background:#c9731f;outline:3px solid #f2a900}"
    + ".yhf-legend{display:flex;flex-wrap:wrap;gap:.4rem .9rem;font-size:1.05rem;margin:.6rem 0}.yhf-legend span{display:inline-flex;align-items:center;gap:.4rem}.yhf-legend i{display:inline-block;width:30px;height:0;border-top:6px dotted;border-radius:3px}"
    + ".yhf-sec{font-size:1.1rem;margin:.8rem 0;line-height:2.1}.yhf-sec b{margin-right:.3rem}"
    + ".yhf-sec span,.yhf-sec a{display:inline-block;background:#fff;border:2px solid #cfe7df;border-radius:14px;padding:.1rem .7rem;margin:.15rem .2rem;line-height:1.7;color:#123b3a;text-decoration:none}"
    + ".yhf-sec i{font-style:normal;color:#e08a3c;font-weight:800}"
    + ".yhf-list{font-size:1.2rem;background:#fff;border-radius:16px;padding:.6rem 1rem;border:2px solid #cfe7df;margin-top:.8rem}.yhf-list summary{font-weight:800;cursor:pointer;min-height:44px;line-height:44px}"
    + ".yhf-list h3{font-size:1.05rem;color:#2f7a6a;margin:.8rem 0 .1rem}.yhf-list ul{list-style:none;padding:0;margin:0}.yhf-list li{margin:.2rem 0;line-height:1.7}"
    + ".yhf-list a{font-weight:800;color:#0f5f50;display:inline-block;min-height:44px;line-height:44px;padding:0 .3rem}.yhf-list span{color:#3b5b55;font-size:1.02rem}"
    + ".yhf-nav{display:flex;flex-wrap:wrap;gap:.5rem;margin:1rem 0 .4rem}.yhf-nav a{display:inline-block;min-height:48px;line-height:48px;padding:0 1.1rem;border-radius:14px;background:#fff;color:#0f5f50;border:2px solid #2f9e83;font-weight:800;text-decoration:none;font-size:1.05rem}"
    + ".yhf-nav a.on{background:#2f9e83;color:#fff}.yhf-note{font-size:1rem;color:#4a5f5a;margin-top:.8rem}"
    + ".yhf-stage{position:relative;margin:.4rem 0}.yhf-tip{margin:.5rem auto 0;background:rgba(18,59,58,.92);color:#fff;font-size:1.05rem;padding:.45rem .9rem;border-radius:12px;max-width:96%;text-align:center}"
    + "@media (max-width:600px){.yhf-title{font-size:1.55rem}.yhf-one{font-size:1.08rem}.yhf{padding:8px 10px 24px}}";

  function list() {
    function li(x) { return '<li><a data-list="' + x.k + '" href="' + x.href + '">' + x.ic + " " + x.t + "</a> <span>" + (x.s || "") + "</span></li>"; }
    var h = "<h3>陪着你的人</h3><ul>" + D.team.map(li).join("") + "</ul>";
    h += "<h3>机构线</h3><ul>" + D.orgs.map(li).join("") + li(D.center) + "</ul>";
    h += "<h3>生活方式支柱（从生活方式中心这一扇门进去）</h3><ul>" + D.pil.map(function (p) { return '<li><a data-list="' + p.k + '" href="' + p.href + '">' + p.ic + " " + p.full + "</a></li>"; }).join("") + (D.seventh ? '<li><a data-list="' + D.seventh.k + '" href="' + D.seventh.href + '">' + D.seventh.ic + " " + D.seventh.t + " · " + D.seventh.full + "</a> <span>第七支柱，和六根支柱互链。</span></li>" : "") + "</ul>";
    h += "<h3>居家线（我的家 · 家脉，和健康驿站）</h3><ul>" + li(D.home) + (D.station ? li(D.station) : "") + D.rooms.map(function (r) { return '<li><a data-list="' + r.k + '" href="' + r.href + '">' + r.ic + " " + r.t + "</a></li>"; }).join("") + "</ul>";
    return h;
  }

  /* mount(ver, name, one): writes the frame into #app, returns the stage element */
  function mount(ver, name, one, opt) {
    opt = opt || {};
    if (!document.getElementById("yhf-css")) { var s = document.createElement("style"); s.id = "yhf-css"; s.textContent = css; document.head.appendChild(s); }
    var app = document.getElementById("app");
    app.className = "yhf";
    var nav = '<div class="yhf-nav">' + VERS.map(function (v) { return '<a data-nav="' + v[0] + '" class="' + (v[0] === ver ? "on" : "") + '" href="' + v[1] + '">' + v[0] + " · " + v[2] + "</a>"; }).join("")
      + '<a data-nav="chooser" href="index.html">回到选择页</a><a data-nav="home" href="../../index.html">回首页</a></div>';
    var h = '<p class="yhf-pre">预览版，给大家挑选；不会改变网站。<small>Preview for the group to choose from — it does not change the live site.</small></p>'
      + '<p class="yhf-brand">院后健康 · Yuanhou</p><h1 class="yhf-title">生活方式健康城 <span class="yhf-tag">示例</span></h1>'
      + '<span class="yhf-ver">版本 ' + ver + ' · ' + name + '</span>'
      + '<a class="yhf-login" data-nav="login" href="' + LOGIN + '">🔑 登录，进入我的家</a>'
      + '<p class="yhf-one">医生给建议，顾问做咨询，照护团队和家人一起陪着。' + one + '</p><div class="yhf-stage" id="yhf-stage"></div>';
    if (opt.legend !== false) {
      h += '<div class="yhf-legend" aria-label="线条说明"><span><i style="border-color:#f2a900"></i>生活方式服务和建议</span><span><i style="border-color:#17a2b8"></i>结果送回我的家</span><span><i style="border-color:#8a63d2"></i>就医协助和医生审阅</span></div>';
    }
    h += '<div class="yhf-sec"><b>一个循环：</b>' + D.loop.map(function (x) { return "<span>" + x + "</span>"; }).join("<i>›</i>") + "</div>"
      + '<div class="yhf-sec"><b>三种用法：</b><span>✍️ 自己记</span><span>🧑‍⚕️ 顾问陪</span><span>👩‍⚕️ 医生审阅</span></div>'
      + '<details class="yhf-list" open><summary>大字列表（点这里也能进去）</summary>' + list() + "</details>"
      + '<p class="yhf-note">说明：全部是示例数据。每条建议都写明是谁给的、是否已审阅；网站不是 24 小时有人看护，医生的建议由医生本人给出并签名。</p>'
      + nav;
    app.innerHTML = h;
    return document.getElementById("yhf-stage");
  }
  window.YHF = { D: D, esc: esc, mount: mount, reduced: function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }, still: function () { return /[?&]still=1/.test(location.search); } };
})();
