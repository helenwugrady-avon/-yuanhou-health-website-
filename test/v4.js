/* v4 backbone. Existing pages read this. It does not add a page or a menu.
   Sample data only. Screener questions and mood scores are not in here. */
(function () {
  "use strict";
  var STORE = "yuanhou-v4-backbone-v1";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function seed() {
    return {
      v: 1,
      person: "方示范",
      place: "home",
      official: { level: "轻度失能（示例）", form: "政府评估表（名称待补）", version: "占位", region: "占位", org: "示例评估机构", date: "2026-11-02" },
      own: {
        lifestyle: "自报作息和饮食。筛查未上线。",
        function: "有示例记录。这里不算分。",
        mood: "自报：这周心情平稳。这不是筛查分，也不是诊断。",
        home: "住在自己家里。示例女儿已授权查看。"
      },
      clinical: "示例：医生记录「血压偏高」（2026-10-01）。全面健康风险以客户自己的医生为准。",
      grades: {
        risk: { level: "黄", sentence: "需要关注。照护上有几件事要留意。", next: "在家里完成这一周的活动。", basis: "示例：居家防跌倒和作息被标成需要关注。复核人：示例康护评估师，2026-11-03。" },
        ability: { level: "L2", sentence: "大部分事情自己能做，有几项需要人帮一下。", next: "能自己做的留给本人。", family: "L2 不和官方失能等级相加。" },
        frailty: { level: "衰弱前期（示例称呼）", sentence: "还能在家里生活。", next: "做适合自己的活动，累了就停。" }
      },
      suggestions: [
        { id: "s1", pillar: "运动", text: "在本人家里，每周三次室内慢走。示例建议，不是自动计分。", status: "待审核", reviewer: "" },
        { id: "s2", pillar: "营养", text: "正餐里安排蔬菜。脑食物不单列。示例建议。", status: "待审核", reviewer: "" }
      ],
      visit: { reason: "示例：血压记录有起伏，建议去本人自己的医生那里看看。这不是平台的诊断。", prep: "带上用药清单（示例）。", went: false, wentDate: "", wentWhere: "", advice: "", nextStep: "", returnWhen: "", closed: false, closeHow: "" },
      links: [],
      messages: [{ from: "示例女儿", text: "今天早餐吃完了。", at: "2026-12-14" }]
    };
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(STORE) || "null");
      if (d && d.v === 1 && d.grades && d.visit) return d;
    } catch (e) { /* sample */ }
    var s = seed();
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e2) { /* private mode */ }
    return s;
  }
  function ready(s) {
    if (!s.stationOrder) s.stationOrder = { item: "E2", name: "定期探访", step: 0 };
    if (!s.stationPicks) {
      s.stationPicks = [{ code: "E2", name: "定期探访", what: "按约定的日子上门看看。", often: "每周一次", who: "生活管家", note: "示例", step: s.stationOrder.step || 0 }];
    }
    if (s.visit && s.visit.wentWhere === "\u793a\u4f8b\u8bca\u6240") s.visit.wentWhere = "示例医院";
    return s;
  }
  var state = ready(load());
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* ignore */ } }

  var six = [
    { t: "评估", d: "把已经分开记下的结果看一遍。" },
    { t: "和顾问一起定目标", d: "顾问和本人、家人一起写一个做得到的目标。" },
    { t: "与团队制定行动计划", d: "不同岗位一起看，再和本人定计划。" },
    { t: "记录与陪伴", d: "当天做了什么，当场记下。" },
    { t: "顾问反馈 / 医生与团队审阅", d: "顾问回看。医生留在明处。" },
    { t: "再评估", d: "看个人目标有什么变化，不只看一个指标。" }
  ];
  var nine = [
    ["1 综合评估", "基线记录", "对外第 1 步"],
    ["2 需求识别", "需求清单", "六步没有单列"],
    ["3 共同制定目标", "个人目标", "对外第 2 步"],
    ["4 个性化服务计划", "行动计划", "对外第 3 步"],
    ["5 资源与责任匹配", "谁做、何时、何地", "六步没有单列"],
    ["6 服务执行", "服务记录", "对外第 4 步"],
    ["7 监测与反馈", "反馈和异常处理", "对外第 5 步"],
    ["8 效果评价", "目标做到哪一步", "对外第 6 步前半"],
    ["9 再评估与调整", "新版本计划", "对外第 6 步后半"]
  ];
  var pillars = [
    { id: "nutrition", num: "01", name: "营养", plain: "多样均衡", note: "脑食物写在这一柱。" },
    { id: "move", num: "02", name: "运动", plain: "选适合自己的活动", note: "健脑运动链到认知，不另做一套课。" },
    { id: "sleep", num: "03", name: "睡眠", plain: "规律作息", note: "和减压互链。" },
    { id: "stress", num: "04", name: "减压", plain: "学会放松，需要时找人帮忙", note: "心理健康内容在这里。不显示题目和分数。" },
    { id: "connect", num: "05", name: "联结", plain: "常和家人朋友联系", note: "亲属在家脉，照护关系另记。" },
    { id: "avoid", num: "06", name: "远离有害", plain: "不吸烟、少喝酒、避开有害暴露", note: "需要医生判断时走就医协助。" },
    { id: "cognition", num: "07c", name: "认知·脑健康", plain: "健脑活动", note: "第七支柱。脑食物不在这里重复。疾病走就医协助。" }
  ];
  var placeholders = {
    "00a_1": "政府规定的评估表（全套）。题目和切点只在有出处并经同意后放进来。",
    "00a_2": "官方等级对应的服务。收费不上对外页面。",
    "00b_1": "生活方式筛查在取得使用许可前不显示题目和计分。",
    "00b_2": "ADL/IADL 和衰弱工具待补。这里不自定切点。",
    "00b_3": "情绪和认知筛查不等于诊断。计分在许可前不显示。",
    "00b_7": "康护风险四色由康护评估师评定。这里的颜色是示例。",
    "00c_1": "诊断、全面健康风险和用药来自客户自己的医生。",
    "00d": "以后要加的小格，不用改 00a、00b、00c。",
    "01_1": "营养资源。脑食物写在营养，并链到认知·脑健康。",
    "01a": "营养下还可以加的小格。",
    "04_1": "减压里的心情科普。不放量表。",
    "07c_1": "认知·脑健康。槽位暂用 07c，日常照护仍是 07。",
    "SV_2": "服务建议须专业人员审核，不是医疗处方。",
    "OUT_2": "就医协助三步。去看了不等于问题解决了。",
    "FU_1": "生活方式随访默认上门，和医生复诊、康护复评分开。",
    "RS_1": "私人资源只给本人、经授权的家人和相关团队。"
  };
  var pubs = [
    { id: "r01", slot: "01", title: "正餐里怎么把蔬菜放进去（示例）" },
    { id: "r04", slot: "04", title: "觉得紧的时候可以先做的一件事（示例，不是测验）" },
    { id: "r07c", slot: "07c", title: "翻一翻相册（示例活动）" }
  ];

  window.YHBackbone = {
    esc: esc, six: six, nine: nine, pillars: pillars, placeholders: placeholders, pubs: pubs,
    state: function () { return state; }, save: save,
    places: { home: "本人家里", xiaoyuan: "社区养老小院", station: "健康驿站", lry: "养老院" }
  };
})();

(function () {
  "use strict";
  if (typeof RENDER === "undefined" || typeof card !== "function") return;
  var B = window.YHBackbone;
  var TEAM = { director: 1, supervisor: 1, auditor: 1, lead: 1, manager: 1, nurse: 1, physician: 1, care_aide: 1, dietitian: 1, exercise: 1, counselor: 1, lifestyle_navigator: 1, clerk: 1, sales: 1 };
  function role() { return (typeof VIEW !== "undefined" && VIEW.role) || ""; }
  function team() { return !!TEAM[role()]; }
  function patient() { return role() === "patient"; }
  function family() { return role() === "family"; }
  function readOnly() { return role() === "auditor" || role() === "sales"; }
  function clinical() {
    return { lead: 1, manager: 1, nurse: 1, physician: 1, dietitian: 1, exercise: 1, counselor: 1, clerk: 1, director: 1, supervisor: 1 }[role()];
  }
  function who() { return (typeof currentPersonLabel === "function") ? currentPersonLabel() : role(); }
  var TEST_NOTE = "测试版，请不要填真实信息";
  function personRow() {
    if (typeof currentPerson === "function") return currentPerson();
    if (typeof PEOPLE !== "undefined" && typeof VIEW !== "undefined") return PEOPLE[VIEW.person] || null;
    return null;
  }
  /* self = the sample person; family = a relative linked to that person; none = no sample for this login. */
  function subject() {
    var p = personRow();
    if (patient() || family()) {
      var linked = !!(p && p.patient === "patient-zero");
      if (patient() && p && /方示范/.test(p.name || "")) linked = true;
      var sc = (typeof yhCareScope === "function") ? yhCareScope() : null;
      if (sc && sc.todayId && sc.todayId !== "patient-zero" && (!sc.label || sc.label.indexOf("方示范") < 0)) linked = false;
      if (!linked) return "none";
      return patient() ? "self" : "family";
    }
    return team() ? "team" : "none";
  }
  function sampleHere() { var s = subject(); return s === "self" || s === "family"; }
  function noteKey() {
    var p = personRow();
    return ((p && p.name) || role() || "anon") + "|" + role();
  }
  function btn(act, label, extra) {
    if (readOnly()) return "";
    return '<button type="button" class="btn" data-v4="' + act + '"' + (extra || "") + ">" + label + "</button>";
  }
  function ph(id, open) {
    var text = B.placeholders[id] || "";
    return '<details class="regbox"' + (open ? " open" : "") + ' id="ph-' + id + '"><summary>○ ' + B.esc(id) + '</summary><p class="small">' + B.esc(text) + "</p></details>";
  }
  function gradesCard() {
    var sub = subject();
    if (sub !== "self" && sub !== "family") {
      var emptyTitle = patient() ? "我的情况" : "分级";
      return card(emptyTitle, '<p class="small">这一位还没有示例分级。</p>' + ph("00b_7") + ph("00a_1"));
    }
    var s = B.state();
    var g = s.grades;
    var big = patient() ? "font-size:1.15rem;" : "";
    var risk = '<div class="legend-cell" style="background:var(--amber-bg)"><p style="margin:0;font-weight:700;' + big + '"><span class="dot" style="background:#b8860b"></span> 康护风险 · ' + B.esc(g.risk.level) + '</p><p style="' + big + '">' + B.esc(g.risk.sentence) + '</p><p><strong>下一步：</strong>' + B.esc(g.risk.next) + "</p>";
    if (family()) risk += '<p class="small">给家人：黄是康护上的关注，不是医生说的全面健康风险。</p>';
    if (team() && role() !== "sales" && !patient() && !family()) risk += '<p class="small">' + B.esc(g.risk.basis) + "</p>";
    risk += "</div>";
    var ab = '<div class="legend-cell" style="background:var(--surface-alt)"><p style="margin:0;font-weight:700;' + big + '">能力 · ' + B.esc(g.ability.level) + '</p><p style="' + big + '">' + B.esc(g.ability.sentence) + '</p><p><strong>下一步：</strong>' + B.esc(g.ability.next) + "</p>" + (family() ? '<p class="small">给家人：' + B.esc(g.ability.family) + "</p>" : "") + "</div>";
    var fr = '<div class="legend-cell" style="background:var(--surface-alt)"><p style="margin:0;font-weight:700;' + big + '">衰弱 · ' + B.esc(g.frailty.level) + '</p><p style="' + big + '">' + B.esc(g.frailty.sentence) + '</p><p><strong>下一步：</strong>' + B.esc(g.frailty.next) + "</p></div>";
    var off = '<div class="legend-cell" style="background:var(--orange-bg)"><p style="margin:0;font-weight:700">00a 官方等级</p><p>' + B.esc(s.official.level) + '</p><p class="small">和上面三套分开记，不加在一起。' + (clinical() ? B.esc(s.official.form) + " · " + B.esc(s.official.org) + " · " + B.esc(s.official.date) : "") + "</p></div>";
    return card(sub === "self" ? "我的情况" : "方示范的分级", '<p class="small">示例。四套各记各的。只显示登录这一位的记录。</p><div class="legend-grid">' + risk + ab + fr + off + "</div>");
  }
  function layersCard() {
    var s = B.state();
    return card("底座（分开记）", '<div class="grid2"><div><p><strong>00a 官方评估</strong></p><p>' + B.esc(s.official.level) + "</p>" + ph("00a_1", true) + ph("00a_2") + '</div><div><p><strong>00b 自有评估</strong></p><ul class="tight"><li>生活方式：' + B.esc(s.own.lifestyle) + "</li><li>功能与衰弱：" + B.esc(s.own.function) + "</li><li>情绪与认知：" + B.esc(s.own.mood) + "</li><li>居家与支持：" + B.esc(s.own.home) + "</li></ul>" + ph("00b_1") + ph("00b_3") + "</div></div><p><strong>00c 临床健康信息</strong></p><p>" + (clinical() ? B.esc(s.clinical) : "诊断来自本人的医生，这里不对家人展开原文。") + "</p>" + ph("00c_1") + ph("00d"));
  }
  function nineDetails() {
    if (!team()) return "";
    var rows = B.nine.map(function (r) { return "<tr><td>" + B.esc(r[0]) + "</td><td>" + B.esc(r[1]) + "</td><td>" + B.esc(r[2]) + "</td></tr>"; }).join("");
    return '<details class="regbox"><summary>' + T("对内九步（只在团队端）", "Nine steps (team only)") + '</summary><p class="small">' + T("不并进对外六步。", "Kept apart from the six public steps.") + '</p><div class="tblwrap"><table class="stack"><thead><tr><th>九步</th><th>产出</th><th>和六步</th></tr></thead><tbody>' + rows + "</tbody></table></div></details>";
  }
  function adviceBox(val) {
    return '<label class="fl">医生怎么说<p class="small">' + TEST_NOTE + '</p><textarea class="inp" id="v4-advice" rows="2" placeholder="' + TEST_NOTE + '">' + B.esc(val) + "</textarea></label>";
  }
  function visitCard(full) {
    var sub = subject();
    var showSample = sub === "self" || sub === "family" || (sub === "team" && full);
    if (!showSample) {
      var empty = '<p class="small">这一位还没有示例就医协助。</p>' + ph("OUT_2");
      if (full && !readOnly() && { physician: 1, nurse: 1, clerk: 1, lead: 1 }[role()]) empty += adviceBox("") + "<p>" + btn("advice", "记下意见") + "</p>";
      return card("就医协助", empty);
    }
    var v = B.state().visit;
    var title = sub === "team" ? "示例客户 · 方示范 · 就医协助" : "就医协助";
    var body = "<p>" + B.esc(v.reason) + "</p><p class=\"small\">" + B.esc(v.prep) + "</p><ol class=\"tight\"><li>建议去，并帮忙准备。</li><li>确认去了没有。" + (v.went ? "已去 · " + B.esc(v.wentDate) + " " + B.esc(v.wentWhere) + "。去了仍不算办完。" : "还没有确认。") + "</li><li>记下医生的意见。" + (v.advice ? B.esc(v.advice) : "还没有。") + "</li></ol>";
    if (v.closed) body += '<div class="okbox">' + B.esc(v.closeHow) + "</div>";
    else body += '<p class="small">还没办完。去看了不等于问题解决了。</p>';
    if (full && !readOnly()) {
      var canWent = { family: 1, patient: 1, nurse: 1, manager: 1, lead: 1 }[role()];
      var canAdvice = { physician: 1, nurse: 1, clerk: 1, lead: 1 }[role()];
      if (!v.went && canWent && (sampleHere() || sub === "team")) body += '<p>' + btn("went", "确认去了") + "</p>";
      if (canAdvice) body += adviceBox(v.advice) + "<p>" + btn("advice", "记下意见") + (v.advice ? " " + btn("close-advice", "意见已记下，办完") : "") + "</p>";
    }
    body += '<p class="small">生活方式随访、康护复评、医生复诊是三件事。随访默认上门。复诊只提醒和记录。</p>' + ph("OUT_2");
    return card(title, body);
  }
  function resourceExtra() {
    var s = B.state();
    var list = B.pubs.map(function (r) { return "<li><span class=\"tag\">" + B.esc(r.slot) + "</span> " + B.esc(r.title) + "</li>"; }).join("");
    var linked = s.links.map(function (l) {
      var title = l.resourceId;
      B.pubs.forEach(function (r) { if (r.id === l.resourceId) title = r.title; });
      return "<li>链给方示范：" + B.esc(title) + "。原因：" + B.esc(l.why) + "</li>";
    }).join("");
    var cog = B.pillars[6];
    var h = card("第七支柱 · " + cog.name, "<p>" + B.esc(cog.plain) + "。" + B.esc(cog.note) + "</p><p class=\"small\">标准六支柱仍在上面的分栏里。心理健康内容在减压，不在这一柱。编号暂用 07c。</p>" + ph("07c_1"));
    h += card("公开教育资源", "<p class=\"small\">谁都能看，不含个人信息。</p><ul class=\"tight\">" + list + "</ul>" + ph("01_1") + ph("04_1"));
    if (sampleHere() || subject() === "team") {
      var whoPlan = subject() === "self" ? "我的个人计划（示例）：这周在家里慢走三次。" : "方示范的个人计划（示例）：这周在家里慢走三次。";
      h += card("私人资源", "<p class=\"small\">只给本人、经授权的家人和相关团队。</p><ul class=\"tight\"><li>" + whoPlan + "</li>" + linked + "</ul>" + ph("RS_1"));
    } else {
      h += card("私人资源", '<p class="small">这一位还没有示例私人资源。</p>' + ph("RS_1"));
    }
    h += stationBlock() + courtyardBlock();
    if ((sampleHere() || subject() === "team") && !readOnly() && { manager: 1, nurse: 1, dietitian: 1, exercise: 1, counselor: 1, lifestyle_navigator: 1, lead: 1, director: 1, physician: 1, clerk: 1, supervisor: 1 }[role()]) {
      h += card("链给方示范", '<label class="fl">哪一条<select class="inp" id="v4-link-id">' + B.pubs.map(function (r) { return '<option value="' + r.id + '">' + B.esc(r.title) + "</option>"; }).join("") + '</select></label><label class="fl">为什么<input class="inp" id="v4-link-why" type="text" placeholder="' + TEST_NOTE + '"></label><p class="small">' + TEST_NOTE + "</p><p>" + btn("link", "链上") + "</p>");
    }
    return h;
  }
  function serviceLine(withSample) {
    var s = B.state();
    var sug = withSample ? s.suggestions.map(function (x) {
      return "<li><strong>" + B.esc(x.pillar) + "。</strong> " + B.esc(x.text) + " — " + (x.status === "已审核" ? "已审核 · " + B.esc(x.reviewer) : "待专业人员审核") + (role() === "physician" || role() === "lead" || role() === "director" || role() === "supervisor" ? " " + btn("approve", "审核通过", ' data-id="' + x.id + '"') : "") + "</li>";
    }).join("") : "";
    var list = withSample ? "<ul class=\"tight\">" + sug + "</ul>" : '<p class="small">这一位还没有示例服务建议。</p>';
    return card("生活方式服务（跟着人走）", "<ol class=\"tight\"><li>评估在底座，00a 和 00b 分开。</li><li>七支柱服务建议，须专业人员审核，不是医疗处方。</li><li>服务可以在本人家里、社区养老小院、健康驿站或养老院做，不必搬进去。</li><li>生活方式随访默认上门。然后复评。</li></ol>" + list + ph("SV_2") + ph("FU_1"));
  }

  var stationOpen = "";
  var stationForm = "";
  var ST_STEPS = ["派单", "到岗", "履约记录", "待复核"];
  var ST_B1 = [
    ["C2", "运动处方", "示例：在本人家里，每周三次室内慢走。"],
    ["C3", "压力管理", "示例：觉得紧的时候，先坐下慢慢呼吸。这不是测验。"],
    ["C4", "睡眠优化", "示例：尽量在相近的时间睡、相近的时间起。"],
    ["C5", "社会连接", "示例：这周和家人通一次电话。"],
    ["C6", "风险规避", "示例：过道不堆东西，减少绊倒。"],
    ["C7", "体龄管理", "示例：记下这周的活动。这里不另出筛查题。"],
    ["C1", "食谱指导", "示例：正餐里安排蔬菜。脑食物写在营养里。"],
    ["B1", "基础体征监测", "示例：在家量血压并记下。这不是诊断。"],
    ["B3", "用药提醒", "示例：到点提醒吃药。不调整处方。"],
    ["B7", "生活方式随访", "示例：问问这周感觉怎样，记下，交给医院医生看。"],
    ["A2", "助洁", "示例：上门做居家清洁。"],
    ["A5", "代办", "示例：帮忙取药或交材料。"],
    ["E1", "上门谈心", "示例：上门坐一会儿，听老人说说。"],
    ["E2", "定期探访", "示例：按约定的日子上门看看。"],
    ["E5", "亲情帮扶", "示例：帮已授权的家人知道近况。"],
    ["F1", "紧急呼叫值守", "示例：约定一个能打通的号码。网站不是 24 小时监护。"],
    ["F3", "急性事件识别", "示例：和平时明显不一样时，先联系家人和医院。"],
    ["F6", "应急演练", "示例：在家里走一遍怎么呼救。"],
    ["G3", "体检报告解读指导", "示例：把体检单上的字讲明白。不下诊断。"],
    ["H2", "居家安全筛查", "示例：看过道、灯光和卫生间。施工由有资质的一方做。"],
    ["I6", "子女端健康报告分享", "示例：已授权的家人能看一份简报。"],
    ["A4", "助行", "示例：陪同外出采购，需要时搀扶或用轮椅转运。陪同去医院只是护送，不做诊疗，看病仍走就医协助。"],
    ["E3", "兴趣指导", "示例：每周一次书法或唱歌小组，在家里或社区养老小院。"]
  ];
  var ST_B2 = [
    ["A1", "助餐"], ["A3", "助浴"], ["A6", "起居"], ["A7", "翻身"], ["A8", "喘息"], ["A9", "陪诊"],
    ["B2", "生理参数闭环监测"], ["B4", "精准用药管理"], ["B5", "认知与用药依从监测"], ["B6", "药品代购配送"], ["B8", "监测数据互联"],
    ["C1", "营养餐配送"],
    ["D1", "康复理疗"], ["D2", "居家康复训练"], ["D3", "防跌倒专项"], ["D4", "认知训练游戏"],
    ["E4", "心理疏导筛查"],
    ["F2", "应急处置"], ["F4", "节假日巡检"], ["F5", "安全技防"],
    ["G1", "就医配套"], ["G2", "就医前简报"], ["G4", "并发症筛查预约"],
    ["H1", "适老化勘测"], ["H3", "环境适老化改造"], ["H4", "应急代餐"], ["H5", "适老用品"],
    ["I1", "能力等级评估"], ["I2", "预立医疗照护计划"], ["I3", "营养膳食定制"], ["I4", "法律科普防诈骗"], ["I5", "健康管家"]
  ];
  var ST_REF = ["压疮处置", "导管管护", "康复诊疗", "处方与用药调整", "注射", "急救（120）", "心理治疗", "临床诊断与检验检查"];
  function stationBlock() {
    var sub = subject();
    var own = sampleHere();
    var showSample = own || sub === "team";
    var who = sub === "self" ? "我" : "方示范";
    var title = sub === "self" ? "我的健康驿站" : (sub === "family" ? "方示范的健康驿站" : (sub === "team" ? "示例客户 · 方示范 · 健康驿站" : "健康驿站"));
    var level = showSample
      ? "<p><strong>上门服务资格</strong> L2 慢病半自理</p><p class=\"small\">这一档只决定能安排哪一批上门服务。它不是康护风险的颜色，不是能力分级里的 L2，也不和衰弱加在一起。</p>"
      : "<p class=\"small\">这一位还没有示例上门服务资格。</p>" + ph("00b_2");
    var canPick = !!{ manager: 1, lead: 1, nurse: 1, supervisor: 1 }[role()];
    var report = "";
    if (sub === "family" && own) {
      report = "<p><strong>子女端健康报告（示例）</strong> 方示范本周在家里慢走，血压记录有起伏。这不是诊断，也不承诺疗效。</p>";
    } else if (sub === "self") {
      report = "<p class=\"small\">I6：一份示例简报只分享给已授权的家人。</p>";
    } else if (sub === "team") {
      report = "<p><strong>子女端健康报告（示例）</strong> 给已授权的家人看方示范的近况。这不是诊断。</p>";
    }
    var byCode = {};
    ST_B1.forEach(function (r) { byCode[r[0]] = { code: r[0], name: r[1], sample: r[2] || "", b1: true, b2: false, b2name: "" }; });
    ST_B2.forEach(function (r) {
      if (byCode[r[0]]) { byCode[r[0]].b2 = true; byCode[r[0]].b2name = r[1]; }
      else byCode[r[0]] = { code: r[0], name: r[1], sample: "", b1: false, b2: true, b2name: "" };
    });
    var groups = [
      ["A", "A 生活照料", "吃饭、清洁、洗浴、起居等日常生活帮助。"],
      ["B", "B 健康监测与用药管理", "在家量体征、提醒用药。不调整处方，也不下诊断。"],
      ["D", "D 康复维持", "在家里做维持活动，并留意防跌倒。这里不做康复诊疗。"],
      ["C", "C 六大生活方式", "饮食、运动、睡眠、减压、联结和远离有害。"],
      ["E", "E 精神慰藉与认知关怀", "上门谈谈、定期看看、兴趣活动。心理治疗不在这里做。"],
      ["F", "F 应急安全", "紧急时怎么联系、怎么认出异常、怎么演练。网站不是 24 小时监护。"],
      ["G", "G 就医辅助", "帮着准备看病、读懂体检单。看病在医院，平台只做就医协助。"],
      ["H", "H 适老化改造", "先看家里安不安全，再谈改造和用品。施工由有资质的一方做。"],
      ["I", "I 增值保障", "评估、计划和给已授权家人的简报。"]
    ];
    var near = {
      A: ["A1", "A2", "A3", "A6", "A7", "A8", "A4", "A9", "A5"],
      B: ["B1", "B2", "B8", "B3", "B4", "B5", "B6", "B7"],
      D: ["D1", "D2", "D3", "D4"],
      C: ["C1", "C2", "C7", "C4", "C3", "C5", "C6"],
      E: ["E1", "E2", "E5", "E3", "E4"],
      F: ["F1", "F3", "F2", "F6", "F4", "F5"],
      G: ["G2", "G1", "G3", "G4"],
      H: ["H2", "H1", "H3", "H5", "H4"],
      I: ["I1", "I2", "I3", "I5", "I6", "I4"]
    };
    var picks = B.state().stationPicks || [];
    function pickOf(code) { var found = null; picks.forEach(function (p) { if (p.code === code) found = p; }); return found; }
    var chosen = picks.map(function (p) {
      var steps = ST_STEPS.map(function (name, i) {
        return "<li" + (i === p.step ? ' style="font-weight:700"' : "") + ">" + (i < p.step ? "已过 · " : (i === p.step ? "现在 · " : "")) + name + "</li>";
      }).join("");
      var next = (canPick && p.step < 3) ? '<p><button type="button" class="btn" data-v4="station-step" data-code="' + B.esc(p.code) + '">记下下一步</button></p>' : (p.step >= 3 ? '<p class="small">待复核。</p>' : "");
      return "<li><strong>" + B.esc(p.code) + " " + B.esc(p.name) + "</strong>"
        + (p.what ? '<p class="small">做什么：' + B.esc(p.what) + "</p>" : "")
        + (p.often ? '<p class="small">多久一次：' + B.esc(p.often) + "</p>" : "")
        + (p.who ? '<p class="small">谁来做：' + B.esc(p.who) + "</p>" : "")
        + (p.note ? '<p class="small">备注：' + B.esc(p.note) + "</p>" : "")
        + '<ol class="tight">' + steps + "</ol>" + next + "</li>";
    }).join("");
    var chosenHtml = "<p><strong>" + (sub === "self" ? "我的已选服务" : "方示范的已选服务") + "</strong></p>"
      + (chosen ? '<ul class="tight">' + chosen + "</ul>" : '<p class="small">还没有选上的服务。</p>')
      + '<p class="small">' + TEST_NOTE + " 只留在这台浏览器里。</p>";
    var grouped = groups.map(function (g) {
      var rows = (near[g[0]] || []).filter(function (code) { return byCode[code]; });
      var lis = rows.map(function (code) {
        var row = byCode[code];
        var label = row.code + " " + row.name + (row.b2name ? " / " + row.b2name : "");
        var tags = (row.b1 ? '<span class="tag">第一批</span> ' : "") + (row.b2 ? '<span class="tag">第二批 · 规划稿，待拍板</span>' : "");
        var open = stationOpen === row.code;
        var head = row.b1
          ? '<button type="button" class="btn-ghost" data-v4="station-open" data-id="' + B.esc(row.code) + '">' + B.esc(label) + "</button> " + tags
          : "○ " + B.esc(label) + " " + tags;
        var sample = (row.b1 && open && row.sample) ? '<p class="small">' + B.esc(row.sample) + " 规划稿，待拍板。</p>" : "";
        var saved = pickOf(row.code);
        var form = "";
        if (row.b1 && canPick && (stationForm === row.code || saved)) {
          var on = stationForm === row.code;
          form = '<p><label><input type="checkbox" data-v4="station-check" data-code="' + B.esc(row.code) + '"' + (saved || on ? " checked" : "") + '> 为方示范选这一项</label></p>';
          if (on) {
            form += '<label class="fl">做什么<input class="inp" id="st-what" value="' + B.esc(saved ? saved.what : "") + '"></label>'
              + '<label class="fl">多久一次<input class="inp" id="st-often" value="' + B.esc(saved ? saved.often : "") + '"></label>'
              + '<label class="fl">谁来做<input class="inp" id="st-who" value="' + B.esc(saved ? saved.who : "") + '"></label>'
              + '<label class="fl">备注<input class="inp" id="st-note" value="' + B.esc(saved ? saved.note : "") + '"></label>'
              + '<p class="small">' + TEST_NOTE + " 只留在这台浏览器里。</p>"
              + '<p><button type="button" class="btn" data-v4="station-save" data-code="' + B.esc(row.code) + '">保存</button></p>';
          }
        } else if (row.b1 && canPick) {
          form = '<p><label><input type="checkbox" data-v4="station-check" data-code="' + B.esc(row.code) + '"> 为方示范选这一项</label></p>';
        }
        return "<li>" + head + sample + form + "</li>";
      }).join("");
      return "<p><strong>" + g[1] + "</strong></p><p class=\"small\">" + g[2] + "</p><ul class=\"tight\">" + lis + "</ul>";
    }).join("");
    var refs = ST_REF.map(function (name) { return "<li>" + B.esc(name) + " · 只做就医协助</li>"; }).join("");
    return card(title, "<p class=\"small\">规划稿，待拍板。健康驿站做居家上门的调度，不做诊疗，不写价格。</p>" + level + chosenHtml + report
      + "<p><strong>怎么用这份清单</strong></p><p class=\"small\">这是健康驿站能安排的上门服务。规划稿，待拍板。</p>"
      + "<p class=\"small\">第一批可以点开" + (canPick ? "，也可以勾选" : "看看") + "。第二批标着 ○，还在规划里。</p>"
      + "<p class=\"small\">" + (canPick ? "勾上这个人需要的项，填上怎么做。" : "健康管理师会勾上需要的项，并填上怎么做。") + "勾上的每一项会变成一条派单，往后跟进，再复核。</p>"
      + "<p class=\"small\">" + (patient() || family() ? "您只看已经选上的服务。" : "本人和家人只看已经选上的服务。") + "</p>"
      + "<p><strong>第一批 " + ST_B1.length + " 项 · 第二批 " + ST_B2.length + " 项</strong></p>" + grouped
      + "<p><strong>这里不提供</strong></p><ul class=\"tight\">" + refs + "</ul>"
      + "<p class=\"small\">依据：GB/T 43153-2023《居家养老上门服务基本规范》；GB/T 42195-2022《老年人能力评估规范》；MZ/T 217、218、219-2024；MZ/T 207、237。这里不另出题目。</p>");
  }

  function courtyardBlock() {
    var sub = subject();
    var showSample = sampleHere() || sub === "team";
    var who = sub === "self" ? "我" : "方示范";
    var title = sub === "self" ? "我的社区养老小院" : (sub === "family" ? "方示范的社区养老小院" : (sub === "team" ? "示例客户 · 方示范 · 社区养老小院" : "社区养老小院"));
    var day = showSample
      ? "<p><strong>示例</strong> " + who + "本周在社区养老小院参加日间活动。记录回到我的家。</p>"
      : "<p class=\"small\">这一位还没有示例日间记录。</p>";
    var rows = [["日间照料", "示例：白天在小院休息和活动。"], ["日间活动", "示例：参加一次集体活动。"], ["活动报名", ""], ["助餐签到", ""], ["日间出勤", ""]];
    var list = rows.map(function (row) {
      return row[1] ? "<li>" + row[0] + " <span class=\"small\">" + row[1] + "</span></li>" : "<li>○ " + row[0] + " <span class=\"small\">待补</span></li>";
    }).join("");
    var pillars = B.pillars.map(function (p) {
      var page = { nutrition: "pillar-food", move: "pillar-move", sleep: "pillar-sleep", stress: "pillar-stress", connect: "pillar-connect", avoid: "pillar-avoid", cognition: "pillar-cognition" }[p.id] || "center";
      return '<li><a href="soon.html?p=' + page + '">' + B.esc(p.name) + "</a></li>";
    }).join("");
    var refs = ST_REF.map(function (name) { return "<li>" + B.esc(name) + " · 只做就医协助</li>"; }).join("");
    return card(title, '<p class="small">规划稿，待拍板。社区养老小院做日间照料和活动，不做重症照护，不写价格。</p>' + day
      + "<p><strong>日间照料与活动</strong></p><ul class=\"tight\">" + list + "</ul>"
      + "<p><strong>共用的生活方式服务</strong></p><ul class=\"tight\">" + pillars + "</ul>"
      + "<p class=\"small\">日间照料员、活动组织者在小院驻点。生活方式医生、健康管理师等共用团队跨房子调度。药师不设平台岗位。</p>"
      + "<p><strong>这里不做</strong></p><ul class=\"tight\"><li>重症照护</li>" + refs + "</ul>"
      + "<p>○ 09_1 本房子链接表和具体做法</p><p>○ 小院活动安排</p><p>○ 小院人员安排</p>");
  }

  function homeWithBackbone() {
    var html = (RENDER.home.__v4orig || RENDER.home)();
    var bits = "";
    var seesRecord = { physician: 1, lead: 1, clerk: 1, manager: 1, nurse: 1, dietitian: 1, exercise: 1, counselor: 1, patient: 1 }[role()];
    if (family() || patient() || (team() && !seesRecord)) bits += gradesCard();
    if (patient() || family()) bits += visitCard(false);
    if (family() || patient()) {
      var thread = sampleHere() ? B.state().messages : ((B.state().notes && B.state().notes[noteKey()]) || []);
      var msgs = thread.map(function (m) { return "<li><strong>" + B.esc(m.from) + "</strong> " + B.esc(m.text) + "</li>"; }).join("");
      var form = (!readOnly() && (family() || patient())) ? '<label class="fl">写给团队<p class="small">' + TEST_NOTE + '</p><textarea class="inp" id="v4-msg" rows="2" placeholder="' + TEST_NOTE + '"></textarea></label><p>' + btn("message", "发出") + "</p>" : "";
      var intro = sampleHere()
        ? (subject() === "self" ? "家脉是亲属关系。已授权的家人可以看我的记录。" : "家脉是亲属关系。你已授权查看方示范。")
        : "这一位还没有示例消息。";
      bits += card("家人", '<p class="small">' + intro + "</p>" + (msgs ? '<ul class="tight">' + msgs + "</ul>" : ph("RS_1")) + form);
    }
    if (team()) bits += nineDetails();
    if (patient() || family() || team()) bits += stationBlock() + courtyardBlock();
    return html + bits;
  }
  function wrapHome() {
    if (!RENDER.home || RENDER.home.__v4) return;
    var inner = RENDER.home;
    function home() {
      if (inner.__v4orig) return homeWithBackbone();
      RENDER.home.__v4orig = inner;
      return homeWithBackbone();
    }
    home.__v4 = true;
    home.__v4orig = inner;
    RENDER.home = home;
    if (!document.body.classList.contains("yh-locked") && ((location.hash || "#home") === "#home" || location.hash === "") && typeof render === "function") render();
  }
  function wrapHomeLater() { setTimeout(wrapHome, 0); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wrapHomeLater);
  else wrapHomeLater();
  var origRecord = RENDER.record;
  RENDER.record = function () {
    var html = origRecord();
    if (role() === "sales") return html;
    if (sampleHere()) return html + layersCard() + gradesCard() + serviceLine(true);
    return html + card("底座（分开记）", '<p class="small">这一位还没有示例底座。四套仍分开记，这里先空着。</p>' + ph("00a_1", true) + ph("00b_1") + ph("00c_1") + ph("00d")) + gradesCard() + serviceLine(false);
  };
  var origResources = RENDER.resources;
  RENDER.resources = function () { return origResources() + resourceExtra(); };
  var origToday = RENDER.today;
  RENDER.today = function () {
    var place = B.places[B.state().place] || "本人家里";
    var sub = subject();
    var whose = sub === "self" ? "我的今日清单不因为换地方而换一份。" : (sub === "family" ? "方示范的今日清单不因为换地方而换一份。" : (sub === "team" ? "今日清单跟着人走，不因为换地方而换一份。示例清单在方示范名下。" : "这一位还没有示例今日清单。"));
    var switches = ["home", "xiaoyuan", "station", "lry"].map(function (id) {
      if (readOnly() || !{ care_aide: 1, nurse: 1, lifestyle_navigator: 1, manager: 1, lead: 1, director: 1, supervisor: 1, patient: 1, family: 1 }[role()]) return "";
      return '<button type="button" class="btn-ghost" data-v4="place" data-place="' + id + '">' + B.esc(B.places[id]) + "</button>";
    }).join(" ");
    return card("清单跟着人", '<p class="small">' + whose + "现在：<strong>" + B.esc(place) + "</strong>。社区养老小院不用搬进去。" + (sub === "none" ? "</p>" + ph("FU_1") + "<p>" : "</p><p>") + switches + "</p>") + (B.state().place === "station" ? stationBlock() : "") + (B.state().place === "xiaoyuan" ? courtyardBlock() : "") + origToday();
  };
  var origConsult = RENDER.consult;
  if (origConsult) RENDER.consult = function () { return origConsult() + visitCard(true); };
  var origExercise = RENDER.exercise;
  if (origExercise) RENDER.exercise = function () {
    return origExercise() + card("认知·脑健康", "<p>这是第七支柱，和这一页的运动连在一起。脑食物在「资源」的营养里，不在这里再写一套。</p>" + ph("07c_1"));
  };
  var origPost = postRender;
  postRender = function (cur) {
    if (origPost) origPost(cur);
    var el = document.getElementById("hdr-pillars");
    if (el && !el.getAttribute("data-v4")) {
      el.setAttribute("data-v4", "1");
      el.insertAdjacentHTML("beforeend", '<figure><span style="width:2.1rem;height:2.1rem;border-radius:9px;background:var(--teal);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:700">认知</span><figcaption>' + T("认知·脑健康", "Brain health") + "</figcaption></figure>");
      var lab = document.getElementById("hdr-pillars-label");
      if (lab) lab.textContent = T("生活方式医学支柱，另加认知·脑健康", "Lifestyle medicine pillars, plus brain health");
    }
  };

  function val(id) { var el = document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-v4]");
    if (!el || readOnly()) return;
    var act = el.getAttribute("data-v4");
    var s = B.state();
    if (act === "place") { s.place = el.getAttribute("data-place"); B.save(); render(); return; }
    if (act === "link") {
      var why = val("v4-link-why"); if (!why) return;
      s.links.push({ resourceId: val("v4-link-id"), why: why, by: who() }); B.save(); render(); return;
    }
    if (act === "approve") {
      s.suggestions.forEach(function (x) { if (x.id === el.getAttribute("data-id")) { x.status = "已审核"; x.reviewer = who(); } });
      B.save(); render(); return;
    }
    if (act === "went") { s.visit.went = true; s.visit.wentDate = "2026-12-14"; s.visit.wentWhere = "示例医院"; s.visit.closed = false; B.save(); render(); return; }
    if (act === "station-open") { stationOpen = el.getAttribute("data-id") || ""; render(); return; }
    if (act === "station-check") {
      if (!{ manager: 1, lead: 1, nurse: 1, supervisor: 1 }[role()]) return;
      var code = el.getAttribute("data-code");
      var box = el.querySelector ? (el.querySelector("input") || el) : el;
      if (box.checked) stationForm = code;
      else {
        if (stationForm === code) stationForm = "";
        s.stationPicks = (s.stationPicks || []).filter(function (p) { return p.code !== code; });
        B.save();
      }
      render();
      return;
    }
    if (act === "station-save") {
      if (!{ manager: 1, lead: 1, nurse: 1, supervisor: 1 }[role()]) return;
      var saveCode = el.getAttribute("data-code");
      var saveName = saveCode;
      ST_B1.forEach(function (r) { if (r[0] === saveCode) saveName = r[1]; });
      var prev = null;
      (s.stationPicks || []).forEach(function (p) { if (p.code === saveCode) prev = p; });
      var savedItem = { code: saveCode, name: saveName, what: val("st-what"), often: val("st-often"), who: val("st-who"), note: val("st-note"), step: prev ? prev.step : 0 };
      s.stationPicks = prev ? s.stationPicks.map(function (p) { return p.code === saveCode ? savedItem : p; }) : (s.stationPicks || []).concat([savedItem]);
      stationForm = "";
      B.save();
      render();
      return;
    }
    if (act === "station-step") {
      if (!{ manager: 1, lead: 1, nurse: 1, supervisor: 1 }[role()]) return;
      var stepCode = el.getAttribute("data-code");
      (s.stationPicks || []).forEach(function (p) { if (p.code === stepCode && p.step < 3) p.step += 1; });
      B.save();
      render();
      return;
    }
    if (act === "advice") { s.visit.advice = val("v4-advice"); B.save(); render(); return; }
    if (act === "close-advice" && s.visit.advice) { s.visit.closed = true; s.visit.closeHow = "已记下医生意见"; B.save(); render(); return; }
    if (act === "message") {
      var m = val("v4-msg"); if (!m) return;
      var item = { from: who(), text: m, at: "2026-12-14" };
      if (sampleHere()) s.messages.push(item);
      else {
        s.notes = s.notes || {};
        var k = noteKey();
        s.notes[k] = s.notes[k] || [];
        s.notes[k].push(item);
      }
      B.save(); render();
    }
  });
})();
