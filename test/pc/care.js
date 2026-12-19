"use strict";
/* 照护管理挂在同一个人身上。身体图不在这里重画。 */
TAPS.push(["hospital", "合作医院", "示例·合作医院老年科"]);
NAMES.hospital = "示例·老年科医师";
ZH.front_desk = "前台不看健康记录。";
ZH.upload_required = "就诊任务要先上传就诊资料，才算完成。";
ZH.not_opted = "请本人或家人先选择医疗团队照护会议。";
ZH.already_serving = "已经在服务。";

var MEET_EXPERTS = [
  ["nutrition", "营养师"],
  ["movement", "运动康复师"],
  ["sleep", "睡眠"],
  ["stress", "心理咨询师"],
  ["avoid_risk", "戒烟限酒"],
  ["connection", "社会联系"],
  ["cognition", "认知·脑健康"],
  ["other", "其他"]
];
var ASSIST = [["ride", "约车"], ["book", "预约挂号"], ["escort", "陪诊"], ["tele", "远程问诊"]];
var OWNERS = ["护工", "护士", "家人", "小院负责人", "健康管理师", "医师", "房子负责人"];
var CTRL = [["good", "控制良好"], ["unstable", "不稳定"], ["uncontrolled", "未控制"]];
var DRAFT_DO = [
  ["movement", "护工", "助行练习，每周三次"],
  ["nutrition", "护工", "少盐饮食"],
  ["sleep", "家人", "固定就寝时间"],
  ["connection", "小院负责人", "每周两次小组活动"]
];

function careActorZh(a) {
  return { family: "本人或家人", lead: "房子负责人", nurse: "护士", physician: "医师", aide: "护工", web: "技术团队", orglead: "总负责人" }[a] || "";
}
function ctrlZh(v) {
  var hit = "未填";
  CTRL.forEach(function (c) { if (c[0] === v) hit = c[1]; });
  return hit;
}
function expertZh(code) {
  var hit = code;
  MEET_EXPERTS.forEach(function (p) { if (p[0] === code) hit = p[1]; });
  return hit;
}
function latestOf(items, kind) {
  var hit = null;
  (items || []).forEach(function (it) { if (it.kind === kind) hit = it; });
  return hit;
}
function careSave(payload) { return rpc("yz_care_save", { payload: payload }); }
function ownerSelect(id, picked) {
  return '<label>谁负责<select id="' + id + '">' + OWNERS.map(function (o) {
    return '<option' + (o === picked ? " selected" : "") + ">" + o + "</option>";
  }).join("") + "</select></label>";
}

var prevWhoCare = whoZh;
whoZh = function () {
  if (S.current && S.current.login === "hospital") return "医师"; /* B16：页头写身份「医师」，不再只写科室「老年科」 */
  return prevWhoCare();
};

async function carePage(person, site, base) {
  var pack;
  try { pack = await rpc("yz_care_bundle", { person: person.id }); }
  catch (e) { return card("照护管理", "<p>" + esc(errText(e)) + "</p>"); }
  var holo = {};
  try { if (typeof loadLicenceMaps === "function") await loadLicenceMaps(); } catch (e1) { /* 读不到授权表时，下面仍按已知量表编号隐藏 */ }
  try { holo = await rpc("yz_health_hologram", { person: person.id }) || {}; } catch (e2) { holo = {}; }
  var actor = pack.actor;
  var items = pack.items || [];
  var conditions = items.filter(function (it) { return it.kind === "condition"; });
  var plans = items.filter(function (it) { return it.kind === "plan"; });
  var followups = items.filter(function (it) { return it.kind === "followup"; });
  var suggestions = items.filter(function (it) { return it.kind === "suggestion"; });
  var meeting = latestOf(items, "meeting");
  var opt = latestOf(items, "opt");
  var confirmed = latestOf(items, "confirm");
  var nurseOk = latestOf(items, "nurse_ok");
  var opted = !!(opt && opt.data && opt.data.on === true);
  var age = person.birth_year ? (2026 - person.birth_year) + " 岁" : "";
  var houses = (pack.houses || []).map(function (h) { return h.name; }).join("、") || "还没有服务房子";
  var contactWho = pack.nurse_on_team ? "护士" : "房子负责人";
  var healthBase = site ? ("#/h/" + site + "/p/" + person.id + "/health") : ("#/home/" + person.id + "/health");
  var hidden = holo.has_hidden ? card("部分记录未授权", note("还有一些记录，当前这个身份看不到。小结只用看得到的记录。")) : "";
  var badge = confirmed ? '<span class="tag-ok" style="display:inline-block;background:#dff3e6;color:#1d6b3a;border-radius:999px;padding:4px 10px;font-weight:800;margin:4px 0">✓ 团队已确认</span>' : '<span class="tag-ai">AI草稿，待团队确认</span>';
  var nurseLine = nurseOk ? note("护士已确认和医生有关的部分。") : note("和医生有关的部分，要等护士确认。");
  var condHtml = conditions.map(function (c) {
    var d = c.data || {};
    var team = d.medical_team ? "已有医疗团队照护" : (d.proposed ? "家人提议：已有医疗团队照护，待护士或房子负责人确认" : "还没有固定的医疗团队");
    var treat = d.treating || "无固定医生";
    var ctrl = d.control || "";
    var level = ctrl === "good" ? "维持和支持" : "提醒／和医疗团队配合／建议新的照护／链接新的照护";
    var look = '<a class="btn g" href="' + healthBase + (d.system ? "/sys/" + encodeURIComponent(d.system) : "") + '">看记录</a>';
    var switches = "";
    if (actor === "nurse" || actor === "lead") {
      switches = "<p>" + CTRL.map(function (x) {
        return btn(x[0] === ctrl ? "care-noop" : "care-control", x[1], ' data-id="' + c.id + '" data-person="' + person.id + '" data-control="' + x[0] + '"');
      }).join(" ") + "</p>";
    }
    var follow = "";
    if (ctrl === "good") {
      follow = note("协助：维持和支持。复查提醒、用药提醒（护工只提醒，不看药名）、生活方式支持，以及把近况告诉医疗团队。") +
        ((actor === "nurse" || actor === "lead" || actor === "family") ? btn("care-follow", "做成维持任务", ' data-person="' + person.id + '" data-id="' + c.id + '" data-mode="maintain" data-label="维持和支持：' + esc(c.body) + '"') : "");
    } else if (ctrl === "unstable" || ctrl === "uncontrolled") {
      follow = note("跟进在医疗团队的管理下进行。本人或家人决定。只做就医协助。") +
        '<p><label>哪天前<input id="due-' + c.id + '" type="date"></label></p>' +
        ["remind", "提醒照护需要", "cooperate", "和他们的医疗团队配合", "recommend", "建议新的照护", "link", "链接新的照护"].reduce(function (html, part, i, arr) {
          if (i % 2) return html;
          return html + btn("care-follow", arr[i + 1], ' data-person="' + person.id + '" data-id="' + c.id + '" data-mode="' + part + '" data-label="' + arr[i + 1] + "：" + esc(c.body) + '"');
        }, "");
    }
    var mine = followups.filter(function (f) { return f.data && f.data.condition_id === c.id; }).map(function (f) {
      return note("已记下：" + esc(f.body || "") + " · " + esc((f.data && f.data.owner) || "") + (f.data && f.data.due_on ? " · " + esc(f.data.due_on) + " 前" : ""));
    }).join("");
    return '<div class="row"><b>' + esc(c.body) + "</b> · " + team + "<br>就诊医生/医院：" + esc(treat) + "<br>控制情况：" + esc(ctrlZh(ctrl)) + " · " + level + "<br>" + look + switches + follow + mine + "</div>";
  }).join("");
  var findings = careFindings(holo, conditions).map(function (it) {
    return '<div class="row">' + esc(it.sym || "") + " " + esc(it.name) + " " + esc(it.value || "") + note("筛查提示，不是诊断。") + "</div>";
  }).join("");
  var planRows = (plans.length ? plans.map(function (p) {
    return [p.data && p.data.pillar, p.data && p.data.owner, p.data && p.data.approach];
  }) : DRAFT_DO);
  var planHtml = planRows.map(function (p) {
    var save = (actor === "lead" || actor === "nurse") ? btn("care-plan", "做成每日任务", ' data-person="' + person.id + '" data-pillar="' + esc(p[0] || "") + '" data-owner="' + esc(p[1] || "护工") + '" data-approach="' + esc(p[2] || "") + '"') : "";
    return '<div class="row">' + esc(expertZh(p[0])) + " · " + esc(p[2] || "") + " · " + esc(p[1] || "") + " " + save + "</div>";
  }).join("");
  var meetBoxes = MEET_EXPERTS.map(function (p) {
    var on = meeting && meeting.data && (meeting.data.pillars || []).indexOf(p[0]) >= 0 ? " checked" : "";
    return '<label class="chk"><input type="checkbox" name="cm-pillar" value="' + p[0] + '"' + on + ">" + p[1] + "</label>";
  }).join("") + '<label class="chk"><input type="checkbox" name="cm-also" value="护士">护士</label><label class="chk"><input type="checkbox" name="cm-also" value="本人">本人</label><label class="chk"><input type="checkbox" name="cm-also" value="家人">家人</label>';
  var meetSave = (actor === "lead" || actor === "nurse") ? btn("care-meeting", "保存这次会议", ' data-person="' + person.id + '"') : "";
  var confirmBtn = actor === "lead" && !confirmed ? btn("care-confirm", "确认这份草稿", ' data-person="' + person.id + '"') : "";
  var nurseBtn = actor === "nurse" && !nurseOk ? btn("care-nurse", "确认和医生有关的部分", ' data-person="' + person.id + '"') : "";
  var optBox = "";
  if (actor === "family") {
    optBox = '<label class="chk"><input type="checkbox" id="cm-opt"' + (opted ? " checked" : "") + ">选择院后健康医疗团队照护会议</label><p>" + btn("care-opt", opted ? "保存：继续选择" : "保存选择", ' data-person="' + person.id + '"') + "</p>" + note("不选也可以。生活方式的团队照护会议仍然有。");
  } else {
    optBox = note(opted ? "本人或家人已选择医疗团队照护会议。" : "医疗团队照护会议还没有被选择。");
  }
  var suggestHtml = "";
  if (opted && actor === "physician") {
    suggestHtml = card("写医疗建议（只有医师）", note("只有医师可以写。本人或家人决定接不接受。只做就医协助，不写改药。") +
      '<label>建议<textarea id="cm-suggest"></textarea></label><p>' + btn("care-suggest", "保存医疗建议", ' data-person="' + person.id + '"') + "</p>");
  }
  var sugRows = suggestions.map(function (s) {
    var d = s.data || {};
    var text = actor === "aide" ? "有一条医疗建议。具体写法只给本人、家人和医师看。" : esc(s.body || "");
    var decide = "";
    if (actor === "family" && d.decision === "pending") {
      decide = btn("care-decide", "接受，做成任务", ' data-person="' + person.id + '" data-id="' + s.id + '" data-accept="1"') +
        btnG("care-decide", "不接受", ' data-person="' + person.id + '" data-id="' + s.id + '" data-accept="0"');
    }
    var state = d.decision === "accepted" ? "已接受" : (d.decision === "declined" ? "未接受" : "待本人或家人决定");
    return '<div class="row">' + text + note(state) + decide + "</div>";
  }).join("");
  var dedup = dedupeCareTasks(pack.tasks || []);
  var tasks = dedup.list.map(function (t) { return careTaskRow(t, person.id, actor); }).join("");
  if (dedup.hidden) tasks = note("有 " + dedup.hidden + " 条重复生成的每日任务（内容、负责人、日期都一样），这里只显示一条。记录本身没有删除。") + tasks;
  var assist = "";
  if (pack.write && actor !== "web") {
    assist = card("就医协助", note("点一个大按钮，就生成一条每日任务。只做就医协助。") +
      ownerSelect("cm-owner", actor === "aide" ? "护工" : (actor === "nurse" ? "护士" : (actor === "family" ? "家人" : "房子负责人"))) +
      '<label>日期<input id="cm-date" type="date" value="' + ymd() + '"></label>' +
      ASSIST.map(function (a) {
        return '<button type="button" class="big" data-act="care-assist" data-person="' + person.id + '" data-assist="' + a[0] + '">' + a[1] + "<small>生成一条每日任务</small></button>";
      }).join(""));
  }
  var addCond = "";
  if (actor === "nurse" || actor === "lead" || actor === "family") {
    addCond = card("记下一种已有情况", note(actor === "family" ? "您可以提出。标记「已有医疗团队照护」要护士或房子负责人确认。" : "护士或房子负责人可以标记已有医疗团队照护。") +
      '<label>名称<input id="cm-cname" placeholder="例如：高血压"></label>' +
      '<label>就诊医生、医院或科室<input id="cm-treat" placeholder="没有就留空，会记成无固定医生"></label>' +
      '<label>控制情况<select id="cm-ctrl"><option value="good">控制良好</option><option value="unstable">不稳定</option><option value="uncontrolled">未控制</option></select></label>' +
      '<label class="chk"><input type="checkbox" id="cm-team">已有医疗团队照护</label>' +
      "<p>" + btn("care-condition", "保存", ' data-person="' + person.id + '"') + "</p>");
  }
  var clear = (actor === "family" || actor === "lead" || actor === "nurse" || actor === "physician" || actor === "aide")
    ? "<p>" + btnG("care-clear", "清掉我加的照护", ' data-person="' + person.id + '"') + "</p>" : "";
  var cHead = hidden + card("照护管理", note("规划稿，待拍板") +
    note("我们是照护管理者（类似家庭医生的统筹角色），不诊断、不开药、不调药；医疗事项只做就医协助。") +
    note("现在的身份：" + esc(careActorZh(actor) || "查看")) + badge);
  var cSummary = card("AI 健康小结", '<div class="sum"><p><b>' + esc(person.display_name) + "</b>" + (age ? " · " + age : "") + " · " + esc(houses) + "</p>" +
      nurseLine + confirmBtn + " " + nurseBtn + "</div>");
  var cCond = card("1 已有情况", note("已知的情况，和谁在照护。控制良好就维持和支持；没有控制好就跟进。") + (condHtml || note("还没有记下。")));
  var cFind = card("2 新情况", note("最多 3 条。已经有医疗团队照护的，这里不再另外提示就医。") + (findings || note("这次没有另外的新发现。")));
  var cPlan = card("3 我们可以直接做的（不需要医生）", note("今天就能开始。") + (planHtml || note("还没有。")));
  var cCoop = card("4 需要和就诊医生/医院配合的", note("等医生意见后再定。我们这边由" + contactWho + "联系。没有护士时，由房子负责人联系，或请本人和家人联系。只做就医协助，不改药。") +
      ((actor === "nurse" || actor === "lead" || actor === "family") ? btn("care-follow", "记下要联系的事", ' data-person="' + person.id + '" data-mode="cooperate" data-label="和就诊医生或医院核对，只做就医协助" data-owner="' + contactWho + '"') : ""));
  var cSource = card("信息来源", note("来自这个人的同一份健康记录，以及正在服务的房子。医疗事项只做就医协助。"));
  var cMeet1 = card("① 生活方式团队照护会议", note("默认都有。勾选这次请哪些支柱的人参加。健康管理师或房子负责人召集，并确认上面的草稿。") + meetBoxes + "<p>" + meetSave + "</p>");
  var cMeet2 = card("② 院后健康医疗团队照护会议", note("可选。由院后健康提供，本人或家属勾选。只有医师写医疗建议。") + optBox);
  var cSug = (sugRows ? card("医师写的医疗建议", sugRows) : "") + suggestHtml;
  var cTasks = card("每日任务", note("约车、预约挂号、陪诊、远程问诊，以及跟进，都在这里。各扇门看的是同一份。") + (tasks || note("还没有。")) + clear);
  var cPlanForm = (actor === "lead" || actor === "nurse" ? card("照护计划里的做法", note("写下这一支柱谁来做、怎么做。不写改药。") +
      '<label>支柱<select id="cm-pillar">' + MEET_EXPERTS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + "</option>"; }).join("") + "</select></label>" +
      ownerSelect("cm-plan-owner", "护工") +
      '<label>做法<input id="cm-approach" placeholder="例如：少盐饮食"></label><p>' + btn("care-plan-form", "保存做法", ' data-person="' + person.id + '"') + "</p>") : "");
  /* 五个标签，和 Helen 同意的样子一样。每个能看照护管理的身份都有标签。 */
  var tabs = {
    overview: cHead + cSummary + cSource,
    health: cCond + cFind + addCond,
    plan: cPlan + cCoop + cPlanForm,
    meet: cMeet1 + cMeet2 + (cSug || card("医师写的医疗建议", note("还没有医疗建议。"))),
    tasks: assist + cTasks
  };
  var names = [["overview", "总览"], ["health", "健康情况"], ["plan", "照护计划"], ["meet", "会议和建议"], ["tasks", "每日任务"]];
  var cur = S.careTab && tabs[S.careTab] !== undefined ? S.careTab : "overview";
  if (S.careTabPerson !== person.id) { cur = "overview"; S.careTab = "overview"; S.careTabPerson = person.id; }
  var bar = '<nav class="care-tabs" aria-label="照护管理分页">' + names.map(function (t) {
    return '<button type="button" class="care-tab' + (t[0] === cur ? " on" : "") + '" data-act="care-tab" data-tab="' + t[0] + '">' + t[1] + "</button>";
  }).join("") + "</nav>";
  return bar + tabs[cur];
}

function careFindings(holo, conditions) {
  var covered = {};
  conditions.forEach(function (c) {
    var d = c.data || {};
    if (d.medical_team && d.system) covered[d.system] = 1;
  });
  var out = [];
  (holo.systems || []).forEach(function (s) {
    if (covered[s.system]) return;
    (s.items || []).forEach(function (it) {
      if (typeof healthHideMed === "function" && healthHideMed(it)) return;
      if (["high", "mid", "low"].indexOf(it.tier) < 0) return;
      if ((it.name || "").indexOf("药") >= 0) return;
      if (typeof healthRecordLocked === "function" && healthRecordLocked(it)) {
        var risk = (typeof healthRiskText === "function") ? healthRiskText(it) : ((it.label && String(it.label).replace(/^\s+|\s+$/g, "")) || "暂无等级");
        out.push({ name: it.name, value: "原始分需授权", sym: risk });
        return;
      }
      out.push({ name: it.name, value: (it.value || "") + (it.unit || ""), sym: it.label || "" });
    });
  });
  return out.slice(0, 3);
}

/* B16：上传规则统一。和「上传照片、视频或文件」用同一套文件类型和说明。 */
var UPLOAD_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,application/pdf,video/mp4,video/quicktime";
var UPLOAD_RULE_TEXT = "可以传照片（jpeg、png、webp、heic）、视频（mp4、mov）或 PDF 文件，每个不超过 25 MB。传不了会写出原因。";

/* B16：任务去重。同一人、同一内容、同一负责人、同一日期、同一状态的每日任务只显示一条（优先保留已上传就诊资料的那条）。只影响显示，不删记录。 */
function dedupeCareTasks(list) {
  var byKey = {};
  var out = [];
  var hidden = 0;
  (list || []).forEach(function (t) {
    var key = [t.body || "", t.owner || "", t.due_on || "", t.assist || "", t.status || ""].join("|");
    if (!(key in byKey)) { byKey[key] = out.length; out.push(t); return; }
    hidden++;
    var kept = out[byKey[key]];
    if (!kept.media_id && t.media_id) out[byKey[key]] = t;
  });
  return { list: out, hidden: hidden };
}
function careTaskRow(t, personId, actor) {
  var visit = !!t.visit;
  var done = t.status === "已完成";
  var src = t.intake_source ? note("来源：" + esc(t.intake_source)) : "";
  var doc = t.doc_kind ? note("就诊资料：" + esc(t.doc_kind)) : "";
  var status = "";
  if (actor === "family" || actor === "lead" || actor === "nurse" || actor === "physician" || actor === "aide") {
    status = ["已预约", "已陪同"].map(function (s) {
      return btnG("care-status", s, ' data-person="' + personId + '" data-entry="' + t.id + '" data-status="' + s + '"');
    }).join(" ");
    if (!visit || t.media_id) status += btnG("care-status", "已完成", ' data-person="' + personId + '" data-entry="' + t.id + '" data-status="已完成"');
  }
  var upload = "";
  if (visit && !done && (actor === "family" || actor === "lead" || actor === "nurse" || actor === "physician" || actor === "aide")) {
    upload = '<label>就诊资料<select id="doc-' + t.id + '"><option>病历</option><option>检查报告</option><option>处方</option></select></label>' +
      '<label>照片、视频或 PDF<input id="file-' + t.id + '" type="file" accept="' + UPLOAD_ACCEPT + '"></label>' +
      btn("care-upload", "上传就诊资料", ' data-person="' + personId + '" data-entry="' + t.id + '"') +
      note(UPLOAD_RULE_TEXT) + note("上传后，这一条就诊任务才算完成。来源记为上传。");
  }
  return '<div class="row"><b>' + esc(t.body || "") + "</b>" +
    note("负责人 " + esc(t.owner || "未填") + (t.due_on ? " · " + esc(t.due_on) : "") + " · " + esc(t.status || "已预约") + (visit ? " · 就诊任务" : "")) +
    doc + src + "<p>" + status + "</p>" + upload + "</div>";
}

async function hospitalInbox(site) {
  var list = [];
  try { list = await rpc("yz_care_inbox", { site: site }) || []; } catch (e) { return ""; }
  if (!list.length) return card("经同意分享过来的人", note("本人或家人同意之后，会出现在这里。"));
  var html = list.map(function (p) {
    var open = '<a class="big" href="#/h/' + site + "/p/" + p.person_id + '/caremgmt">' + esc(p.name) + "<small>" + esc(p.yh_no || "") + "</small></a>";
    var start = p.serving ? "" : btn("care-open", "开始就医协助", ' data-person="' + p.person_id + '" data-site="' + site + '"');
    return '<div class="row">' + open + start + "</div>";
  }).join("");
  return card("经同意分享过来的人", note("只看到同意范围内的人。") + html);
}

async function careStoreFile(file, site, pid) {
  var map = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf", "video/mp4": "mp4", "video/quicktime": "mov" };
  if (!map[file.type]) throw new Error("这个文件类型不能传。请用照片、视频或 PDF。");
  if (file.size > 25 * 1024 * 1024) throw new Error("文件超过 25 MB。");
  var bucket = site ? "yz-test-media" : "yz-family-media";
  var fid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now());
  var path = site ? (site + "/person/" + pid + "/" + fid + "." + map[file.type]) : (pid + "/" + fid + "." + map[file.type]);
  var up = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw up.error;
  var ins = site
    ? await sb.from("yz_media").insert({ institution_id: site, person_id: pid, storage_path: path, mime: file.type, size_bytes: file.size, caption: "就诊资料", uploaded_by: S.uid }).select("id")
    : await sb.from("yz_family_media").insert({ person_id: pid, storage_path: path, mime: file.type, size_bytes: file.size, caption: "就诊资料", uploaded_by: S.uid }).select("id");
  if (ins.error) throw ins.error;
  return ins.data && ins.data[0] && ins.data[0].id;
}

var prevHouseCare = houseHome;
houseHome = async function (site, onlyPeople) {
  var html = await prevHouseCare(site, onlyPeople);
  if (HOUSE[site] && HOUSE[site].type === "hezuo" && S.current && !isFrontDesk(site)) html += await hospitalInbox(site);
  return html;
};

var prevCareAct = onAct;
onAct = async function (act, el) {
  try {
    if (act === "care-noop") return;
    if (act === "care-control") {
      await careSave({ action: "control", person_id: el.getAttribute("data-person"), id: el.getAttribute("data-id"), control: el.getAttribute("data-control") });
      ok("已保存"); render(); return;
    }
    if (act === "care-condition") {
      var team = document.getElementById("cm-team") && document.getElementById("cm-team").checked ? "1" : "0";
      await careSave({ action: "condition", person_id: el.getAttribute("data-person"), name: val("cm-cname"), treating: val("cm-treat"), control: val("cm-ctrl") || "good", medical_team: team });
      ok("已保存"); render(); return;
    }
    if (act === "care-meeting") {
      await careSave({ action: "meeting", person_id: el.getAttribute("data-person"), kind: "lifestyle", pillars: checked("cm-pillar"), also: checked("cm-also") });
      ok("已保存"); render(); return;
    }
    if (act === "care-plan") {
      await careSave({ action: "plan", person_id: el.getAttribute("data-person"), pillar: el.getAttribute("data-pillar"), owner: el.getAttribute("data-owner"), approach: el.getAttribute("data-approach") });
      await careSave({ action: "followup", person_id: el.getAttribute("data-person"), mode: "maintain", owner: el.getAttribute("data-owner"), label: el.getAttribute("data-approach"), progress: "" });
      ok("已写成每日任务"); render(); return;
    }
    if (act === "care-plan-form") {
      await careSave({ action: "plan", person_id: el.getAttribute("data-person"), pillar: val("cm-pillar"), owner: val("cm-plan-owner"), approach: val("cm-approach") });
      ok("已保存"); render(); return;
    }
    if (act === "care-confirm") { await careSave({ action: "confirm", person_id: el.getAttribute("data-person") }); ok("已确认"); render(); return; }
    if (act === "care-nurse") { await careSave({ action: "nurse_ok", person_id: el.getAttribute("data-person") }); ok("已确认"); render(); return; }
    if (act === "care-opt") {
      var on = document.getElementById("cm-opt") && document.getElementById("cm-opt").checked ? "1" : "0";
      await careSave({ action: "opt", person_id: el.getAttribute("data-person"), on: on });
      ok("已保存"); render(); return;
    }
    if (act === "care-suggest") {
      await careSave({ action: "suggest", person_id: el.getAttribute("data-person"), body: val("cm-suggest") });
      ok("已保存"); render(); return;
    }
    if (act === "care-decide") {
      await careSave({ action: "decide", person_id: el.getAttribute("data-person"), id: el.getAttribute("data-id"), accept: el.getAttribute("data-accept"), owner: "护士", due_on: ymd() });
      ok("已保存"); render(); return;
    }
    if (act === "care-follow") {
      var cid = el.getAttribute("data-id") || "";
      var due = cid && document.getElementById("due-" + cid) ? document.getElementById("due-" + cid).value : "";
      if (el.getAttribute("data-mode") !== "maintain" && !due) {
        var when = new Date(); when.setDate(when.getDate() + 7); due = when.toISOString().slice(0, 10);
      }
      await careSave({
        action: "followup", person_id: el.getAttribute("data-person"), condition_id: cid,
        mode: el.getAttribute("data-mode"), label: el.getAttribute("data-label"),
        owner: el.getAttribute("data-owner") || val("cm-owner") || "", due_on: due
      });
      ok("已连到每日任务"); render(); return;
    }
    if (act === "care-assist") {
      if (el.getAttribute("data-busy") === "1") return;
      el.setAttribute("data-busy", "1");
      try { await careSave({ action: "assist", person_id: el.getAttribute("data-person"), assist: el.getAttribute("data-assist"), owner: val("cm-owner"), due_on: val("cm-date") }); }
      finally { el.removeAttribute("data-busy"); }
      ok("已写成每日任务"); render(); return;
    }
    if (act === "care-status") {
      await careSave({ action: "assist_status", person_id: el.getAttribute("data-person"), entry_id: el.getAttribute("data-entry"), status: el.getAttribute("data-status") });
      ok("已保存"); render(); return;
    }
    if (act === "care-upload") {
      var entry = el.getAttribute("data-entry");
      var input = document.getElementById("file-" + entry);
      var file = input && input.files && input.files[0];
      if (!file) return fail("请先选择照片、视频或 PDF。");
      var r = parse();
      var site = r.page === "h" ? r.parts[1] : "";
      if (site === "INS-0005") site = "";
      var mediaId = await careStoreFile(file, site, el.getAttribute("data-person"));
      await careSave({ action: "attach", person_id: el.getAttribute("data-person"), entry_id: entry, media_id: mediaId, doc_kind: val("doc-" + entry) || "病历" });
      ok("已上传，这条就诊任务已完成"); render(); return;
    }
    if (act === "care-open") {
      await careSave({ action: "open_service", person_id: el.getAttribute("data-person"), site_id: el.getAttribute("data-site") });
      ok("已开始"); render(); return;
    }
    if (act === "care-clear") {
      await careSave({ action: "clear_mine", person_id: el.getAttribute("data-person") });
      ok("已清掉您加的内容"); render(); return;
    }
    return prevCareAct(act, el);
  } catch (e) { fail(e); }
};
if (document.getElementById("houses")) render();

/* 照护管理的标签：大按钮，手机上好点。 */
(function () {
  var st = document.createElement("style");
  st.textContent = ".care-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px}.care-tab{min-height:48px;padding:10px 18px;border-radius:24px;border:2px solid #1d6762;background:#fff;color:#1d6762;font-size:17px;font-weight:600;cursor:pointer}.care-tab.on{background:#1d6762;color:#fff}";
  document.head.appendChild(st);
})();
var prevCareTabAct = onAct;
onAct = async function (act, el) {
  if (act === "care-tab") { S.careTab = el.getAttribute("data-tab"); render(); return; }
  return prevCareTabAct(act, el);
};
