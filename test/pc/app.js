"use strict";
/* 以人为中心的测试页。只使用页面上的公开 anon key。 */
var SB_URL = "https://irnienajeojeuorimafh.supabase.co";
var SB_KEY = "sb_publishable_0LNhU4J_kEWdpSyolmxVtQ_rHcRbu3f";
var sb = null;
var HOUSE = {
  "INS-0005": { id: "INS-0005", type: "home", name: "我的家", short: "我的家", org: "", color: "#c47a3a", deep: "#8a4b16", bg: "#fff6ea" },
  "INS-0004": { id: "INS-0004", type: "yizhan", name: "示例驿站（示例店）", short: "驿站", org: "ORG-0002", color: "#1f8a72", deep: "#0f5f50", bg: "#e7f6f1" },
  "INS-0003": { id: "INS-0003", type: "xiaoyuan", name: "示例小院", short: "小院", org: "ORG-0003", color: "#3d7a3a", deep: "#245024", bg: "#eef6ea" },
  "INS-0002": { id: "INS-0002", type: "yanglaoyuan", name: "德善居（德阳店）", short: "德阳", org: "ORG-0001", color: "#1d6762", deep: "#123b3a", bg: "#f3f6f4" },
  "INS-0006": { id: "INS-0006", type: "yanglaoyuan", name: "德善居（绵阳店）", short: "绵阳", org: "ORG-0001", color: "#3d5a80", deep: "#1e334d", bg: "#f2f5f8" },
  "INS-0019": { id: "INS-0019", type: "hezuo", name: "示例·合作医院老年科", short: "合作医院", org: "ORG-0013", color: "#6b3f6b", deep: "#3d2348", bg: "#f7f0f6" }
};
var HOUSE_ORDER = ["INS-0005", "INS-0004", "INS-0003", "INS-0002", "INS-0006", "INS-0019"];
var PILLARS = [["nutrition", "营养"], ["movement", "运动"], ["sleep", "睡眠"], ["stress", "减压"], ["connection", "联结"], ["avoid_risk", "避免危害"], ["cognition", "认知·脑健康"], ["other", "其他"]];
var PERMS = ["see_patients", "see_records", "write_care", "see_dose", "edit_meds", "register", "assess", "upload_media", "see_summary", "send_resource"];
var PERM_ZH = { see_patients: "看名单", see_records: "看档案", write_care: "录照护", see_dose: "看剂量", edit_meds: "改用药", register: "代登记", assess: "做评估", upload_media: "上传", see_summary: "看汇总", send_resource: "发资料" };
var ROLE_ZH = { yuanzhang: "院长", zhanzhang: "站长", xiaoyuan_lead: "小院负责人", nurse: "护士", care_aide: "护工", assessor: "康护评估师", supervisor: "护理主管", physician: "医师", admin: "前台", other: "其他" };
var ITEM_ZH = { family_contacts: "家人联系方式", album: "家族相册和故事", prior_records: "以前房子的照护记录", stories: "故事", profile: "基本资料", health: "健康" };
var SHARE_KEYS = [["profile", "基本资料"], ["health", "健康"], ["album", "相册"], ["stories", "故事"], ["history", "服务历史"]];
var NAMES = { patient: "方示范", family1: "示例·王丽", family2: "示例·方强", director: "示例院长", nurse: "示例护士", care_aide: "示例护工", manager: "示例负责人", lead: "示例平台负责人", webteam: "网站技术团队", supervisor: "示例护理主管", family3: "示例·老伴", counselor: "示例心理咨询师" };
var TAPS = [["manager", "站长／小院负责人", "驿站是站长，小院是负责人"], ["nurse", "护士", "健康驿站和德阳店"], ["care_aide", "护工", "驿站和小院"], ["director", "院长", "德阳店"], ["clerk", "前台", "由总负责人分配到店"], ["family1", "女儿", "我的家"], ["family2", "儿子", "我的家"], ["patient", "本人", "我的家"], ["lead", "总负责人", "查看各店"], ["webteam", "技术团队", "只查看"], ["supervisor", "护理主管", "养老院和驿站"], ["family3", "老伴", "我的家 · 其他家人（不是子女）"], ["counselor", "康护评估师", "示例驿站 · 做评估"]];
var PCOLS = "id,yh_no,display_name,sex,birth_year,contact_phone,institution_id,claimed_by,extra";
var ZH = {
  not_signed_in: "请先登录，再保存。",
  role_not_allowed: "这个身份不能做这件事。",
  house_lead_only: "只有这座房子的负责人可以这样做。",
  cannot_set_self: "不能改自己的权限。",
  cannot_assign_self: "不能给自己分配岗位。",
  red_line: "这一项按规则不能打开。",
  licence_required: "这份评估「需授权」，现在不能填写。",
  assess_nurse_or_assessor_only: "评估由康护评估师和护士录入。",
  org_admin_only: "只有总负责人可以分配岗位。",
  bad_dates: "结束日期不能早于开始日期。",
  consenter_must_be_you: "同意人必须是您自己。",
  nothing_selected: "请至少勾一项。",
  pick_contacts: "请勾选要分享的家人。",
  name_required: "请填写姓名。",
  confirm_name_mismatch: "姓名和已有记录对不上，没有连。",
  confirm_phone_required: "请填写本人说的电话。",
  confirm_phone_mismatch: "电话和已有记录对不上，没有连。",
  consent_by_required: "请选择是谁同意的。",
  consent_self_agent_or_child_only: "只有本人、本人登记的代理人或子女能签名同意或不同意。",
  dose_only_by_give_dose: "发药只能用「发这一剂」记下。",
  aide_remind_only: "在健康驿站和我的家，护工只提醒吃药，不发药，也看不到药名和剂量。",
  repeat_nurse_only: "「今天再发一次」只有护士、护理主管或医师可以做。",
  invite_self_agent_or_child_only: "只有本人或本人登记的代理人可以邀请或取消邀请技术团队。",
  invite_self_or_agent_only: "只有本人或本人登记的代理人可以邀请或取消邀请技术团队。",
  hospital_only: "只有合作医院可以办理出院转回。",
  bad_target: "请选择要转到的服务房子。",
  dose_already_given_today: "这种药今天已经发过了。要再发一次，请再确认一次。",
  revoke_self_agent_or_child_only: "这份同意只能由本人、本人登记的代理人或子女撤回。",
  override_self_or_agent_only: "只有本人或本人登记的代理人能不同意这次签名。",
  already_overridden: "这次签名已经处理过了。",
  family_cannot_edit_identity: "家人不能直接改姓名和出生年，请用「申请更正」。",
  nothing_to_correct: "请填写和现在不一样的姓名或出生年。",
  correction_already_pending: "您已经提交过一条申请，还在等核对。",
  bad_birth_year: "出生年不对，请再看一次。",
  staff_only: "只有负责人或护士能核对更正。",
  request_not_pending: "这条申请已经处理过了。",
  revoke_self_or_agent_only: "这份同意只能由本人或本人登记的代理人撤回。",
  self_only: "只有本人能登记代理人。",
  agent_must_be_family: "代理人要从连在一起的家人里选。",
  agent_has_no_login: "这位家人还没有登录账号，不能当代理人。",
  identity_check_failed: "出生年份对不上，请再看一次。",
  claim_not_found: "没有这个认领口令。",
  already_registered_self: "您在这座房子已经登记过自己。",
  not_your_patient: "不是这座房子正在服务的人。",
  no_access: "没有查看权限。",
  not_family: "不是家人。",
  not_found: "没有找到。",
  manager_only: "只有负责人可以重置整座房子。",
  unknown_house: "没有这座房子。",
  unknown_employee: "没有这位员工。",
  bad_role: "岗位不对。",
  bad_perm: "没有这一项。",
  not_staff_here: "这位员工不在这座房子。",
  already_serving: "已经在服务。",
  already_ended: "服务已经结束。",
  consent_required: "需要本人或家人先同意。",
  request_not_pending: "这条请求已经处理过。",
  bad_expiry: "有效期没有选对。",
  expiry_required: "请填写日期。",
  contact_not_family: "勾选的人不是家人。",
  consenter_not_family: "同意人不是家人。",
  bad_item: "这一项不能分享。",
  duplicate_person: "已有同名、同一出生年的人。",
  site_required: "请选择至少一座房子。",
  bad_work_type: "请选全职或兼职。",
  lead_only: "只有负责人可以看这份名单。"
};
var S = { ready: false, lastSite: "", authorNames: {}, current: null, uid: "", webteam: false, lead: false, familySide: false, aide: false, roles: [], allRoles: [], settings: [], access: [], err: "", flash: "", dup: null, lastReg: null, seq: 0, mine: null, pillar: "", vis: "public" };

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
function ymd() { return new Date().toISOString().slice(0, 10); }
/* 时间一律按中国时间（Asia/Shanghai）显示，例如「12月14日 15:30」。 */
var LEGACY_ITEMS = { "morning-care": "起床洗漱", "protein-drink": "晨间温饮", "breakfast-prep": "备早餐", "get-up": "到客厅坐坐", "breakfast": "早餐", "breathing": "饭后休息", "exercise-a": "室内慢走", "water-relief": "休息饮水", "cognitive-1": "益智活动", "sunlight": "窗边坐一坐", "lunch": "午餐", "nap": "午休", "wake-water": "起床饮水", "exercise-b": "坐位活动", "cognitive-2": "音乐或分类", "social": "聊天时间", "snack": "茶点", "light-chores": "轻家务", "evening-activity": "晚间活动", "dinner-prep": "做晚饭", "dinner": "晚餐", "wash-relax": "洗漱", "bed-check": "上床", "night-1": "夜间平安查看 ①", "night-2": "夜间平安查看 ②" };
function showBody(b) {
  var t = String(b || "");
  t = t.replace(/^(今日照护打勾|晨间清单)：([a-z]+[-_][a-z0-9-]*)$/, function (m, k, code) { return k + "：" + (LEGACY_ITEMS[code] || "一项照护"); });
  t = t.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "");
  t = t.replace("已发药（剂量只在发药时显示）", "已发药");
  return t;
}
function when(iso) {
  if (!iso) return "";
  var d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso).slice(0, 16);
  try {
    var parts = {};
    new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
    var thisYear = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric" }).format(new Date()).replace(/\D/g, "");
    return (parts.year && parts.year !== thisYear ? parts.year + "年" : "") + parts.month + "月" + parts.day + "日 " + parts.hour + ":" + parts.minute;
  } catch (e) { return String(iso).slice(0, 16).replace("T", " "); }
}
/* 一句近况里不显示认领口令（口令只在登记结果里给登记的人看一次）。 */
function cleanNote(t) {
  return String(t || "").replace(/[，,、;；\s]*认领口令\s*[A-Za-z0-9-]+/g, "").replace(/[，,、;；\s]*出生年\s*\d{4}/g, "").replace(/^[，,、;；\s]+|[，,、;；\s]+$/g, "");
}
var AUTHOR_ROLE_ZH = { family: "家人", patient: "本人", manager: "负责人" };
function roleZhOf(code) { return ROLE_ZH[code] || AUTHOR_ROLE_ZH[code] || ""; }
async function loadAuthors(list) {
  var ids = [];
  (list || []).forEach(function (e) { var a = e.author_id || e.uploaded_by; if (a && !(a in S.authorNames) && ids.indexOf(a) < 0) ids.push(a); });
  if (!ids.length) return;
  try {
    var got = await rpc("yz_author_names", { ids: ids });
    ids.forEach(function (id) { S.authorNames[id] = ""; });
    (got || []).forEach(function (g) { S.authorNames[g.user_id] = g.name || ""; });
  } catch (e) { /* 名字读不到时只写岗位 */ }
}
/* 规则 19：每条记录写明是谁记的（姓名、岗位）和中国时间。 */
function byLine(e) {
  var role = roleZhOf(e.author_role);
  var name = (e.author_id && S.authorNames[e.author_id]) || "";
  if (!name && e.author_id && e.author_id === S.uid && S.current) name = S.current.name;
  var who = [name, role].filter(Boolean).join(" · ") || "记录人未写明";
  return "记录人：" + who + (e.created_at ? " · " + when(e.created_at) + "（北京时间）" : "");
}
function errText(err) {
  var raw = !err ? "没有成功" : (typeof err === "string" ? err : [err.message, err.details, err.hint].filter(Boolean).join(" "));
  var hit = "";
  Object.keys(ZH).forEach(function (k) { if (raw.indexOf(k) >= 0) hit = k; });
  return (hit && ZH[hit]) || raw || "没有成功";
}
function toast(msg) {
  var el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.classList.remove("fade");
  void el.offsetWidth;
  el.classList.add("fade");
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { el.hidden = true; el.classList.remove("fade"); }, 2000);
}
function fail(err, where) {
  var msg = (where ? where + "：" : "") + errText(err);
  S.err = msg;
  toast(msg);
  var app = document.getElementById("app");
  if (!app) return;
  var old = app.querySelector(".errline");
  if (old) old.remove();
  app.insertAdjacentHTML("afterbegin", '<section class="card errline"><h2>请看一下</h2><p>' + esc(msg) + "</p></section>");
}
function clearNotices() {
  S.err = ""; S.flash = "";
  var t = document.getElementById("toast");
  if (t) { clearTimeout(toast._t); t.hidden = true; t.classList.remove("fade"); }
  var line = document.querySelector("#app .errline");
  if (line) line.remove();
}
function ok(msg) { S.err = ""; S.flash = "<p><b>" + esc(msg || "已保存") + "</b></p>"; toast(msg || "已保存"); }
function isFrontDesk(site) { var row = roleRow(site); return !!(row && row.house_role === "admin"); }
function focusSites() {
  var ids = [];
  S.roles.forEach(function (r) { if ((r.site_id === "INS-0004" || r.site_id === "INS-0003") && ids.indexOf(r.site_id) < 0) ids.push(r.site_id); });
  return ids;
}
function parse() {
  var raw = (location.hash || "#/enter").replace(/^#/, "");
  var q = {};
  var cut = raw.split("?");
  if (cut[1]) cut[1].split("&").forEach(function (kv) { var p = kv.split("="); q[decodeURIComponent(p[0] || "")] = decodeURIComponent(p[1] || ""); });
  var parts = cut[0].replace(/^\//, "").split("/").filter(Boolean);
  return { page: parts[0] || "enter", parts: parts, q: q };
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function card(title, body) { return '<section class="card"><h2>' + title + "</h2>" + body + "</section>"; }
function note(t) { return '<p class="note">' + t + "</p>"; }
function btn(act, label, extra) { return '<button type="button" class="btn" data-act="' + act + '"' + (extra || "") + ">" + label + "</button>"; }
function btnG(act, label, extra) { return '<button type="button" class="btn g" data-act="' + act + '"' + (extra || "") + ">" + label + "</button>"; }
function sexZh(v) { return v === "f" ? "女" : (v === "m" ? "男" : ""); }
function houseName(id) { return (HOUSE[id] && HOUSE[id].name) || id || ""; }
function alive(r) { var t = ymd(); return r && !r.deleted_at && r.starts_on <= t && (!r.ends_on || r.ends_on >= t); }
function defaultPerm(role, perm, houseType) {
  var okRed = true;
  if (perm === "edit_meds") okRed = role === "nurse" || role === "supervisor" || role === "physician";
  if ((role === "admin" || role === "other") && ["see_records", "see_dose", "edit_meds", "assess"].indexOf(perm) >= 0) okRed = false;
  if (role === "care_aide" && perm === "see_dose") okRed = false;
  if (role === "care_aide" && perm === "assess") okRed = false; /* 护工不做评估，锁死 */ /* 红线：护工的看剂量锁死，只能在发这一剂时看那一剂 */
  if (!okRed) return false;
  if (role === "yuanzhang" || role === "zhanzhang" || role === "xiaoyuan_lead") return perm !== "edit_meds";
  if (role === "nurse" || role === "supervisor" || role === "physician") return perm !== "see_summary";
  if (role === "assessor") return ["see_patients", "see_records", "write_care", "assess", "upload_media", "send_resource"].indexOf(perm) >= 0;
  if (role === "care_aide") return ["see_patients", "see_records", "write_care", "upload_media"].indexOf(perm) >= 0 || (perm === "register" && (houseType === "yizhan" || houseType === "xiaoyuan"));
  if (role === "admin") return ["see_summary", "see_patients", "register", "upload_media"].indexOf(perm) >= 0;
  return perm === "upload_media";
}
function roleRow(site) { var hit = null; S.roles.forEach(function (r) { if (r.site_id === site) hit = r; }); return hit; }
function perm(site, key) {
  var row = roleRow(site);
  if (!row) return false;
  var val = defaultPerm(row.house_role, key, HOUSE[site] ? HOUSE[site].type : "");
  if (row.house_role === "care_aide" && key === "see_dose") return false;
  if (key === "edit_meds" && ["nurse", "supervisor", "physician"].indexOf(row.house_role) < 0) return false;
  S.settings.forEach(function (s) { if (s.site_id === site && s.perm === key) val = !!s.allowed; });
  /* 决定 12：评估只由康护评估师和护士录入。设置里的开关不能把这一项重新打开。护工的锁也在这之后，避免被覆盖。 */
  if (key === "assess" && ["nurse", "assessor"].indexOf(row.house_role) < 0) return false;
  if (row.house_role === "care_aide" && key === "assess") return false;
  return val;
}
function isHouseLead(site) { var row = roleRow(site); return !!(row && ["yuanzhang", "zhanzhang", "xiaoyuan_lead"].indexOf(row.house_role) >= 0); }
function ro() { return !!(S.webteam || S.lead); }
function whoZh() {
  if (!S.current) return "";
  var login = S.current.login;
  if (login === "webteam") return "技术团队";
  if (login === "lead") return "总负责人";
  if (login === "director") return "院长";
  if (login === "manager") { var cur = currentSite(); return (cur === "INS-0003" || (!cur && !roleRow("INS-0004"))) ? "小院负责人" : "站长"; }
  if (login === "nurse") return "护士";
  if (login === "care_aide") return "护工";
  if (login === "family1") return "女儿";
  if (login === "family2") return "儿子";
  if (login === "patient") return "本人";
  if (login === "clerk") return "前台";
  if (login === "supervisor") return "护理主管";
  if (login === "family3") return "家人";
  if (login === "counselor") return "康护评估师";
  return "已登录";
}
function currentSite() {
  var r = parse();
  if (r.page === "h" && HOUSE[r.parts[1]]) return r.parts[1];
  return S.lastSite && roleRow(S.lastSite) ? S.lastSite : "";
}
function defaultSite() {
  if (S.lastSite && roleRow(S.lastSite)) return S.lastSite;
  if (S.lead) return "INS-0002";
  if (S.current && S.current.login === "director") return "INS-0002";
  if (S.current && S.current.login === "manager") return roleRow("INS-0004") ? "INS-0004" : "INS-0003";
  if (roleRow("INS-0002")) return "INS-0002";
  return (S.roles[0] && S.roles[0].site_id) || "INS-0004";
}
function canOpenHouse(site) {
  if (!S.current) return site === "INS-0005" || false;
  if (S.webteam) return true;
  if (S.familySide) return site === "INS-0005";
  if (S.lead) return site !== "INS-0005";
  return !!roleRow(site);
}

async function rows(table, opt) {
  opt = opt || {};
  var q = sb.from(table).select(opt.select || "*");
  (opt.eq || []).forEach(function (p) { q = q.eq(p[0], p[1]); });
  (opt.nulls || []).forEach(function (c) { q = q.is(c, null); });
  if (opt.in) q = q.in(opt.in[0], opt.in[1]);
  if (opt.order) q = q.order(opt.order, { ascending: !!opt.asc });
  if (opt.limit) q = q.limit(opt.limit);
  var res = await q;
  if (res.error) throw res.error;
  return res.data || [];
}
async function rpc(name, args) {
  var res = await sb.rpc(name, args || {});
  if (res.error) throw res.error;
  return res.data;
}
async function refreshIdentity() {
  S.mine = null;
  var sess = await sb.auth.getSession();
  var user = sess.data.session && sess.data.session.user;
  if (!user) { S.current = null; S.uid = ""; S.webteam = false; S.lead = false; S.familySide = false; S.aide = false; S.roles = []; S.access = []; return; }
  S.uid = user.id;
  var login = String(user.email || "").toLowerCase().split("@")[0];
  S.current = { login: login, name: NAMES[login] || "已登录" };
  var got = await Promise.all([
    sb.from("yz_staff_roles").select("*").is("deleted_at", null),
    sb.from("yz_access_settings").select("*").is("deleted_at", null),
    sb.from("yz_access").select("person_id,kind"),
    sb.from("yz_platform_roles").select("platform_role,user_id").eq("user_id", user.id).is("deleted_at", null),
    sb.from("yz_org_admins").select("org_id,user_id").eq("user_id", user.id).is("deleted_at", null)
  ]);
  S.allRoles = (got[0].data || []);
  S.roles = S.allRoles.filter(function (r) { return r.user_id === S.uid && alive(r); });
  S.settings = (got[1].data || []).filter(function (s) { return s.user_id === S.uid; });
  S.access = got[2].data || [];
  try {
    var mergedIds = S.access.map(function (a) { return a.person_id; });
    if (mergedIds.length) {
      var mrows = await rows("yz_people", { select: "id,merged_into", in: ["id", mergedIds] });
      var visible = {};
      mrows.forEach(function (m) { visible[m.id] = 1; });
      var out = [];
      for (var ai = 0; ai < S.access.length; ai++) {
        var acc = S.access[ai];
        if (!visible[acc.person_id]) {
          var rp = null;
          try { rp = await rpc("yz_resolve_person", { person: acc.person_id }); } catch (e2) { rp = null; }
          if (rp && rp !== acc.person_id) acc = { person_id: rp, kind: acc.kind };
        }
        if (!out.some(function (o) { return o.person_id === acc.person_id && o.kind === acc.kind; })) out.push(acc);
      }
      S.access = out;
    }
  } catch (e3) { /* 照旧 */ }
  S.webteam = (got[3].data || []).some(function (r) { return r.user_id === S.uid && r.platform_role === "webteam"; });
  S.orgIds = (got[4].data || []).map(function (r) { return r.org_id; });
  S.lead = login === "lead";
  S.familySide = login === "patient" || login === "family1" || login === "family2" || login === "family3" ||
    (!S.webteam && !S.lead && !(S.roles || []).length && (S.access || []).length > 0 && ["family", "patient"].indexOf((S.accountRole || "")) >= 0);
  S.aide = login === "care_aide";
}
async function myPeople() {
  if (S.mine) return S.mine;
  var ids = [];
  S.access.forEach(function (a) { if (ids.indexOf(a.person_id) < 0) ids.push(a.person_id); });
  S.mine = ids.length ? await rows("yz_people", { select: PCOLS, in: ["id", ids], nulls: ["deleted_at"] }) : [];
  return S.mine;
}
function mySelf(list) {
  var selfIds = {};
  S.access.forEach(function (a) { if (a.kind === "self") selfIds[a.person_id] = 1; });
  var home = null, any = null;
  (list || []).forEach(function (p) {
    if (!selfIds[p.id]) return;
    any = any || p;
    if (p.institution_id === "INS-0005") home = p;
  });
  return home || any;
}
async function logPerson(id) {
  if (!S.webteam || !id) return;
  try { await rpc("yz_log_view", { person: id, what: "person_page", details: {} }); } catch (e) { /* 记录失败不挡住查看 */ }
}
async function loadSite(site) {
  var people = await rows("yz_people", { select: PCOLS, nulls: ["deleted_at"] });
  var services = await rows("yz_services", { select: "id,person_id,site_id,service_type,starts_on,ends_on,status", eq: [["site_id", site]], nulls: ["deleted_at"] });
  var by = {};
  people.forEach(function (p) { if (p.institution_id === site) by[p.id] = p; });
  var missing = [];
  services.forEach(function (s) { if (!by[s.person_id]) missing.push(s.person_id); });
  if (missing.length) {
    var more = await rows("yz_people", { select: PCOLS, in: ["id", missing] });
    more.forEach(function (p) { by[p.id] = p; });
  }
  var list = Object.keys(by).map(function (id) { return by[id]; });
  list.sort(function (a, b) { return String(a.display_name).localeCompare(String(b.display_name), "zh"); });
  return { people: list, services: services };
}
function svcOf(pack, pid) {
  var hit = null;
  (pack.services || []).forEach(function (s) { if (s.person_id === pid) { if (!hit || s.status === "current") hit = s; } });
  return hit;
}
function currentPeople(pack) {
  var t = ymd();
  var ids = {};
  pack.services.forEach(function (s) {
    if (s.status === "current" && s.starts_on <= t && (!s.ends_on || s.ends_on >= t)) ids[s.person_id] = 1;
  });
  return pack.people.filter(function (p) { return ids[p.id]; });
}
function endedPersonLine(p, svc) {
  var claim = p.claimed_by ? "已认领" : "待认领";
  var when = svc && svc.ends_on ? " · " + esc(svc.ends_on) + " 结束" : "";
  return "<b>" + esc(p.display_name) + "</b><small>" + (p.yh_no ? "编号 " + esc(p.yh_no) + " · " : "") + claim + " · 已结束" + when + "</small>";
}
function personLine(p, svc) {
  var st = svc ? (svc.status === "current" ? "目前" : "已结束") : "";
  var claim = p.claimed_by ? "已认领" : "待认领";
  return "<b>" + esc(p.display_name) + "</b><small>" + (p.yh_no ? "编号 " + esc(p.yh_no) + " · " : "") + claim + (st ? " · " + st : "") + "</small>";
}
function illu(type) {
  var roof = type === "home" ? "#f6d7a8" : (type === "xiaoyuan" ? "#b7d7a8" : (type === "yizhan" ? "#9fd7c9" : "#c5d4e8"));
  return '<svg width="168" height="96" viewBox="0 0 168 96" aria-hidden="true"><ellipse cx="84" cy="86" rx="70" ry="8" fill="rgba(0,0,0,.15)"/><path d="M24 78 V46 L84 18 L144 46 V78 Z" fill="' + roof + '" stroke="#fff" stroke-width="3"/><rect x="70" y="52" width="28" height="26" rx="3" fill="#fff"/><rect x="40" y="50" width="18" height="14" rx="2" fill="#fff"/><rect x="110" y="50" width="18" height="14" rx="2" fill="#fff"/></svg>';
}

function gate(msg) { return card(S.current ? "这里进不去" : "请先登录", "<p>" + esc(msg) + "</p>" + '<p>' + (S.current ? '<a class="btn" href="' + homeHash() + '">回到我的首页</a>' : '<a class="btn" href="#/enter">去登录</a>') + ' <a class="btn g" href="#/resources">看公开资源</a></p>'); }
function errBox() { return S.err ? card("请看一下", "<p>" + esc(S.err) + "</p>") : ""; }
function flashBox() { var f = S.flash; S.flash = ""; return f ? card("结果", f) : ""; }

function enterPage() {
  var taps = TAPS.map(function (t) {
    return '<button type="button" class="big" data-act="tap" data-login="' + t[0] + '"><span>' + t[1] + "<small>" + t[2] + " · 试用密码 Demo1234</small></span></button>";
  }).join("");
  var who = S.current ? card("现在的身份", "<p>" + esc(whoZh()) + " · " + esc(S.current.name) + "</p><p>" + btn("signout", "退出") + ' <a class="btn g" href="' + homeHash() + '">进入首页</a></p>') : "";
  return who + card("一点进入", note("密码都是 Demo1234。点下去就进入这个身份的首页。请只填虚构资料。") + taps) + card("认领", note("别人代登记之后，用口令和出生年份认领。") + '<p><a class="btn" href="#/claim">去认领</a></p>');
}
function homeHash() {
  if (!S.current) return "#/enter";
  if (S.webteam) return "#/web";
  if (S.lead) return "#/summary";
  if (S.familySide) return "#/home";
  var sites = workSites();
  if (!sites.length) return "#/unassigned";
  if (sites.length >= 2) return "#/pick";
  return "#/h/" + sites[0];
}
function workSites() {
  var ids = [];
  ["INS-0004", "INS-0003", "INS-0002", "INS-0006", "INS-0019"].forEach(function (id) {
    if (roleRow(id)) ids.push(id);
  });
  return ids;
}
function pickPage() {
  var focus = workSites();
  var buttons = focus.map(function (id) {
    var row = roleRow(id);
    var job = row && row.house_role === "admin" ? "前台" : (ROLE_ZH[row && row.house_role] || whoZh());
    return '<a class="big" href="#/h/' + id + '">' + esc(HOUSE[id].short) + "<small>" + esc(HOUSE[id].name) + " · 您是" + esc(job) + "</small></a>";
  }).join("");
  return card("先选一座房子", note("点一座房子，再看全部人。") + buttons);
}
function unassignedPage() {
  return card("还没有分到房子", "<p>您还没有被分到健康驿站或社区养老小院。</p>" + note("请让总负责人先把您分配成前台、护士或护工。分好之后，重新点一次您的身份。"));
}

function pillarName(code) {
  var name = "其他";
  PILLARS.forEach(function (p) { if (p[0] === code) name = p[1]; });
  return name;
}
async function resourcePage() {
  var tools = await rows("yz_assessment_tools", { select: "code,name_zh,pillar,measures,citation,licence_tag,visibility,show_items", order: "sort", asc: true });
  var res = await rows("yz_resources", { select: "id,pillar,kind,title,summary,body,visibility,licence_tag", nulls: ["deleted_at"], order: "title", asc: true });
  var q = parse().q;
  var vis = q.vis === "internal" ? "internal" : "public";
  var pillar = q.pillar || "";
  var staffish = S.current && !S.familySide;
  if (!staffish) vis = "public";
  if (q.tool) {
    var tool = null;
    tools.forEach(function (t) { if (t.code === q.tool) tool = t; });
    if (!tool || (tool.visibility !== "public" && !staffish)) return gate("这份资料现在看不到。");
    var lock = tool.code === "gbt42195" ? note("标准文本有版权，这里不列出题目。评估页可以记录在别处做好的官方评估结果。") : (!tool.show_items ? note("「需授权」。内部：表格不公开，现在不能填写。") : note(esc(tool.licence_tag || "可以看。")));
    return card(esc(tool.name_zh), note(pillarName(tool.pillar) + " · " + (tool.visibility === "public" ? "公开" : "内部")) + note("测量：" + esc(tool.measures || "")) + note("出处：" + esc(tool.citation)) + lock + '<p><a class="big" href="#/resources?vis=' + vis + (pillar ? "&pillar=" + pillar : "") + '">返回资料列表</a></p>');
  }
  if (q.item) {
    var item = null;
    res.forEach(function (t) { if (t.id === q.item) item = t; });
    if (!item || item.kind === "assessment_tool" || (item.visibility !== "public" && !staffish)) return gate("这份资料现在看不到。");
    return card(esc(item.title), note(pillarName(item.pillar)) + note(esc(item.summary || "")) + (item.body ? "<p>" + esc(item.body) + "</p>" : "") + (item.licence_tag ? note(esc(item.licence_tag)) : "") + '<p><a class="big" href="#/resources?vis=' + vis + (pillar ? "&pillar=" + pillar : "") + '">返回资料列表</a></p>');
  }
  var tabs = '<a class="big" href="#/resources?vis=public">公开资料<small>谁都能看，没有个人资料</small></a>';
  if (staffish) tabs += '<a class="big" href="#/resources?vis=internal">内部资料<small>只给工作人员</small></a>';
  var pills = '<a class="big half" href="#/resources?vis=' + vis + '">全部</a>' + PILLARS.map(function (p) {
    return '<a class="big half" href="#/resources?vis=' + vis + "&pillar=" + p[0] + '">' + p[1] + "</a>";
  }).join("");
  function showRow(v, p) { return v === vis && (!pillar || p === pillar); }
  var toolHtml = tools.filter(function (t) { return showRow(t.visibility, t.pillar); }).map(function (t) {
    var sub = pillarName(t.pillar) + " · " + (t.code === "gbt42195" ? "只记录在别处做好的官方评估结果，不列出题目" : (!t.show_items ? "「需授权」，不列出具体问题" : "可以看"));
    return '<a class="big" href="#/resources?vis=' + vis + "&tool=" + encodeURIComponent(t.code) + '">' + esc(t.name_zh) + "<small>" + sub + "</small></a>";
  }).join("");
  var resHtml = res.filter(function (t) {
    if (t.kind === "assessment_tool") return false;
    return showRow(t.visibility, t.pillar);
  }).map(function (t) {
    return '<a class="big" href="#/resources?vis=' + vis + "&item=" + t.id + '">' + esc(t.title) + "<small>" + esc(t.summary || pillarName(t.pillar)) + "</small></a>";
  }).join("");
  var add = "";
  var canAdd = S.current && !S.webteam && (S.lead || S.roles.some(function (r) { return ["yuanzhang", "zhanzhang", "xiaoyuan_lead"].indexOf(r.house_role) >= 0; }));
  if (canAdd) {
    var opts = PILLARS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + "</option>"; }).join("");
    add = card("新增资料", note("资源库不放任何人的个人资料。") + '<label>标题<input id="rs-title"></label><label>一句说明<input id="rs-summary"></label><label>支柱<select id="rs-pillar">' + opts + '</select></label><label>谁能看<select id="rs-vis"><option value="public">公开</option><option value="internal">内部</option></select></label><p>' + btn("res-add", "保存资料") + "</p>");
  }
  var send = "";
  if (S.current && !ro() && S.roles.some(function (r) { return perm(r.site_id, "send_resource"); })) {
    send = card("发给某位老人", note("发出的记录只出现在那个人的本店页面。") + '<label>哪一条资料<select id="rs-send-id"><option value="">请选</option>' + res.map(function (t) { return '<option value="' + t.id + '">' + esc(t.title) + "</option>"; }).join("") + '</select></label><label>哪座房子<select id="rs-send-site">' + S.roles.filter(function (r) { return perm(r.site_id, "send_resource"); }).map(function (r) { return '<option value="' + r.site_id + '">' + esc(houseName(r.site_id)) + "</option>"; }).join("") + '</select></label><p>' + btn("res-pick", "选择老人") + "</p>");
  }
  return card("资源库", note("公开的谁都能看。内部的只给工作人员。这里没有按人存放的私人卡片。") + tabs + pills) + card("评估工具", toolHtml || note("这一栏还没有。")) + card("资料", resHtml || note("这一栏还没有。")) + add + send + (S.sendPeople ? card("选一位老人", S.sendPeople) : "");
}

/* one-time test codes: [token, birth year, sample person]. 示例·孙奶奶's old code YZ-DEMO-XY01 is used up; fresh code YZ-DEMO-XY02 (migration 21). */
var CLAIM_DEMOS = [["YZ-DEMO-XY02", "1945", "示例·孙奶奶"], ["YZ-DEMO-ZY01", "1938", "示例·赵爷爷"], ["YZ-DEMO-ZN01", "1942", "示例·周奶奶"], ["YZ-DEMO-WY01", "1945", "示例·吴爷爷"], ["YZ-DEMO-P001", "1984", "示例客户 P001"], ["YZ-DEMO-ZY02", "1941", "示例·周爷爷"], ["YZ-DEMO-DY01", "1940", "示例·李奶奶"]];
async function claimPage(preset) {
  if (S.current && !S.familySide) return gate("认领由本人或家人来做。");
  return card("认领", note("输入口令和出生年份。年份不对会直接告诉您。") +
    '<label>口令<input id="claim-token" value="' + esc(preset || "") + '"></label><label>出生年份<input id="claim-year" inputmode="numeric"></label><p>' +
    btn("claim", "认领") + "</p><p>" + CLAIM_DEMOS.map(function (d) { return btnG("claim-fill", "填入 " + d[2], ' data-token="' + d[0] + '" data-year="' + d[1] + '"'); }).join(" ") + "</p>" +
    note("点一个名字，口令和出生年份会自动填好。每个口令只能用一次，用过就换下一个。只用家人或本人的账号认领（员工不能认领）。"));
}

async function allHousesPage() {
  var list = await rpc("yz_all_houses", {});
  var intro = S.webteam
    ? card("全部房子", note("技术团队可以查看每一座服务房子和老人的页面。我的家的页面、照片和视频，只有本人或本人登记的代理人邀请以后才能看。打开一个人的页面时，这次查看会被记下。不能分配岗位，也不能改用药。") + '<p><a class="btn" href="#/audit">审计日志</a></p>')
    : card("各店总览", note("总负责人只看各店的总数，不看姓名、记录和剂量。家人自己的页面和故事不在这里。"));
  var rank = { "INS-0004": 0, "INS-0003": 1, "INS-0002": 2, "INS-0006": 3, "INS-0005": 4 };
  var ordered = (list || []).slice().sort(function (a, b) { return (rank[a.site_id] == null ? 9 : rank[a.site_id]) - (rank[b.site_id] == null ? 9 : rank[b.site_id]); });
  var html = intro;
  ordered.forEach(function (h) {
    var body = note("正在服务 " + h.services_current + " 人 · 一共 " + h.people + " 人");
    if (h.site_id === "INS-0005" && S.lead && !S.webteam) body += note("家人自己的页面和故事不在这里。");
    else if (S.lead && !S.webteam) body += note("员工 " + (h.staff_active || 0) + " 人 · 记录 " + (h.entries || 0) + " 条 · 评估 " + (h.assessments || 0) + " 次");
    else body += '<a class="big" href="#/h/' + h.site_id + '">打开' + esc(h.display_name) + "</a>";
    html += card(esc(h.display_name), body);
  });
  if (S.lead) html += card("测试数据", note("重置会把示例数据恢复，并删掉这次测试新加的内容。") + "<p>" + btn("reset-all", "重置测试数据") + "</p>");
  return html;
}

async function summaryPage() {
  if (S.webteam) return allHousesPage();
  if (S.lead) return allHousesPage();
  var list = await rpc("yz_org_summary", {});
  var html = card("运营汇总", note("这里是数字，不写姓名，也不写健康记录。"));
  (list || []).forEach(function (h) {
    html += card(esc(h.display_name), note("在服务 " + h.patients_current + " · 已结束 " + h.services_ended + " · 在岗 " + h.staff_active + " · 兼职 " + h.part_time_active + " · 待同意 " + h.pending_requests + " · 近 30 天评估 " + h.assessments_30d) + '<p><a class="btn" href="#/h/' + h.site_id + '">打开这座房子</a></p>');
  });
  if (!list || !list.length) html += card("汇总", note("这个身份看不到汇总。"));
  return html;
}

async function rolesPage() {
  if (S.webteam) return gate("技术团队不能分配岗位。");
  if (!S.lead) return gate("只有总负责人可以分配岗位。");
  var dir = await rpc("yz_staff_directory", {});
  var picks = (dir || []).filter(function (d) { return d.user_id !== S.uid; }).map(function (d) {
    return '<button type="button" class="btn g" data-act="pick-user" data-id="' + d.user_id + '">' + esc(d.name || "员工") + "</button>";
  }).join("");
  var sites = HOUSE_ORDER.filter(function (id) { return id !== "INS-0005"; }).map(function (id) {
    return '<label class="chk"><input type="checkbox" name="role-site" value="' + id + '">' + esc(HOUSE[id].short) + "</label>";
  }).join("");
  var roleOpts = Object.keys(ROLE_ZH).map(function (k) { return '<option value="' + k + '">' + ROLE_ZH[k] + "</option>"; }).join("");
  var chosen = S.pickUser ? note("已选一位员工") : note("先点一位员工。不能选自己。");
  var form = card("分配岗位", chosen + picks + sites + '<label>岗位<select id="role-name">' + roleOpts + '</select></label><label>全职或兼职<select id="role-work"><option value="full_time">全职</option><option value="part_time">兼职</option></select></label><label>开始<input id="role-start" type="date" value="' + ymd() + '"></label><label>结束（兼职请填写）<input id="role-end" type="date"></label><p>' + btn("role-save", "保存分配") + "</p>");
  var mine = S.allRoles.filter(alive);
  var names = {};
  (dir || []).forEach(function (d) { names[d.user_id] = d.name; });
  var list = mine.map(function (r) {
    return '<div class="row"><b>' + esc(names[r.user_id] || "员工") + "</b> · " + esc(houseName(r.site_id)) + " · " + esc(ROLE_ZH[r.house_role] || "") + " · " + (r.work_type === "part_time" ? "兼职" : "全职") + " · " + esc(r.starts_on) + (r.ends_on ? " 至 " + esc(r.ends_on) : "") + "<br>" + btnG("role-end", "结束分配", ' data-id="' + r.id + '"') + "</div>";
  }).join("");
  return form + card("现在的分配", list || note("没有在岗的分配。"));
}

var AUDIT_ACT_ZH = { read: "打开了页面", rpc: "查看了资料", update: "改了一条记录", insert: "新增了一条记录", delete: "删除了一条记录",
  family_signature_override: "不同意了一次子女签名", login: "登录", logout: "退出登录", sign: "签了一次名" };
var AUDIT_TABLE_ZH = { yz_all_houses: "全部房子", yz_pending_orgs: "待审核的机构", person_page: "一个人的页面", yz_health_hologram: "健康记录", yz_health_by_pillar: "按支柱分的健康记录",
  yz_orgs: "机构资料", yz_staff_directory: "员工名单", yz_people: "老人资料", yz_entries: "照护记录", yz_meds: "用药记录", yz_media: "照片和文件", yz_family_media: "我的家的照片和文件",
  yz_consents: "同意记录", yz_consent_requests: "房子的请求", yz_consent_contacts: "同意的联系人", yz_correction_requests: "更正申请", yz_family_signatures: "子女签名记录", yz_services: "服务记录",
  yz_staff_roles: "岗位分配", yz_care_items: "照护管理", yz_assessments: "评估", yz_sites: "房子资料", yz_access: "家人关联", yz_person_agents: "代理人", yz_claims: "认领", yz_referrals: "出院转回",
  yz_resource_sends: "发出的资源", yz_dose_preview: "发药前核对", yz_give_dose: "发药" };
var AUDIT_ACTOR_ZH = { webteam: "技术团队", staff: "工作人员", family: "家人", patient: "本人", system: "系统" };
function auditWhat(l) {
  var key = (l.action || "") + " " + (l.table_name || "");
  if (AUDIT_ZH[key]) return AUDIT_ZH[key];
  var act = AUDIT_ACT_ZH[l.action || ""];
  var tbl = AUDIT_TABLE_ZH[l.table_name || ""];
  if (act && tbl) return act + "（" + tbl + "）";
  if (act) return act;
  if (tbl) return "操作了" + tbl;
  return "做了一次操作";
}
/* B11：审计日志时间一律按北京时间写，并带年份。 */
function beijingTime(iso) {
  if (!iso) return "";
  var d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso).slice(0, 16).replace("T", " ");
  try {
    var parts = {};
    new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
    return parts.year + "年" + parts.month + "月" + parts.day + "日 " + (parts.hour === "24" ? "00" : parts.hour) + ":" + parts.minute;
  } catch (e) { return String(iso).slice(0, 16).replace("T", " "); }
}
var AUDIT_ZH = { "rpc yz_all_houses": "看了全部房子", "rpc yz_pending_orgs": "看了待审核的机构", "read person_page": "打开了一个人的页面", "read yz_health_hologram": "看了健康记录", "read yz_health_by_pillar": "看了按支柱分的健康记录", "update yz_orgs": "改了机构资料", "rpc yz_staff_directory": "看了员工名单" };
async function auditPage() {
  if (!S.webteam) return gate("审计日志是技术团队这一页。");
  var logs = await rows("yz_audit_log", { select: "id,at,actor_kind,action,table_name,person_id,details", order: "at", asc: false, limit: 40 });
  var ids = [];
  logs.forEach(function (l) { if (l.person_id && ids.indexOf(l.person_id) < 0) ids.push(l.person_id); });
  var people = ids.length ? await rows("yz_people", { select: "id,display_name", in: ["id", ids] }) : [];
  var names = {};
  people.forEach(function (p) { names[p.id] = p.display_name; });
  var html = logs.map(function (l) {
    var who = l.person_id ? (names[l.person_id] || "一位老人") : "";
    var what = auditWhat(l);
    var actor = AUDIT_ACTOR_ZH[l.actor_kind || "webteam"] || "工作人员";
    return '<div class="row">' + esc(beijingTime(l.at)) + "（北京时间） · " + esc(actor) + " · " + esc(what) + (who ? " · " + esc(who) : "") + "</div>";
  }).join("");
  return card("审计日志", note("技术团队打开一个人的页面，或看全部房子，都会记在这里。时间都是北京时间。") + (html || note("还没有新的记录。")));
}

async function homeRouter(r) {
  if (S.lead && !S.webteam) return gate("总负责人不看家人自己的页面，也不看故事。请从各店打开老人。");
  if (!S.familySide && !S.webteam) return gate("我的家只给本人和家人。员工不能打开家人的页面。");
  if (S.webteam) {
    var wid = r.parts[1] && r.parts[1] !== "me" ? r.parts[1] : "";
    var wok = false;
    if (wid) { try { wok = !!(await rpc("yz_webteam_invite_get", { person: wid })).invited; } catch (e) { wok = false; } }
    if (!wok) return card("我的家", note("技术团队不能打开我的家的页面、照片和视频，除非本人或本人登记的代理人邀请了技术团队。") + note("本人或代理人邀请以后，再用这个链接打开，就能查看。查看仍会记在审计日志里。")) + '<p><a class="btn" href="#/web">回到全部房子</a></p>';
  }
  var list = S.webteam ? await rows("yz_people", { select: PCOLS, eq: [["institution_id", "INS-0005"]], nulls: ["deleted_at"] }) : await myPeople();
  var self = S.webteam ? null : mySelf(list);
  var id = r.parts[1] && r.parts[1] !== "me" ? r.parts[1] : (r.parts[1] === "me" ? (self && self.id) : "");
  var section = r.parts[2] || "";
  if (!id && self && !S.webteam) { id = self.id; }
  if (!id) {
    var buttons = list.map(function (p) { return '<a class="big" href="#/home/' + p.id + '">' + esc(p.display_name) + "<small>" + (p.yh_no ? "编号 " + esc(p.yh_no) + " · " : "") + esc(houseName(p.institution_id)) + "</small></a>"; }).join("");
    return card("我的家", note(S.webteam ? "技术团队只查看。点一个人，打开他或她的页面。" : "还没有找到您自己的记录。请先认领，或请家人帮您登记。") + (buttons || "") + (S.webteam ? "" : '<p><a class="btn" href="#/claim">去认领</a></p>'));
  }
  if (S.webteam) await logPerson(id);
  var person = null;
  list.forEach(function (p) { if (p.id === id) person = p; });
  if (!person) {
    person = await fetchPerson(id);
  }
  if (!person) {
    var view = await rpc("yz_relative_view", { relative: id });
    return relativeHtml(view);
  }
  if (section === "circle") return circlePage(person);
  if (section === "stories") return storiesPage(person);
  if (section === "album") return albumPage(person, true);
  if (section === "history") return historyPage(person);
  if (section === "share") return sharePage(person);
  if (section === "notices") return noticesPage();
  if (section === "consents") return consentsPage(person);
  if (section === "meds") return homeMedsPage(person);
  if (section === "health") return healthPage(person, "", "#/home/" + person.id + "/health");
  if (section === "caremgmt") return carePage(person, "", "#/home/" + person.id + "/caremgmt");
  return profilePage(person, self);
}

var CHILD_SIGN_RULE = '<div class="rulebox" style="background:#fff7e6;border:2px solid #e0a030;border-left:6px solid #e0a030;border-radius:8px;padding:.6rem .8rem;margin:.5rem 0"><b style="font-size:1.1em">子女签名的规则（12/14 定案）</b><ol style="margin:.3rem 0 .1rem 1.2rem;padding:0">' +
  "<li>子女（女儿、儿子）可以签：身份更正、同意分享、撤回同意。</li>" +
  "<li>只在本人不能决定时，才由子女签。本人能不能自己决定，由医师在记录里写明「本人不能决定」；没有医师时，由护士写明。</li>" +
  "<li>每次签名都记下签名人、关系和时间。</li>" +
  "<li>本人或本人登记的代理人能看到每一次签名，也可以推翻。</li>" +
  "<li>子女之间意见不一致时，先不改，等工作人员和家人见面商量。</li>" +
  "<li>其他家人（例如老伴）只能提出申请，不能签名。</li>" +
  "<li>姓名和出生年的更正，仍由工作人员核对后才改。</li></ol></div>";
/* B10：显示医护记录的「本人不能决定」。现在的数据库还没有这个记录字段（A3 定在重建时落地），
   所以页面如实写「还没有记录」，不替医护推断。将来有了记录，可放在 rights.cannot_decide 里：
   { recorded: true, by_name, by_role, at, note } 或 { recorded: false }。 */
function cannotDecideHtml(rights) {
  var rec = rights && rights.cannot_decide;
  var body;
  if (rec && rec.recorded) {
    body = "<b>医护已记录：本人不能决定</b>" + (rec.by_name || rec.by_role ? "<br>记录人：" + esc(rec.by_name || "") + (rec.by_role ? " · " + esc(rec.by_role) : "") : "") +
      (rec.at ? "<br>记录时间：" + esc(when(rec.at)) + "（北京时间）" : "") + (rec.note ? "<br>说明：" + esc(rec.note) : "");
  } else if (rec && rec.recorded === false) {
    body = "<b>医护记录：本人可以自己决定</b>　这时子女不代签，由本人或本人登记的代理人来签。";
  } else {
    body = "<b>医护记录的「本人不能决定」：还没有记录</b><br>只有医师（没有医师时由护士）在记录里写明「本人不能决定」后，子女才代签。";
  }
  return '<div class="cannot-decide" style="background:#f3f7ff;border:2px solid #3d5a80;border-radius:8px;padding:.5rem .8rem;margin:.4rem 0">' + body + "</div>";
}
async function childRuleHtml(person, rights) {
  if (!rights) {
    rights = {};
    try { rights = await rpc("yz_consent_rights", { person: person.id }); } catch (e) { rights = {}; }
  }
  return CHILD_SIGN_RULE + cannotDecideHtml(rights);
}
var SIG_ZH = { consent_give: "代签同意", consent_withdraw: "代为撤回同意", correction: "签名提出更正" };
async function signaturesHtml(person) {
  var list = [];
  try { list = await rpc("yz_signatures_for", { person: person.id }); } catch (e) { return ""; }
  if (!list || !list.length) return "";
  return card("子女代签的记录", note("本人和本人登记的代理人能看到每一次代签，也可以不同意。") + list.map(function (g) {
    var what = SIG_ZH[g.kind] || g.kind;
    var extra = g.site ? " · " + houseName(g.site) : "";
    if (g.detail) extra += (g.detail.new_name ? " · 姓名改为「" + g.detail.new_name + "」" : "") + (g.detail.new_birth_year ? " · 出生年改为 " + g.detail.new_birth_year : "") + (g.detail.status ? " · " + (CORR_ZH[g.detail.status] || "") : "");
    var who8 = g.override_relation === "代理人" ? "当时登记的代理人" : (g.override_relation || "本人");
    var st = "";
    if (g.overridden) {
      if (g.kind === "consent_give") st = "已由" + who8 + "不同意，这份代签的同意已撤回";
      else if (g.kind === "consent_withdraw") st = "已由" + who8 + "不同意，这份同意恢复有效";
      else st = "已由" + who8 + "不同意，这次更正没有采纳";
    }
    return '<div class="row"><b>' + esc(what) + "</b>" + esc(extra) + "<br>签名人：" + esc(g.signer_name || "家人") + " · " + esc(g.relation || "") + " · " + esc(when(g.signed_at)) + "（北京时间）" +
      (st ? "<br>" + esc(st) : "") + (g.can_override ? "<p>" + btnG("sig-override", "不同意这次签名", ' data-id="' + g.id + '"') + "</p>" : "") + "</div>";
  }).join(""));
}
async function overrideSignature(id) {
  if (!window.confirm("不同意这次签名？会恢复到签名之前的样子。")) return;
  try { await rpc("yz_override_signature", { signature_id: id }); } catch (e) { return fail(e, "处理"); }
  S.mine = null;
  ok("已记录：不同意这次签名");
  render();
}

var CORR_ZH = { pending: "等负责人或护士核对", applied: "已更正", declined: "没有采纳" };
function corrLine(c) {
  var want = [];
  if (c.new_name) want.push("姓名改为「" + esc(c.new_name) + "」（原「" + esc(c.old_name || "") + "」）");
  if (c.new_birth_year) want.push("出生年改为 " + esc(c.new_birth_year) + (c.old_birth_year ? "（原 " + esc(c.old_birth_year) + "）" : ""));
  return want.join("；") + (c.reason ? "<br>说明：" + esc(c.reason) : "");
}
async function correctionCard(person) {
  var list = [];
  try { list = await rpc("yz_corrections_for", { person: person.id }); } catch (e) { list = []; }
  var rowsH = (list || []).map(function (c) {
    return '<div class="row">' + corrLine(c) + "<br>" + esc(CORR_ZH[c.status] || c.status) + " · " + esc(when(c.created_at)) + "</div>";
  }).join("");
  var pending = (list || []).some(function (c) { return c.status === "pending"; });
  var form = pending ? note("已有一条申请在等核对。") : '<label>正确的姓名（不改就空着）<input id="cr-name" autocomplete="off"></label><label>正确的出生年（不改就空着）<input id="cr-year" inputmode="numeric"></label><label>说明<input id="cr-reason" placeholder="例如：登记时写错了一个字"></label><p>' + btn("corr-send", "提交申请更正", ' data-id="' + person.id + '"') + "</p>";
  var rights = {};
  try { rights = await rpc("yz_consent_rights", { person: person.id }); } catch (e) { rights = {}; }
  var intro = rights.is_child
    ? "您是" + (rights.relation || "子女") + "，可以代本人签名提出更正。签名会记下您和关系、时间，本人和代理人能看到，也可以不同意。改不改，仍由服务房子的负责人或护士核对后决定。"
    : "家人不能直接改姓名和出生年。提交申请后，由服务房子的负责人或护士核对，核对后才改。";
  var sendLabel = rights.is_child ? "签名提出更正" : "提交申请更正";
  form = form.replace(">提交申请更正<", ">" + sendLabel + "<");
  var sigs = await signaturesHtml(person);
  return card(rights.is_child ? "签名提出更正" : "申请更正", (await childRuleHtml(person, rights)) + note(intro) + form + rowsH) + sigs;
}
async function sendCorrection(id) {
  var nm = val("cr-name"), yr = val("cr-year");
  if (!nm && !yr) return fail("请填写要更正的姓名或出生年。");
  try { await rpc("yz_request_correction", { person: id, new_name: nm || null, new_birth_year: yr ? parseInt(yr, 10) : null, reason: val("cr-reason") || null }); }
  catch (e) { return fail(e, "提交"); }
  ok("已提交，等负责人或护士核对");
  render();
}
async function staffCorrections(site) {
  var list = [];
  try { list = await rpc("yz_corrections_for", { site: site }); } catch (e) { return ""; }
  var pend = (list || []).filter(function (c) { return c.status === "pending" && c.can_review; });
  if (!pend.length) return "";
  return card("家人申请更正", pend.map(function (c) {
    return '<div class="row"><b>' + esc(c.person_name) + "</b> " + esc(c.yh_no || "") + "<br>" + corrLine(c) + "<br>申请人：" + esc(c.by_name || "家人") + " · " + esc(when(c.created_at)) + "<p>" +
      btn("corr-apply", "核对无误，更正", ' data-id="' + c.id + '"') + btnG("corr-decline", "不采纳", ' data-id="' + c.id + '"') + "</p></div>";
  }).join(""));
}
async function reviewCorrection(id, apply) {
  if (!window.confirm(apply ? "核对过了，按申请更正姓名或出生年？" : "不采纳这条申请？")) return;
  try { await rpc("yz_review_correction", { request_id: id, apply: apply }); } catch (e) { return fail(e, "核对"); }
  ok(apply ? "已更正" : "已记录：不采纳");
  render();
}

async function profilePage(person, self) {
  var readOnly = S.webteam || (self && self.id !== person.id && false);
  if (S.webteam) readOnly = true;
  var own = self && self.id === person.id;
  var agentHere = false;
  if (!own && S.familySide && !S.webteam) {
    try { agentHere = !!(await rpc("yz_consent_rights", { person: person.id })).is_agent; } catch (e) { agentHere = false; }
  }
  if (agentHere) own = true; /* 代理人可以做本人能做的事，用药除外 */
  var canEdit = !S.webteam && (own || S.familySide);
  var famEdit = canEdit && !own;
  var corr = famEdit ? await correctionCard(person) : "";
  var fields = canEdit
    ? (famEdit ? "<p>" + esc(person.display_name) + (person.birth_year ? " · " + esc(person.birth_year) + " 年" : "") + "</p>" + note("姓名和出生年由本人或服务房子的负责人、护士核对后更正。要改请在下面「申请更正」。") : '<label>姓名<input id="pf-name" value="' + esc(person.display_name) + '"></label><label>性别<select id="pf-sex"><option value="">未填</option><option value="f"' + (person.sex === "f" ? " selected" : "") + '>女</option><option value="m"' + (person.sex === "m" ? " selected" : "") + '>男</option></select></label><label>出生年份<input id="pf-year" inputmode="numeric" value="' + esc(person.birth_year || "") + '"></label><label>联系电话<input id="pf-phone" value="' + esc(person.contact_phone || "") + '"></label><label>一句近况<textarea id="pf-note">' + esc(cleanNote((person.extra && person.extra.note) || "")) + "</textarea></label><p>" + btn("save-profile", "保存", ' data-id="' + person.id + '"') + "</p>")
    : "<p>" + esc(person.display_name) + " · " + esc(person.yh_no || "") + " · " + sexZh(person.sex) + (person.birth_year ? " · " + esc(person.birth_year) + " 年" : "") + "</p>" + (person.contact_phone ? note(esc(person.contact_phone)) : "");
  var links = '<a class="big" href="#/home/' + person.id + '/health">健康记录<small>同一份记录，我的家和每座房子看的是这一份</small></a>' +
    '<a class="big" href="#/home/' + person.id + '/meds">用药记录<small>药名、剂量和发药记录，只能看</small></a>' +
    '<a class="big" href="#/home/' + person.id + '/caremgmt">照护管理<small>一人一份。规划稿，待拍板</small></a>' + ["circle", "stories", "album", "history", "share", "notices", "consents"].map(function (k) {
    var zh = { circle: "家人圈", stories: "故事", album: "相册", history: "服务历史", share: "分享给家人", notices: "房子的请求", consents: "已给出的同意" }[k];
    return '<a class="big" href="#/home/' + person.id + "/" + k + '">' + zh + "</a>";
  }).join("");
  var shareHouses = ["INS-0004", "INS-0003", "INS-0019"].map(function (id) {
    return '<a class="big" href="#/consent/' + person.id + "/" + id + '">分享给' + HOUSE[id].short + "<small>具名同意，随时可以撤回</small></a>";
  }).join("");
  var fam = "";
  if (own && !S.webteam) {
    var circle = [];
    try { circle = await rpc("yz_family_circle", { person: person.id }); } catch (e) { circle = []; }
    var linked = await linkedOthers(person, circle);
    fam = (linked.length ? card("我关联的人", note("您以家人身份连着的人。待认领的也能打开。") + linked.map(function (p) {
      return '<a class="big" href="#/home/' + p.id + '">' + esc(p.display_name) + "<small>" + esc(houseName(p.institution_id)) + " · " + (p.claimed_by ? "已认领" : "待认领") + "</small></a>";
    }).join("")) : "") + card("我的家人", note("只列出和您连在一起的家人。") + ((circle || []).map(function (c) {
      return '<button type="button" class="big" data-act="open-rel" data-id="' + c.relative_id + '">' + esc(c.relation_label || "") + " · " + esc(c.display_name) + "<small>" + (c.can_open ? "可以打开页面" : "按分享的范围看") + "</small></button>";
    }).join("") || note("还没有连上的家人。")));
  }
  var whoLine = agentHere ? "您是本人登记的代理人，可以像本人一样处理这一位的事（用药除外）" : (own ? "这是您自己的页面" : "您是家人，正在看这一位");
  var inviteCard = "";
  if (!S.webteam) {
    var inv = null;
    try { inv = await rpc("yz_webteam_invite_get", { person: person.id }); } catch (e) { inv = null; }
    if (inv) {
      var untilTxt = inv.until ? "邀请到 " + when(inv.until) + " 为止，7 天后自动到期。" : "邀请 7 天后自动到期。";
      var st = inv.invited ? "现在：已邀请。技术团队只能查看这一位我的家的页面、照片和视频，不能改。每次查看都会记下。" + untilTxt : "现在：没有邀请。技术团队打不开这一位我的家的页面、照片和视频。";
      var ib = inv.can_change ? "<p>" + (inv.invited ? btnG("webteam-invite", "取消邀请技术团队", ' data-person="' + person.id + '" data-on="0"') : btn("webteam-invite", "邀请技术团队查看", ' data-person="' + person.id + '" data-on="1"')) + "</p>" : note("只有本人或本人登记的代理人可以改这个邀请。");
      inviteCard = card("邀请技术团队", note("技术团队平时看不到我的家。需要帮忙时，本人或登记的代理人可以邀请他们查看，7 天后自动到期，也可以随时取消。技术团队只能看，不能改。") + "<p>" + st + "</p>" + ib);
    }
  }
  return inviteCard + card(esc(person.display_name), note(whoLine + " · " + (person.yh_no ? "编号 " + esc(person.yh_no) + " · " : "") + esc(houseName(person.institution_id)) + " · " + (person.claimed_by ? "已认领" : "待认领")) + fields) + corr + card("接下来", links) + fam + card("分享给服务房子", shareHouses);
}

async function linkedOthers(person, circle) {
  var ids = [];
  S.access.forEach(function (a) { if (a.person_id !== person.id && ids.indexOf(a.person_id) < 0) ids.push(a.person_id); });
  (circle || []).forEach(function (c) { ids = ids.filter(function (x) { return x !== c.relative_id; }); });
  if (!ids.length) return [];
  var list = await rows("yz_people", { select: PCOLS, in: ["id", ids], nulls: ["deleted_at"] });
  var seen = {};
  return list.filter(function (p) { var k = p.display_name; if (seen[k]) return false; seen[k] = 1; return true; });
}
async function circlePage(person) {
  var circle = await rpc("yz_family_circle", { person: person.id });
  var html = (circle || []).map(function (c) {
    return '<button type="button" class="big" data-act="open-rel" data-id="' + c.relative_id + '">' + esc(c.relation_label || "") + " · " + esc(c.display_name) + "<small>" + (c.can_open ? "可以打开页面" : "按分享的范围看") + "</small></button>";
  }).join("");
  var extra = "";
  var people0 = await myPeople();
  var self0 = mySelf(people0);
  if (self0 && self0.id === person.id) {
    var linked0 = await linkedOthers(person, circle);
    if (linked0.length) extra = card("我关联的人", linked0.map(function (p) { return '<a class="big" href="#/home/' + p.id + '">' + esc(p.display_name) + "<small>" + esc(houseName(p.institution_id)) + "</small></a>"; }).join(""));
  }
  return extra + card(esc(person.display_name) + "的家人", note("点一位家人。能打开的进入完整页面；只分享了部分的，只看分享的栏目；没有分享的，只看姓名、关系和电话。") + (html || note("还没有家人。")));
}
async function relativeHtml(view) {
  if (!view) return gate("没有打开。");
  if (view.mode === "full") return card(esc(view.display_name || "家人"), '<p><a class="btn" href="#/home/' + view.id + '">打开完整页面</a></p>');
  if (view.mode === "contact") return card(esc(view.display_name || ""), "<p>" + esc(view.relation_label || "") + "</p>" + (view.contact_phone ? note(esc(view.contact_phone)) : note("没有留下电话。")) + note("只显示姓名、关系和电话。"));
  var bits = "";
  if (view.profile) bits += card("基本资料", "<p>" + sexZh(view.profile.sex) + (view.profile.birth_year ? " · " + esc(view.profile.birth_year) + " 年" : "") + "</p>");
  if (view.history) bits += card("服务历史", (view.history || []).map(function (h) { return '<div class="row">' + esc(h.site || "") + " · " + esc(h.type || "") + " · " + esc(h.starts_on || "") + " 至 " + esc(h.ends_on || "现在") + " · " + (h.status === "current" ? "目前" : "已结束") + "</div>"; }).join("") || note("没有服务历史。"));
  if (view.assessments) {
    var lockedNames = {};
    try { lockedNames = await lockedToolIndex(); } catch (e) { lockedNames = {}; }
    bits += card("评估", (view.assessments || []).map(function (a) {
      var locked = lockedToolByName(a.tool || "", lockedNames);
      if (locked) return '<div class="row"><b>' + esc(a.tool || "") + "</b> " + licenceTag() + (locked.citation ? note("出处：" + esc(locked.citation)) : "") + " · " + esc(licensedLevelText(a.level)) + " · 原始分需授权</div>";
      return '<div class="row">' + esc(a.tool || "") + " · " + esc(a.level || "") + (a.score != null ? " · " + esc(a.score) : "") + "</div>";
    }).join("") || note("没有评估。"));
  }
  return card(esc(view.display_name || "") + " · " + esc(view.relation_label || ""), note("这是对方分享给您的栏目。") + (view.contact_phone ? note(esc(view.contact_phone)) : "")) + (bits || note("没有更多栏目。"));
}
async function relPage(id) {
  if (S.webteam) await logPerson(id);
  var view = await rpc("yz_relative_view", { relative: id });
  if (view && view.mode === "full") return profilePage(await fetchPerson(id), mySelf(await myPeople()));
  return relativeHtml(view);
}
async function fetchPerson(id) {
  var list = await rows("yz_people", { select: PCOLS, eq: [["id", id]] });
  if (!list[0] && id) {
    try {
      var rid = await rpc("yz_resolve_person", { person: id });
      if (rid && rid !== id) list = await rows("yz_people", { select: PCOLS, eq: [["id", rid]] });
    } catch (e) { /* 找不到就照旧 */ }
  }
  return list[0] || null;
}

async function storiesPage(person) {
  if (S.lead && !S.webteam) return gate("总负责人不看故事。");
  var list = await rows("yz_family_stories", { select: "id,title,body,author_name", eq: [["person_id", person.id]], nulls: ["deleted_at"], order: "created_at", asc: false });
  var html = list.map(function (s) {
    if (S.webteam) return '<div class="row"><b>' + esc(s.title || "故事") + "</b><p>" + esc(s.body || "") + "</p></div>";
    return '<div class="row"><label>标题<input id="st-title-' + s.id + '" value="' + esc(s.title || "") + '"></label><label>正文<textarea id="st-body-' + s.id + '">' + esc(s.body || "") + '</textarea></label>' + btn("story-save", "保存修改", ' data-id="' + s.id + '"') + "</div>";
  }).join("");
  var form = S.webteam ? "" : card("写一条", '<label>标题<input id="st-new-title"></label><label>正文<textarea id="st-new-body"></textarea></label><p>' + btn("story-new", "保存故事", ' data-person="' + person.id + '"') + "</p>");
  return card("故事", html || note("还没有故事。")) + form;
}
async function albumPage(person, isFamily) {
  if (S.lead && !S.webteam && isFamily) return gate("总负责人不看家人的相册和故事。");
  var table = isFamily ? "yz_family_media" : "yz_media";
  var bucket = isFamily ? "yz-family-media" : "yz-test-media";
  var eq = isFamily ? [["person_id", person.id]] : [["person_id", person.id]];
  var list = await rows(table, { select: "id,storage_path,mime,caption", eq: eq, nulls: ["deleted_at"], order: "created_at", asc: false });
  if (!isFamily) list = list.filter(function (m) { return m.storage_path && m.storage_path.indexOf("/") === 0 ? true : true; });
  var blocks = [];
  for (var i = 0; i < list.length; i++) {
    var url = await signed(bucket, list[i].storage_path);
    var mime = list[i].mime || "";
    var tag = mime.indexOf("video/") === 0 ? '<video controls src="' + esc(url) + '"></video>' : (mime === "application/pdf" ? '<a class="btn g" target="_blank" rel="noopener" href="' + esc(url) + '">打开 PDF</a>' : '<img alt="示意图" src="' + esc(url) + '">');
    blocks.push('<div class="media"><p>' + esc(list[i].caption || "示意图") + "</p>" + (url ? tag : note("这个文件现在打不开（测试存储里还没有这份文件）。请重新上传一次。")) + "</div>");
  }
  var care = "";
  if (isFamily) {
    var docs = await rows("yz_media", { select: "id,institution_id,storage_path,mime,caption", eq: [["person_id", person.id]], nulls: ["deleted_at"], order: "created_at", asc: false });
    var dblocks = [];
    for (var j = 0; j < docs.length; j++) {
      var durl = await signed("yz-test-media", docs[j].storage_path);
      var dm = docs[j].mime || "";
      var dtag = dm.indexOf("video/") === 0 ? '<video controls src="' + esc(durl) + '"></video>' : (dm === "application/pdf" ? '<a class="btn g" target="_blank" rel="noopener" href="' + esc(durl) + '">打开 PDF</a>' : '<img alt="示意图" src="' + esc(durl) + '">');
      dblocks.push('<div class="media"><p>' + esc(docs[j].caption || "示意图") + " · " + esc(houseName(docs[j].institution_id)) + "</p>" + (durl ? dtag : note("这个文件现在打不开（测试存储里还没有这份文件）。请重新上传一次。")) + "</div>");
    }
    care = card("照护资料", note("服务房子为这一位保存的资料，例如出院小结、体检报告。") + (dblocks.join("") || note("还没有照护资料。")));
  }
  var up = "";
  if (isFamily && S.familySide && !S.webteam) up = uploadBox("", person.id, bucket);
  return card(isFamily ? "相册" : "照护照片", note("测试期只传示意图，不传本人照片。") + blocks.join("") + up) + care;
}
function uploadBox(site, pid, bucket) {
  var extra = "";
  if (S._uploadChoices) {
    extra = '<label>这位老人<select id="up-pid">' + S._uploadChoices + "</select></label>";
    pid = "";
  }
  return '<label>选择文件<input id="up-file" type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,video/mp4,video/quicktime"></label><label>说明<input id="up-cap" placeholder="示意图"></label><p>' + btn("upload", "上传", ' data-site="' + esc(site || "") + '" data-person="' + esc(pid || "") + '" data-bucket="' + bucket + '"') + "</p>" + note("可以传照片（jpeg、png、webp、heic）、视频（mp4、mov）或 PDF 文件，每个不超过 25 MB。传不了会写出原因。");
}
async function signed(bucket, path) {
  var res = await sb.storage.from(bucket).createSignedUrl(path, 3600);
  if (res.error || !res.data) return "";
  return res.data.signedUrl || "";
}

async function historyPage(person) {
  var list = await rows("yz_services", { select: "id,site_id,service_type,starts_on,ends_on,status", eq: [["person_id", person.id]], nulls: ["deleted_at"], order: "starts_on", asc: false });
  var html = list.map(function (s) {
    var end = (S.familySide && s.status === "current") ? btn("end-svc", "结束服务", ' data-id="' + s.id + '"') : "";
    return '<div class="row">' + esc(s.service_type || houseName(s.site_id)) + " · " + esc(houseName(s.site_id)) + "<br>" + esc(s.starts_on) + " 至 " + esc(s.ends_on || "现在") + " · " + (s.status === "current" ? "正在服务" : "服务已结束") + "<br>" + end + "</div>";
  }).join("");
  var notes = await rows("yz_entries", { select: "id,body,kind,institution_id,created_at,author_id,author_role,data", eq: [["person_id", person.id]], nulls: ["deleted_at"], order: "created_at", asc: false, limit: 30 });
  notes = notes.filter(function (e) { return ["care", "note", "handover", "quick", "task", "med_remind"].indexOf(e.kind) >= 0 && !(e.kind === "med_remind" && !(e.data && e.data.given)); });
  await loadAuthors(notes);
  var wrote = notes.map(function (e) { return '<div class="row"><b>' + esc(houseName(e.institution_id)) + "</b> · " + esc(showBody(e.body)) + (e.data && e.data.status ? " · " + esc(e.data.status) : "") + note(esc(byLine(e))) + "</div>"; }).join("");
  var empty = notes.length ? "还没有登记正式的服务。下面是各房子已经写下的记录。" : "还没有服务，也还没有记录。";
  return card("在哪些房子服务过", html || note(empty)) + card("服务房子记下的", wrote || note("服务房子还没有写下记录。"));
}
async function sharePage(person) {
  var circle = await rpc("yz_family_circle", { person: person.id });
  var shares = await rows("yz_share_settings", { select: "id,viewer_person_id,sections", eq: [["owner_person_id", person.id]], nulls: ["deleted_at"] });
  var html = (circle || []).map(function (c) {
    var row = null;
    shares.forEach(function (s) { if (s.viewer_person_id === c.relative_id) row = s; });
    var sections = (row && row.sections) || [];
    var boxes = SHARE_KEYS.map(function (k) {
      var on = sections.indexOf(k[0]) >= 0 ? " checked" : "";
      return '<label class="chk"><input type="checkbox" name="sh-' + c.relative_id + '" value="' + k[0] + '"' + on + ">" + k[1] + "</label>";
    }).join("");
    return '<div class="row"><b>' + esc(c.relation_label) + " · " + esc(c.display_name) + "</b>" + boxes + btn("share-save", "保存", ' data-owner="' + person.id + '" data-viewer="' + c.relative_id + '" data-id="' + (row ? row.id : "") + '"') + "</div>";
  }).join("");
  return card("分享给家人", note("勾上的栏目，这位家人就能看见。") + (html || note("还没有家人。")));
}
async function noticesPage() {
  var list = await rows("yz_consent_requests", { select: "id,person_id,site_id,items,note,status", eq: [["status", "pending"]], nulls: ["deleted_at"] });
  var html = [];
  var rightsBy = {};
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    var p = await fetchPerson(n.person_id);
    if (!(n.person_id in rightsBy)) { try { rightsBy[n.person_id] = await rpc("yz_consent_rights", { person: n.person_id }); } catch (e) { rightsBy[n.person_id] = {}; } }
    var rt = rightsBy[n.person_id] || {};
    var mayAnswer = !!(rt.is_self || rt.is_agent || rt.is_child) && !S.webteam;
    var items = (n.items || []).map(function (it) { return ITEM_ZH[it] || it; }).join("、");
    html.push('<div class="row"><b>' + esc(houseName(n.site_id)) + "</b> 想看 " + esc(p ? p.display_name : "一位家人") + " 的 " + esc(items) + (n.note ? note(esc(n.note)) : "") + (mayAnswer ? '<p><a class="btn" href="#/consent/' + n.person_id + "/" + n.site_id + "?request=" + n.id + '">去同意</a> ' + btnG("decline", "不同意", ' data-id="' + n.id + '"') + "</p>" : note("只有本人、本人登记的代理人或子女能同意或不同意。您可以告诉他们这个请求。")) + "</div>");
  }
  return card("房子的请求", html.join("") || note("现在没有待处理的请求。"));
}
async function consentsPage(person) {
  var rights = { consents: {}, is_self: false, is_agent: false, agent: null };
  try { rights = await rpc("yz_consent_rights", { person: person.id }); } catch (e) { /* 读不到就按不能撤回 */ }
  var list = await rows("yz_consents", { select: "id,site_id,consenter_relation,items,expiry_kind,expires_at,revoked_at,granted_at", eq: [["person_id", person.id]] });
  list = list.filter(function (c) { return c.site_id !== "INS-0005"; });
  var contacts = await rows("yz_consent_contacts", { select: "consent_id,display_name,relation_label" });
  var html = list.map(function (c) {
    var names = contacts.filter(function (x) { return x.consent_id === c.id; }).map(function (x) { return esc(x.relation_label) + " " + esc(x.display_name); }).join("、");
    var items = (c.items || []).map(function (it) { return ITEM_ZH[it] || it; }).join("、");
    var state = c.revoked_at ? "已撤回" : "有效";
    var mayRevoke = !!(rights.consents && rights.consents[c.id]);
    var button = c.revoked_at || S.webteam ? "" : (mayRevoke ? btn("revoke", rights.is_child && !rights.is_self ? "代本人撤回同意" : "撤回同意", ' data-id="' + c.id + '"') : note("这份同意只能由本人、本人登记的代理人或子女撤回。"));
    return '<div class="row"><b>' + esc(houseName(c.site_id)) + "</b> · 同意人：" + esc(c.consenter_relation || "") + "<br>" + esc(items) + (names ? "<br>联系人：" + names : "") + "<br>" + state + "<br>" + button + "</div>";
  }).join("");
  var agentCard = "";
  if (!S.webteam) {
    var agentNow = rights.agent ? "现在的代理人：" + esc(rights.agent.name || "") : "现在没有登记代理人。";
    if (rights.is_self) {
      var circle = [];
      try { circle = await rpc("yz_family_circle", { person: person.id }); } catch (e) { circle = []; }
      var opts = (circle || []).map(function (c) { return '<option value="' + c.relative_id + '"' + (rights.agent && rights.agent.person_id === c.relative_id ? " selected" : "") + ">" + esc(c.relation_label || "") + " · " + esc(c.display_name) + "</option>"; }).join("");
      agentCard = card("我的代理人", note(agentNow + " 代理人可以替您签名同意、撤回同意，也可以不同意子女的代签。只有本人能登记或更换代理人。") +
        '<label>选一位家人<select id="ag-person"><option value="">不设代理人</option>' + opts + "</select></label><p>" + btn("agent-set", "保存代理人", ' data-person="' + person.id + '"') + "</p>");
    } else {
      agentCard = card("代理人", note(agentNow));
    }
  }
  var rule = (await childRuleHtml(person, rights)) + note("本人、本人登记的代理人或子女可以撤回同意。子女代签或代为撤回时，会记下签名人、关系和时间；本人和代理人可以不同意。");
  return card("已给出的同意", rule + (html || note("还没有给出同意。"))) + agentCard + (await signaturesHtml(person));
}
async function setAgent(pid) {
  var sel = document.getElementById("ag-person");
  var v = sel ? sel.value : "";
  try { await rpc("yz_set_agent", { person: pid, agent_person: v || null }); } catch (e) { return fail(e, "保存代理人"); }
  ok(v ? "已保存代理人" : "已取消代理人");
  render();
}
async function consentPage(personId, siteId, requestId) {
  if (S.webteam) return gate("技术团队只查看，不能代为同意。");
  if (!S.familySide) return gate("同意由本人或家人来做。");
  var person = await fetchPerson(personId);
  var people = await myPeople();
  var mine = mySelf(people);
  var selfHere = false;
  S.access.forEach(function (a) { if (a.kind === "self" && a.person_id === personId) selfHere = true; });
  if (selfHere) mine = person;
  if (!person || !mine) return gate("没有找到同意人。");
  var circle = await rpc("yz_family_circle", { person: personId });
  var rel = mine.id === person.id ? "本人" : "";
  (circle || []).forEach(function (c) { if (c.relative_id === mine.id) rel = c.relation_label; });
  var cr = {};
  try { cr = await rpc("yz_consent_rights", { person: personId }); } catch (e) { cr = {}; }
  var yesLabel = cr.is_child && !cr.is_self ? "代本人签名同意" : "我同意";
  var childNote = cr.is_child && !cr.is_self ? note("您是" + (cr.relation || "子女") + "，可以代本人签名同意。会记下您、关系和时间；本人和代理人能看到，也可以不同意。") : "";
  childNote = (await childRuleHtml(person, cr)) + childNote;
  var peopleBoxes = (circle || []).map(function (c) {
    return '<label class="chk"><input type="checkbox" name="ct" value="' + c.relative_id + '">' + esc(c.relation_label) + " " + esc(c.display_name) + "</label>";
  }).join("");
  var already = (circle || []).some(function (c) { return c.relative_id === mine.id; });
  if (mine.id !== person.id && !already) peopleBoxes = '<label class="chk"><input type="checkbox" name="ct" value="' + mine.id + '">' + esc(rel || "") + " " + esc(mine.display_name) + "</label>" + peopleBoxes;
  if (!(cr.is_self || cr.is_agent || cr.is_child)) {
    return card("具名同意", note("分享给：" + esc(houseName(siteId))) + (await childRuleHtml(person, cr)) + "<p>只有本人、本人登记的代理人或子女能签名同意或撤回同意。其他家人只能提出请求。</p>" +
      '<p><a class="btn g" href="#/home/' + personId + '/consents">看已给出的同意</a></p>');
  }
  return card("具名同意", note("同意人：" + esc(rel || "家人") + " " + esc(mine.display_name)) + note("分享给：" + esc(houseName(siteId))) + childNote +
    '<label class="chk"><input type="checkbox" id="ag-contacts" value="family_contacts">家人联系方式</label><div id="ag-people">' + peopleBoxes + "</div>" +
    '<label class="chk"><input type="checkbox" id="ag-album" value="album">家族相册和故事</label>' +
    '<label class="chk"><input type="checkbox" id="ag-prior" value="prior_records">以前房子的照护记录</label>' +
    '<label>有效期<select id="ag-exp"><option value="service_end_plus_3m">到服务结束 3 个月</option><option value="custom">自己定一个日期</option></select></label><label>日期<input id="ag-date" type="date"></label>' +
    '<p>' + btn("consent-yes", yesLabel, ' data-person="' + personId + '" data-site="' + siteId + '" data-request="' + esc(requestId || "") + '" data-consenter="' + mine.id + '"') + " " +
    (requestId ? btnG("decline", "不同意，返回", ' data-id="' + requestId + '"') : '<a class="btn g" href="#/home/' + personId + '/notices">不同意，返回</a>') + "</p>");
}

async function houseRouter(r) {
  var site = r.parts[1];
  if (site && site !== "INS-0005" && !HOUSE[site] && typeof loadHouseMeta === "function") await loadHouseMeta(site);
  var h = HOUSE[site];
  if (!h) return gate("没有这座房子。");
  if (!S.current) return gate("请先登录。");
  if (site === "INS-0005") {
    if (S.webteam || S.familySide) return homeRouter({ parts: ["home"].concat(r.parts.slice(2)), page: "home", q: r.q });
    if (S.lead) return gate("总负责人不看家人自己的页面，也不看故事。");
    return gate("我的家只给本人和家人。这里没有员工入口。");
  }
  if (S.lead && !S.webteam) return gate("总负责人只看各店的总数，不看姓名、记录和剂量。") + '<p><a class="btn" href="#/summary">回到各店总览</a></p>';
  if (S.familySide) return gate("家人请在我的家查看服务历史。这座服务房子的老人页不给家人改。");
  if (!canOpenHouse(site)) return gate("您不在这座房子工作，所以看不到这里的人。");
  var kind = r.parts[2] || "home";
  var id = r.parts[3] || "";
  S.lastSite = site;
  if (kind === "people" || kind === "home") return houseHome(site, kind === "people");
  if (kind === "reg") return regPage(site);
  if (kind === "news") return newsPage(site);
  if (kind === "reset") return resetPage(site);
  if (kind === "access") return accessPage(site);
  if (kind === "more") return morePage(site);
  if (kind === "p" && id) return patientPage(site, id, r.parts[4] || "");
  if (kind === "assess" && id) return assessPage(site, id);
  return houseHome(site, false);
}
async function houseHome(site, onlyPeople) {
  var h = HOUSE[site];
  var pack = await loadSite(site);
  /* B9：「全部人」默认只看在服；筛选项「已结束或不在服务」列出已结束服务或不在服务的人，并标明。 */
  var serving = currentPeople(pack);
  var servingIds = {};
  serving.forEach(function (p) { servingIds[p.id] = 1; });
  var endedPeople = pack.people.filter(function (p) { return !servingIds[p.id]; });
  if (!S.peopleFilter || S.peopleFilter.site !== site) S.peopleFilter = { site: site, show: "serving" };
  var showEnded = S.peopleFilter.show === "ended";
  var today = showEnded ? endedPeople : serving;
  var buttons = today.map(function (p) {
    var line = showEnded ? endedPersonLine(p, svcOf(pack, p.id)) : personLine(p, svcOf(pack, p.id));
    return '<a class="big" href="#/h/' + site + "/p/" + p.id + '"><span>' + line + "</span></a>";
  }).join("");
  var filterBar = '<p class="people-filter" role="group" aria-label="按服务状态筛选">' +
    '<button type="button" class="btn' + (showEnded ? " g" : "") + '" data-act="people-filter" data-show="serving" data-site="' + esc(site) + '" aria-pressed="' + (!showEnded) + '">在服（' + serving.length + "）</button>" +
    '<button type="button" class="btn' + (showEnded ? "" : " g") + '" data-act="people-filter" data-show="ended" data-site="' + esc(site) + '" aria-pressed="' + showEnded + '">已结束或不在服务（' + endedPeople.length + "）</button></p>" +
    note(showEnded ? "现在看的是已结束服务或不在服务的人。" : "默认只看在服的人。要看已结束或不在服务的人，点「已结束或不在服务」。");
  var place = h.type === "yanglaoyuan" ? "这是养老院的一个店。" : (h.type === "yizhan" ? "这是健康驿站。" : (h.type === "xiaoyuan" ? "这是社区养老小院。" : (h.type === "hezuo" ? "这是合作医院老年科。只做就医协助。" : "")));
  var hero = onlyPeople ? "" : '<div class="hero">' + illu(h.type) + "<h1>" + esc(h.short) + "</h1><p>" + esc(h.name) + " · " + esc(whoZh()) + "</p><p>" + place + " 请只写虚构资料。</p></div>";
  var readNote = ro() ? note("您只能看，不能写、不能传图、不能改药。") : "";
  var desk = isFrontDesk(site);
  var empty = "这里还没有人。可以先登记一位。";
  var actions = "";
  if (!onlyPeople && !ro()) {
    if (perm(site, "register") && !(HOUSE[site] && HOUSE[site].type === "hezuo")) actions += '<a class="big" href="#/h/' + site + '/reg">登记一位新人<small>记下姓名和出生年，得到认领口令</small></a>';
    if (HOUSE[site] && HOUSE[site].type === "hezuo") actions += '<a class="big" href="#/h/' + site + '/reg">出院转回<small>合作医院不登记新人。转给服务房子，由房子取得同意后登记</small></a>';
    if (!desk && perm(site, "upload_media")) actions += '<a class="big" href="#/h/' + site + '/more">上传照片、视频或文件<small>只传示意图</small></a>';
    if (desk && perm(site, "upload_media")) actions += '<a class="big" href="#/h/' + site + '/more">上传照片、视频或文件<small>前台可以传图，不看健康记录</small></a>';
    if (isHouseLead(site)) actions += '<a class="big" href="#/h/' + site + '/access">谁能看什么<small>给同事打开或关上</small></a>';
  }
  return hero + (actions ? card("先做哪一件", actions) : "") + card("全部人", readNote + filterBar + (buttons || note(showEnded ? "没有已结束或不在服务的人。" : empty)));
}
async function regPage(site) {
  if (ro()) return gate("这个身份不能代登记。");
  if (HOUSE[site] && HOUSE[site].type === "hezuo") return referralPage(site);
  if (!perm(site, "register")) return gate(site === "INS-0002" ? "护工不能在养老院代登记。" : "这个身份不能在这里代登记。");
  var saved = "";
  if (S.lastReg) {
    var st = S.lastReg.status || "";
    var line = st === "waiting_consent" ? "本人还没有同意。已经请本人同意，同意之前不连到这家房子。" : st === "linked" ? "已连到已有的一份记录，没有新建第二份。" : (st === "already_here" ? "这位已经在这里。" : (st === "needs_check" ? "交给负责人核对，没有新建第二份。" : "已记下这一位。"));
    saved = card(line, "<p>编号 <b>" + esc(S.lastReg.yh_no || "") + "</b></p>" + (S.lastReg.claim_token ? "<p>认领口令 <b>" + esc(S.lastReg.claim_token) + "</b></p>" : "") + note("人的记录只有一份。城市只用来找房子，不把人分成城市。"));
  }
  var match = (S.match && S.match.site === site) ? matchCard(S.match) : "";
  return match + saved + card("登记一位新人", note("只填虚构的姓名和出生年。同名、同一年出生，会连到已有的那一份记录，不会按城市再复制一份。") +
    '<label>姓名<input id="rg-name" autocomplete="off"></label><label>性别<select id="rg-sex"><option value="">先不填</option><option value="f">女</option><option value="m">男</option></select></label><label>出生年份<input id="rg-year" inputmode="numeric" placeholder="例如 1945"></label><label>联系电话<input id="rg-phone" autocomplete="off"></label><p>' +
    btn("register", "保存", ' data-site="' + site + '"') + "</p>");
}
async function newsPage(site) {
  var list = await rows("yz_entries", { select: "id,body,created_at,person_id,kind", eq: [["institution_id", site], ["kind", "news"]], nulls: ["deleted_at"], order: "created_at", asc: false });
  list = list.filter(function (e) { return !e.person_id; });
  var html = list.map(function (e) { return '<div class="row">' + esc(showBody(e.body)) + "</div>"; }).join("");
  var form = ro() ? "" : card("写一条动态", '<textarea id="news-body"></textarea><p>' + btn("news-save", "保存动态", ' data-site="' + site + '"') + "</p>");
  return card("房子动态", html || note("还没有动态。")) + form;
}
function resetPage(site) {
  if (!(isHouseLead(site) || S.lead || S.orgIds.length)) return gate("只有这座房子的负责人或总负责人可以重置。");
  return card("重置", note("重置这座房子的测试数据。示例会回来，这次新加的会被清掉。") + "<p>" + btn("reset-house", "重置这座房子", ' data-site="' + site + '"') + "</p>" + (S.current ? "<p>" + btnG("reset-mine", "清掉我输入的", ' data-site="' + site + '"') + "</p>" : ""));
}
async function accessPage(site) {
  var matrix = await rpc("yz_access_matrix", { site: site });
  var html = (matrix || []).map(function (row) {
    var cells = PERMS.map(function (key) {
      var cell = (row.perms && row.perms[key]) || {};
      var label = PERM_ZH[key] + (cell.value ? " 开" : " 关");
      var meta = "默认" + (cell.default ? "开" : "关") + (cell.overridden && cell.set_at ? " · 改过 " + String(cell.set_at).slice(0, 10) : "");
      if (row.is_me) return '<div class="row"><button type="button" class="btn lock" data-act="access-self">' + label + "</button>" + note(meta + " · 自己这行只读") + "</div>";
      if (cell.locked) return '<div class="row"><button type="button" class="btn lock" data-act="access-lock" data-site="' + site + '" data-user="' + row.user_id + '" data-perm="' + key + '">锁 ' + label + "</button>" + note(meta) + "</div>";
      return '<div class="row">' + btn(cell.value ? "access-off" : "access-on", label, ' data-site="' + site + '" data-user="' + row.user_id + '" data-perm="' + key + '"') + " " + btnG("access-clear", "恢复默认", ' data-site="' + site + '" data-user="' + row.user_id + '" data-perm="' + key + '"') + note(meta) + "</div>";
    }).join("");
    return card(esc(row.name || "员工") + " · " + esc(ROLE_ZH[row.house_role] || ""), note((row.work_type === "part_time" ? "兼职" : "全职") + (row.is_me ? " · 这是您自己" : "")) + cells);
  }).join("");
  return card("谁能看什么", note("灰色的锁是规则不允许打开的。自己那一行不能改。")) + html;
}
async function morePage(site) {
  var pack = await loadSite(site);
  var cur = await uploadPeople(site, currentPeople(pack));
  var aideNote = (roleRow(site) && roleRow(site).house_role === "care_aide") ? note(cur.length ? "下拉里只有今天分给您的人。" : "今天没有分给您的人。请负责人在「照护管理」里写一条护工负责的每日任务。") : "";
  S._uploadChoices = cur.map(function (p) { return '<option value="' + p.id + '">' + esc(p.display_name) + "</option>"; }).join("");
  var up = (!ro() && perm(site, "upload_media")) ? card("上传照片、视频或文件", note("下拉里只有本店、今天还在服务的老人。") + note("测试期只传示意图，不传本人照片。") + uploadBox(site, "", "yz-test-media")) : "";
  var links = '<p><a class="btn g" href="#/h/' + site + '/news">房子动态</a> <a class="btn g" href="#/resources">资源库</a> ';
  if (perm(site, "see_summary") || isHouseLead(site) || S.lead) links += '<a class="btn g" href="#/summary">运营汇总</a> ';
  if (isHouseLead(site)) links += '<a class="btn g" href="#/h/' + site + '/access">谁能看什么</a> <a class="btn g" href="#/h/' + site + '/reset">重置</a>';
  links += "</p>";
  S._uploadChoices = null;
  var choices = cur.map(function (p) { return '<option value="' + p.id + '">' + esc(p.display_name) + "</option>"; }).join("");
  var upload = (!ro() && perm(site, "upload_media")) ? card("上传照片、视频或文件", (aideNote || note("下拉里只有本店、今天还在服务的老人。")) + note("测试期只传示意图，不传本人照片。") + (cur.length ? '<label>这位老人<select id="up-pid">' + choices + "</select></label>" + uploadBox(site, "", "yz-test-media") : "")) : "";
  return card(esc(houseName(site)), links) + upload + (isFrontDesk(site) ? note("前台可以看运营汇总里的数字，不看「今天的状态」，因为那里有健康相关的内容。") : card("今天的状态", statusButtons(site)));
}
function statusButtons(site, personId) {
  return ["待去", "进行中", "已完成"].map(function (st) {
    return btnG("task-status", st, ' data-site="' + site + '" data-person="' + (personId || "") + '" data-status="' + st + '"');
  }).join(" ") + note("点一个状态，会记到今天的照护里。用词是已完成、进行中、待去。");
}

async function patientPage(site, id, section) {
  if (S.webteam) await logPerson(id);
  var person = await fetchPerson(id);
  if (!person && section === "health") return healthPage({ id: id, display_name: "这个人" }, site, "#/h/" + site + "/p/" + id + "/health");
  if (!person) return gate("看不到这个人。");
  var homeOnly = person.institution_id === "INS-0005";
  var pack = await loadSite(site);
  var svc = svcOf(pack, id);
  if (homeOnly && !svc && !S.webteam) return gate("不能打开家人的页面。");
  if (S.lead && !S.webteam && homeOnly && !svc) return gate("总负责人不看家人自己的页面。");
  var claimNote = "";
  if (!person.claimed_by) {
    try {
      var claims = await rows("yz_claims", { select: "token,claimed_at", eq: [["person_id", id]] });
      var openClaim = null;
      claims.forEach(function (c) { if (!c.claimed_at) openClaim = c; });
      if (openClaim) claimNote = note("待认领。认领口令只给登记的人，请在「登记一位新人」的结果里看。");
    } catch (e) { claimNote = ""; }
  }
  var head = card(esc(person.display_name), note((person.yh_no ? "编号 " + esc(person.yh_no) + " · " : "") + (person.claimed_by ? "已认领" : "待认领") + (svc ? " · " + (svc.status === "current" ? "正在服务" : "服务已结束") : "")) + claimNote + (ro() ? note("您只能看，不能写、不能传图、不能改药。") : ""));
  if (isFrontDesk(site)) {
    if (section && section !== "photos") return head + gate("前台只看名单和基本资料，不看健康记录。");
    if (section === "photos") return head + await carePhotos(site, person);
    return head + card("前台可以做", '<a class="big" href="#/h/' + site + "/p/" + id + '/photos">上传照片、视频或文件<small>测试期只传示意图，不传本人照片</small></a>');
  }
  if (section === "care") return head + await careSection(site, person, svc);
  if (section === "meds") return head + await medsSection(site, person);
  if (section === "photos") return head + await carePhotos(site, person);
  if (section === "contacts") return head + await contactsSection(site, person);
  if (section === "prior") return head + await priorSection(site, person);
  if (section === "sent") return head + await sentSection(site, person);
  if (section === "assess") return head + await assessSection(site, person, false);
  if (section === "health") return healthPage(person, site, "#/h/" + site + "/p/" + id + "/health");
  if (section === "caremgmt") return head + await carePage(person, site, "#/h/" + site + "/p/" + id + "/caremgmt");
  var links = "";
  function bigLink(href, title, sub) { links += '<a class="big" href="' + href + '">' + title + "<small>" + sub + "</small></a>"; }
  bigLink("#/h/" + site + "/p/" + id + "/health", "健康记录", "同一份记录，点开看身体图和各支柱");
  bigLink("#/h/" + site + "/p/" + id + "/caremgmt", "照护管理", "一人一份。会议、任务和上传都挂在这个人身上");
  if (ro()) bigLink("#/h/" + site + "/p/" + id + "/care", "看照护记录", "只能看，不能写");
  else if (perm(site, "write_care")) bigLink("#/h/" + site + "/p/" + id + "/care", "今天做了什么", "点一句就保存");
  if (ro() || perm(site, "see_dose") || perm(site, "write_care")) bigLink("#/h/" + site + "/p/" + id + "/meds", "吃药提醒", (ro() || perm(site, "see_dose")) ? "看药名和剂量" : "平时只提醒，发药时才看这一剂");
  if (!ro() && perm(site, "assess")) bigLink("#/h/" + site + "/assess/" + id, "做一次评估", "按营养、运动、睡眠等来选");
  else bigLink("#/h/" + site + "/assess/" + id, "看评估", "只看结果，不能新写");
  if (ro()) bigLink("#/h/" + site + "/p/" + id + "/photos", "看照片", "只能看");
  else if (perm(site, "upload_media")) bigLink("#/h/" + site + "/p/" + id + "/photos", "上传照片、视频或文件", "测试期只传示意图，不传本人照片");
  bigLink("#/h/" + site + "/p/" + id + "/contacts", "家人电话", "只有家人同意过的才会出现");
  bigLink("#/h/" + site + "/p/" + id + "/prior", "以前在别的房子", "要家人同意才看得到");
  var end = "";
  if (!ro() && svc && svc.status === "current" && isHouseLead(site)) end = "<p>" + btn("end-svc", "结束服务", ' data-id="' + svc.id + '"') + "</p>";
  return head + card("打开一项", links + end + note("筛查结果不等于诊断；需要时只做就医协助。"));
}
async function careSection(site, person, svc) {
  var list = await rows("yz_entries", { select: "id,kind,body,created_at,data,author_id,author_role", eq: [["institution_id", site], ["person_id", person.id]], nulls: ["deleted_at"], order: "created_at", asc: false });
  list = list.filter(function (e) { return ["care", "note", "handover", "quick", "task", "med_remind"].indexOf(e.kind) >= 0 && !(e.kind === "med_remind" && !(e.data && e.data.given)); });
  await loadAuthors(list);
  var html = list.map(function (e) {
    var st = e.data && e.data.status ? " · " + esc(e.data.status) : "";
    return '<div class="row">' + esc(showBody(e.body)) + st + note(esc(byLine(e))) + "</div>";
  }).join("");
  var form = "";
  if (!ro() && perm(site, "write_care")) {
    var quick = ["精神好", "吃得好", "走得稳", "已休息"].map(function (w) {
      return btn("quick-care", w, ' data-site="' + site + '" data-person="' + person.id + '" data-text="' + w + '"');
    }).join(" ");
    form = card("今天做了什么", note("点一句就保存，也可以自己写。") + "<p>" + quick + "</p>" + '<textarea id="care-body" placeholder="例如：散步二十分钟"></textarea><p>' + btn("care-save", "保存", ' data-site="' + site + '" data-person="' + person.id + '" data-kind="care"') + "</p>" + statusButtons(site, person.id));
  }
  return card("照护记录", html || note("还没有照护记录。")) + form;
}
async function medsSection(site, person) {
  var see = perm(site, "see_dose") || S.lead || S.webteam;
  var canGive = !ro() && perm(site, "write_care") && !(roleRow(site) && roleRow(site).house_role === "yuanzhang"); /* 院长只看用药和记录，不发药 */
  var html = "";
  if (see) {
    var meds = [];
    try { meds = await rows("yz_meds", { select: "id,drug_name,dose,schedule", eq: [["site_id", site], ["person_id", person.id]], nulls: ["deleted_at"] }); } catch (e) { meds = []; }
    html = meds.map(function (m) {
      var dose = m.dose ? " · 剂量 " + esc(m.dose) : "";
      var give = canGive ? btn("give-dose", "发这一剂", ' data-id="' + m.id + '"') : "";
      return '<div class="row"><b>' + esc(m.drug_name) + "</b>" + dose + (m.schedule ? " · " + esc(m.schedule) : "") + "<br>" + give + "</div>";
    }).join("");
  } else if (canGive) {
    /* 护工：只有提醒和时间，没有药名和剂量。打开这一页不会自动记任何东西。 */
    var slots = [];
    try { slots = await rpc("yz_dose_slots", { site: site, person: person.id }); } catch (e) { slots = []; }
    var remindOnly = !!(HOUSE[site] && (HOUSE[site].type === "yizhan" || HOUSE[site].type === "home"));
    html = (slots || []).map(function (m, i) {
      if (remindOnly) return '<div class="row"><b>提醒吃药 ' + (i + 1) + "</b>" + (m.schedule ? " · " + esc(m.schedule) : "") + note("到时间提醒本人吃药。这里不发药，也不显示药名和剂量。") + "</div>";
      return '<div class="row"><b>提醒吃药 ' + (i + 1) + "</b>" + (m.schedule ? " · " + esc(m.schedule) : "") + (m.given_today ? " · 今天已发 " + esc(m.given_today) + " 次" : "") + "<br>" + btn("give-dose", "发这一剂", ' data-id="' + m.id + '"') + "</div>";
    }).join("");
    html = note(remindOnly ? "护工在这里只提醒吃药，不发药，也不显示药名和剂量。" : "这里不显示药名和剂量。点「发这一剂」，先看清这一剂，再点确认才记下。") + html;
  }
  var given = await rows("yz_entries", { select: "id,body,data,created_at,author_id,author_role", eq: [["institution_id", site], ["person_id", person.id], ["kind", "med_remind"]], nulls: ["deleted_at"], order: "created_at", asc: false, limit: 10 });
  given = given.filter(function (e) { return e.data && e.data.given; });
  await loadAuthors(given);
  /* B15：发药记录写药名。规则 9：护工在记录列表里看不到药名和剂量，只在亲手发那一剂时看到那一剂。 */
  var aideHere = !!(roleRow(site) && roleRow(site).house_role === "care_aide");
  var showLogName = !aideHere && !!see;
  var logNames = showLogName ? await doseLogNames(site, person.id, given) : {};
  var log = given.map(function (e) {
    var nm = showLogName ? doseLogName(e, logNames) : "";
    return '<div class="row">已发药' + (nm ? " · 药名 " + esc(nm) : "") + note(esc(byLine(e))) + "</div>";
  }).join("");
  var form = "";
  if (!ro() && perm(site, "edit_meds")) {
    form = card("加一种药", '<label>药名<input id="med-name"></label><label>剂量<input id="med-dose"></label><label>用法<input id="med-sch" placeholder="每日早餐后"></label><p>' + btn("med-add", "保存用药", ' data-site="' + site + '" data-person="' + person.id + '"') + "</p>");
  }
  return card("用药", note("只做就医协助：这里只记录医生开的药和发药，不调整处方。") + (html || note("还没有用药。"))) + card("发药记录", log || note("还没有发药记录。")) + form;
}
/* B15：发药记录对应的药名。只在本来就能看药名的身份下调用（护士、护理主管、医师、院长、负责人只读、本人和家人）。
   只读这一位的用药名单，不调用会写审计的接口。 */
async function doseLogNames(site, personId, given) {
  var names = {};
  var ids = [];
  (given || []).forEach(function (e) { var id = e.data && e.data.med_id; if (id && ids.indexOf(id) < 0) ids.push(id); });
  if (!ids.length) return names;
  var meds = [];
  try { meds = await rows("yz_meds", { select: "id,drug_name,dose", in: ["id", ids] }); } catch (e) { meds = []; }
  (meds || []).forEach(function (m) { names[m.id] = m.drug_name + (m.dose ? " · 剂量 " + m.dose : ""); });

  return names;
}
function doseLogName(e, names) {
  var d = e.data || {};
  if (d.drug_name) return d.drug_name + (d.dose ? " · 剂量 " + d.dose : "");
  return (d.med_id && names[d.med_id]) || "";
}
/* 我的家：本人和连在一起的家人可以看用药记录（规则 9：药名和剂量），只能看。 */
async function homeMedsPage(person) {
  var meds = [];
  try { meds = await rows("yz_meds", { select: "id,site_id,drug_name,dose,schedule", eq: [["person_id", person.id]], nulls: ["deleted_at"] }); } catch (e) { meds = []; }
  var html = meds.map(function (m) {
    return '<div class="row"><b>' + esc(m.drug_name) + "</b>" + (m.dose ? " · 剂量 " + esc(m.dose) : "") + (m.schedule ? " · " + esc(m.schedule) : "") + note(esc(houseName(m.site_id))) + "</div>";
  }).join("");
  var given = [];
  try { given = await rows("yz_entries", { select: "id,institution_id,data,created_at,author_id,author_role", eq: [["person_id", person.id], ["kind", "med_remind"]], nulls: ["deleted_at"], order: "created_at", asc: false, limit: 20 }); } catch (e) { given = []; }
  given = given.filter(function (e) { return e.data && e.data.given; });
  await loadAuthors(given);
  var homeNames = await doseLogNames("", person.id, given);
  var log = given.map(function (e) {
    var nm = doseLogName(e, homeNames);
    return '<div class="row">' + esc(houseName(e.institution_id)) + " · 已发药" + (nm ? " · 药名 " + esc(nm) : "") + note(esc(byLine(e))) + "</div>";
  }).join("");
  return card(esc(person.display_name) + "的用药", note("只能看，不能改。改药只由护士、护理主管或医师来做。只做就医协助。") + (html || note("还没有用药记录。"))) + card("发药记录", log || note("还没有发药记录。")) + '<p><a class="big" href="#/home/' + person.id + '">回到' + esc(person.display_name) + "的页面</a></p>";
}
/* 护工上传时只列今天分给护工的人；其他岗位列本店今天在服务的人。 */
async function uploadPeople(site, cur) {
  var row = roleRow(site);
  if (!row || row.house_role !== "care_aide") return cur;
  var ids = [];
  try { ids = await rpc("yz_aide_today", { site: site }); } catch (e) { ids = []; }
  return cur.filter(function (p) { return (ids || []).indexOf(p.id) >= 0; });
}
async function carePhotos(site, person) {
  person._site = site;
  var page = await albumPage(person, false);
  if (ro() || !perm(site, "upload_media")) return page;
  var pack = await loadSite(site);
  var cur = await uploadPeople(site, currentPeople(pack));
  if (!cur.length) return page + card("上传", note("今天没有分给您的人。请负责人在「照护管理」里写一条护工负责的每日任务。"));
  var choices = cur.map(function (p) { return '<option value="' + p.id + '"' + (p.id === person.id ? " selected" : "") + ">" + esc(p.display_name) + "</option>"; }).join("");
  return page + card("上传", note("测试期只传示意图，不传本人照片。") + '<label>这位老人<select id="up-pid">' + choices + "</select></label>" + uploadBox(site, person.id, "yz-test-media"));
}
async function contactsSection(site, person) {
  var consents = await rows("yz_consents", { select: "id,items,revoked_at", eq: [["person_id", person.id], ["site_id", site]] });
  var active = consents.filter(function (c) { return !c.revoked_at && (c.items || []).indexOf("family_contacts") >= 0; });
  if (!active.length) {
    var ask = (!ro() && roleRow(site)) ? btn("ask-consent", "请本人或家人分享", ' data-site="' + site + '" data-person="' + person.id + '" data-item="family_contacts"') : "";
    return card("家人联系方式", note("请本人／家人分享。") + ask);
  }
  var ids = active.map(function (c) { return c.id; });
  var contacts = await rows("yz_consent_contacts", { select: "display_name,relation_label,phone,consent_id", in: ["consent_id", ids] });
  var html = contacts.map(function (c) { return '<div class="row"><b>' + esc(c.relation_label) + " " + esc(c.display_name) + "</b>" + (c.phone ? note(esc(c.phone)) : "") + note("姓名不能点开。") + "</div>"; }).join("");
  return card("家人联系方式", html || note("同意里还没有勾选联系人。"));
}
async function priorSection(site, person) {
  var all = await rows("yz_entries", { select: "id,kind,body,institution_id,created_at", eq: [["person_id", person.id]], nulls: ["deleted_at"], order: "created_at", asc: false });
  var prior = all.filter(function (e) { return e.institution_id && e.institution_id !== site; });
  if (!prior.length) {
    var ask = (!ro() && roleRow(site)) ? btn("ask-consent", "请本人或家人分享", ' data-site="' + site + '" data-person="' + person.id + '" data-item="prior_records"') : "";
    return card("以前房子的记录", note("请本人／家人分享。现在看不到别的房子的记录。") + ask);
  }
  var html = prior.map(function (e) { return '<div class="row">' + esc(houseName(e.institution_id)) + " · " + esc(showBody(e.body)) + "</div>"; }).join("");
  return card("以前房子的记录", html);
}
async function sentSection(site, person) {
  var sends = await rows("yz_resource_sends", { select: "id,resource_id,note,sent_at", eq: [["person_id", person.id], ["site_id", site]], nulls: ["deleted_at"] });
  var ids = sends.map(function (s) { return s.resource_id; });
  var res = ids.length ? await rows("yz_resources", { select: "id,title", in: ["id", ids] }) : [];
  var names = {};
  res.forEach(function (r) { names[r.id] = r.title; });
  var html = sends.map(function (s) { return '<div class="row">' + esc(names[s.resource_id] || "一份资料") + (s.note ? " · " + esc(s.note) : "") + "</div>"; }).join("");
  return card("已发资料", html || note("还没有从资源库发来的资料。"));
}
async function assessSection(site, person, form) {
  var results = await rows("yz_assessment_results", { select: "id,tool_code,track,score,level,answers,assessed_on", eq: [["person_id", person.id], ["site_id", site]], nulls: ["deleted_at"], order: "assessed_on", asc: false });
  var tools = await rows("yz_assessment_tools", { select: "code,name_zh,pillar,citation,licence_tag,licence_kind,show_items,visibility", order: "sort", asc: true });
  var byCode = {};
  tools.forEach(function (t) { byCode[t.code] = t; });
  function block(track, title) {
    var rowsHtml = results.filter(function (r) { return r.track === track; }).map(function (r) {
      var t = byCode[r.tool_code] || {};
      if (displayLicenceLocked(t)) {
        return '<div class="row"><b>' + esc(t.name_zh || r.tool_code) + "</b> " + licenceTag() + " · " + esc(licensedLevelText(r.level)) + " · 原始分需授权" + note("出处：" + esc(t.citation || "")) + note(esc(r.assessed_on || "")) + "</div>";
      }
      return '<div class="row"><b>' + esc(t.name_zh || r.tool_code) + "</b> · " + esc(assessResultLevelText(r)) + (r.score != null ? " · " + esc(r.score) : "") + note(esc(r.assessed_on || "")) + "</div>";
    }).join("");
    return card(title, rowsHtml || note("还没有。"));
  }
  return block("official", "官方评估") + block("platform", "平台评估") + note("筛查结果不等于诊断；需要时只做就医协助。") + (form === false ? "" : "");
}
/* 需授权 tools (MMSE and the other licensed ones) stay unfillable. Results show the risk level; the raw score stays hidden until licensed. GB/T 42195 records an official assessment done elsewhere, so it stays open. PSQI stays fillable here (round 8: a total done elsewhere) but its score is hidden until licensed. */
function licensedLevelText(level) {
  var s = (level == null ? "" : String(level)).replace(/^\s+|\s+$/g, "");
  return s || "暂无等级";
}
/* PHQ-9、GAD-7 的「等级」录入可不填。没存等级时，按页面上已有的提醒分界显示；已存的等级照原样显示。不改库里的记录。 */
function savedAssessLevel(level) {
  return (level == null ? "" : String(level)).replace(/^\s+|\s+$/g, "");
}
function phq9Item9Value(answers) {
  if (!answers || answers.item9 == null || answers.item9 === "") return 0;
  var s = String(answers.item9);
  return /^[0-3]$/.test(s) ? Number(s) : 0;
}
function openScaleAlertText(code, score, answers) {
  if (code !== "phq9" && code !== "gad7") return "";
  if (score == null || score === "") return "";
  var n = Number(score);
  if (isNaN(n)) return "";
  var i9 = code === "phq9" ? phq9Item9Value(answers) : 0;
  if ((code === "gad7" && n >= 15) || (code === "phq9" && (n >= 20 || i9 > 0))) return "马上提醒：医师和院长";
  if (n >= 10) return "当天交给护士";
  return "未达到提醒分界";
}
function assessResultLevelText(r) {
  var saved = savedAssessLevel(r && r.level);
  if (saved) return saved;
  if (r && (r.tool_code === "phq9" || r.tool_code === "gad7")) return openScaleAlertText(r.tool_code, r.score, r.answers) || savedAssessLevel(r.level);
  return (r && r.level) || "";
}
function licenceLocked(t) { return (t.licence_kind === "needs_licence" || t.licence_kind === "confirm") && t.code !== "gbt42195" && t.code !== "psqi"; }
/* Display lock includes PSQI. GB/T 42195 stays visible. Mini-Cog follows the database (free) until Helen says otherwise. */
function displayLicenceLocked(t) { return !!t && (t.licence_kind === "needs_licence" || t.licence_kind === "confirm") && t.code !== "gbt42195"; }
async function lockedToolIndex() {
  if (S._lockedIndex) return S._lockedIndex;
  var tools = await rows("yz_assessment_tools", { select: "code,name_zh,licence_kind,citation" });
  var byName = {};
  tools.forEach(function (t) { if (displayLicenceLocked(t) && t.name_zh) byName[t.name_zh] = t; });
  S._lockedIndex = byName;
  return byName;
}
/* 家人有时读不到内部量表目录。名称里带这些写法的，仍按需授权隐藏原始分数，风险等级照常显示。不含 Barthel、Mini-Cog、GB/T 42195。 */
function nameLooksLicensed(name) {
  var n = String(name || "");
  if (!n) return false;
  return n.indexOf("Morse") >= 0 || n.indexOf("MMSE") >= 0 || n.indexOf("MNA") >= 0 || n.indexOf("AD8") >= 0 || n.indexOf("Lawton") >= 0 || n.indexOf("PSQI") >= 0;
}
function lockedToolByName(name, index) {
  if (index && index[name]) return index[name];
  if (nameLooksLicensed(name)) return { name_zh: name, citation: "", code: "" };
  return null;
}
function assessRole(site) { var row = roleRow(site); return !!(row && (row.house_role === "nurse" || row.house_role === "assessor")); }
function scaleRole(site) { return assessRole(site); }
function licenceTag() { return '<span class="lic" style="display:inline-block;background:#fdebd0;color:#8a4b16;border-radius:8px;padding:1px 8px;font-size:.85em;font-weight:700">「需授权」</span>'; }
async function assessPage(site, id) {
  if (S.webteam) await logPerson(id);
  var person = await fetchPerson(id);
  if (!person) return gate("看不到这个人。");
  var tools = await rows("yz_assessment_tools", { select: "code,name_zh,pillar,citation,licence_tag,licence_kind,show_items,measures", order: "sort", asc: true });
  var can = !ro() && perm(site, "assess");
  if (!can && !ro()) {
    return card("评估", note("评估由康护评估师和护士录入。")) + await assessSection(site, person, false);
  }
  var html = card("选评估", note("按吃、动、睡这些方面来选。标了「需授权」的（例如 MMSE），只写名称、出处，现在不能填，也不列出具体问题。"));
  PILLARS.forEach(function (p) {
    var group = tools.filter(function (t) { return t.pillar === p[0]; });
    var inner = group.map(function (t) {
      if (licenceLocked(t)) return '<div class="row"><b>' + esc(t.name_zh) + "</b> " + licenceTag() + note("出处：" + esc(t.citation)) + note("需授权，现在不能填写，也不列出具体问题。") + "</div>";
      var isScale = t.code === "phq9" || t.code === "gad7";
      var canHere = can && (!isScale || scaleRole(site));
      if (isScale && can && !scaleRole(site)) return '<div class="row"><b>' + esc(t.name_zh) + "</b>" + note("出处：" + esc(t.citation)) + note("只有康护评估师和护士能录入。") + "</div>";
      var box = canHere ? '<label class="chk"><input type="checkbox" name="tool" value="' + t.code + '" data-show="' + (t.show_items ? "1" : "0") + '">' + esc(t.name_zh) + (t.code === "psqi" ? " " + licenceTag() : "") + "</label>" : "<p><b>" + esc(t.name_zh) + "</b>" + (t.code === "psqi" ? " " + licenceTag() : "") + "</p>";
      var extra = note("出处：" + esc(t.citation) + " · " + esc(t.licence_tag || ""));
      if (t.code === "gbt42195") extra += note("这里只记录在别处做好的官方评估结果，不列出标准里的题目。");
      else if (t.code === "psqi") extra += note("「需授权」。这里只记总分，不列出题目。PSQI 不会触发紧急提醒。");
      else if (t.code === "phq9") extra += note("总分 0–27。提醒分界：10–19 分当天交给护士；20 分及以上，或第 9 题大于 0，马上提醒医师和院长。出处：Kroenke 2001。");
      else if (t.code === "gad7") extra += note("总分 0–21。提醒分界：10–14 分当天交给护士；15 分及以上马上提醒医师和院长。出处：Spitzer 2006。");
      else if (!t.show_items) extra += note("需授权");
      else extra += note("可以做简单录入。");
      var inputs = "";
      if (canHere) inputs = '<div class="tool-box" data-code="' + t.code + '" hidden><label>总分<input id="sc-' + t.code + '" inputmode="decimal"></label>' +
        (t.code === "phq9" ? '<label>第 9 题（有不如死掉或用某种方式伤害自己的念头）<select id="i9-phq9"><option value="">请选</option><option value="0">0 完全没有</option><option value="1">1 好几天</option><option value="2">2 一半以上的天数</option><option value="3">3 几乎每天</option></select></label>' : "") +
        '<label>等级<input id="lv-' + t.code + '"></label>' + (t.show_items && !isScale ? '<label>一句说明<input id="nt-' + t.code + '"></label>' : "") + "</div>";
      return box + extra + inputs;
    }).join("") || note("这一支柱还没有可选的工具。");
    html += '<div class="grp"><b>' + p[1] + "</b>" + inner + "</div>";
  });
  if (can) html += "<p>" + btn("assess-save", "保存勾选的评估", ' data-site="' + site + '" data-person="' + id + '"') + "</p>";
  html += await assessSection(site, person, false);
  return html;
}

function paint() {
  var r = parse();
  var site = "INS-0005";
  if (r.page === "h" && HOUSE[r.parts[1]]) site = r.parts[1];
  else if (S.lead && !S.familySide) site = "INS-0002";
  else if (!S.familySide && !S.webteam && S.current) site = defaultSite();
  var h = HOUSE[site] || { short: "房子", color: "#1f8a72", deep: "#0f5f50", bg: "#e7f6f1", type: "" };
  var root = document.documentElement.style;
  root.setProperty("--teal", h.color);
  root.setProperty("--deep", h.deep);
  root.setProperty("--bg", h.bg);
  var onHouse = r.page === "h" && HOUSE[r.parts[1]];
  document.getElementById("ttl").textContent = (!S.current || onHouse || (r.page === "home" && S.familySide)) ? h.short : "院后健康";
  var sub = whoZh() || "请登录";
  if (S.webteam) sub = "技术团队 · 查看会被记下";
  document.getElementById("sub").textContent = sub;
  var sw = document.getElementById("sw");
  sw.textContent = S.current ? "切换身份" : "登录";
  document.getElementById("houses").innerHTML = HOUSE_ORDER.map(function (id) {
    var on = id === site ? ' class="on"' : "";
    if (!onHouse && !(r.page === "home" && S.familySide)) on = "";
    return '<a' + on + ' href="#/h/' + id + '">' + HOUSE[id].short + "</a>";
  }).join("");
  document.getElementById("bottom").innerHTML = tabs(site);
}
function tabs(site) {
  function a(href, text) { var on = location.hash.indexOf(href) === 0 ? ' class="on"' : ""; return "<a" + on + ' href="' + href + '">' + text + "</a>"; }
  if (!S.current) return a("#/resources", "资源") + a("#/enter", "登录");
  if (S.webteam) return a("#/web", "全部房子") + a("#/check", "核对机构") + a("#/resources", "资源") + a("#/audit", "审计日志");
  if (S.lead) return a("#/summary", "总览") + a("#/roles", "角色分配") + a("#/resources", "资源");
  if (S.familySide) return a("#/home", "首页") + a("#/home/me/circle", "家人") + a("#/home/me/notices", "通知") + a("#/resources", "资源");
  return a("#/h/" + site, "首页") + a("#/h/" + site + "/people", "老人") + a("#/resources", "资源") + a("#/h/" + site + "/more", "更多");
}

async function show() {
  var r = parse();
  if (r.page === "pick") return pickPage();
  if (r.page === "unassigned") return unassignedPage();
  if (r.page === "enter") return enterPage() + (S.current ? "" : card("还没登录", note("还没登录时，只能看公开的资料。") + '<p><a class="btn" href="#/resources">看公开资料</a></p>'));
  if (r.page === "resources") return resourcePage();
  if (!S.current && (r.page === "h" || r.page === "home")) return enterPage();
  if (!S.current) return gate("请先登录。未登录只能看资源库的公开部分。");
  if (r.page === "web") return (S.webteam || S.lead) ? allHousesPage() : gate("这一页是技术团队用的。");
  if (r.page === "summary") return summaryPage();
  if (r.page === "roles") return rolesPage();
  if (r.page === "audit") return auditPage();
  if (r.page === "claim") return claimPage(r.q.token || "");
  if (r.page === "rel") return relPage(r.parts[1]);
  if (r.page === "consent") return consentPage(r.parts[1], r.parts[2], r.q.request || "");
  if (r.page === "home") return homeRouter(r);
  if (r.page === "h") return houseRouter(r);
  return gate("没有这一页。");
}
async function render() {
  var n = ++S.seq;
  window.scrollTo(0, 0);
  paint();
  var app = document.getElementById("app");
  app.innerHTML = note("正在读取…");
  if (!S.ready) return;
  try {
    var html = await show();
    if (n !== S.seq) return;
    app.innerHTML = errBox() + flashBox() + html;
    paint(); /* 机构站点的名字是打开页面时才读到的，读完再画一次页头 */
    S.err = "";
  } catch (e) {
    if (n !== S.seq) return;
    app.innerHTML = card("没有完成", "<p>" + esc(errText(e)) + "</p>");
  }
}

function val(id) { var el = document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
function checked(name) {
  var out = [];
  document.querySelectorAll('input[name="' + name + '"]:checked').forEach(function (el) { out.push(el.value); });
  return out;
}
async function actDo(act, el) {
  if (act === "people-filter") { S.peopleFilter = { site: el.getAttribute("data-site"), show: el.getAttribute("data-show") === "ended" ? "ended" : "serving" }; render(); return; }
  if (act === "back") { history.back(); return; }
  if (act === "sos") return openModal("紧急", "<p>紧急情况请同时电话或当面告诉身边的人。这里只做就医协助，不代替急救电话。</p><p>" + btn("close-modal", "知道了") + "</p>");
  if (act === "voice") return voiceModal();
  if (act === "close-modal") { document.getElementById("modal").hidden = true; return; }
  if (act === "tap") return tap(el.getAttribute("data-login"));
  if (act === "signout") { return doSignOut(); }
  if (act === "claim-fill") { document.getElementById("claim-token").value = el.getAttribute("data-token"); document.getElementById("claim-year").value = el.getAttribute("data-year"); return; }
  if (act === "claim") return doClaim();
  if (act === "open-rel") return openRel(el.getAttribute("data-id"));
  if (act === "save-profile") return saveProfile(el.getAttribute("data-id"));
  if (act === "corr-send") return sendCorrection(el.getAttribute("data-id"));
  if (act === "corr-apply") return reviewCorrection(el.getAttribute("data-id"), true);
  if (act === "corr-decline") return reviewCorrection(el.getAttribute("data-id"), false);
  if (act === "agent-set") return setAgent(el.getAttribute("data-person"));
  if (act === "sig-override") return overrideSignature(el.getAttribute("data-id"));
  if (act === "story-new") return storyNew(el.getAttribute("data-person"));
  if (act === "story-save") return storySave(el.getAttribute("data-id"));
  if (act === "share-save") return shareSave(el);
  if (act === "decline") { await rpc("yz_decline_request", { request_id: el.getAttribute("data-id") }); ok("已记下不同意"); go("#/home/me/notices"); return; }
  if (act === "revoke") return revoke(el.getAttribute("data-id"));
  if (act === "consent-yes") return giveConsent(el);
  if (act === "register") return doRegister(el.getAttribute("data-site"));
  if (act === "match-yes" || act === "match-wait") {
    var cb = document.getElementById("mc-consent");
    S.pendingReg = Object.assign({}, S.pendingReg, { site: el.getAttribute("data-site"), link_person_id: el.getAttribute("data-person"), not_same: false,
      confirm_name: val("mc-name"), confirm_phone: val("mc-phone"),
      consent_given: act === "match-yes" && (!cb || cb.checked), consent_by: val("mc-consent-by") || "本人", from_match: true });
    if (act === "match-wait") S.pendingReg.consent_given = false;
    return doRegister(el.getAttribute("data-site"));
  }
  if (act === "match-no") {
    S.pendingReg = Object.assign({}, S.pendingReg, { site: el.getAttribute("data-site"), not_same: true });
    delete S.pendingReg.link_person_id;
    return doRegister(el.getAttribute("data-site"));
  }
  if (act === "news-save") return saveNews(el.getAttribute("data-site"));
  if (act === "care-save") return saveCare(el);
  if (act === "quick-care") return quickCare(el);
  if (act === "task-status") return saveTask(el);
  if (act === "med-add") return addMed(el);
  if (act === "webteam-invite") return setWebteamInvite(el);
  if (act === "give-dose") return giveDose(el.getAttribute("data-id"));
  if (act === "dose-confirm") return confirmDose(el.getAttribute("data-id"));
  if (act === "dose-confirm-again") return confirmDose(el.getAttribute("data-id"), true);
  if (act === "upload") return doUpload(el);
  if (act === "assess-save") return saveAssess(el);
  if (act === "ask-consent") return askConsent(el);
  if (act === "end-svc") return endSvc(el.getAttribute("data-id"));
  if (act === "reset-house") return doReset(el.getAttribute("data-site"), false);
  if (act === "reset-mine") return doReset(el.getAttribute("data-site"), true);
  if (act === "reset-all") return resetAll();
  if (act === "pick-user") { S.pickUser = el.getAttribute("data-id"); ok("已选好"); return; }
  if (act === "role-save") return saveRole();
  if (act === "role-end") { await rpc("yz_end_role", { role_id: el.getAttribute("data-id"), end_on: ymd() }); ok("已结束"); render(); return; }
  if (act === "access-self") { fail("cannot_set_self"); try { await rpc("yz_set_access", { site: defaultSite(), target: S.uid, perm: "see_patients", allowed: true }); } catch (e) { fail(e); } return; }
  if (act === "access-lock") { try { await rpc("yz_set_access", { site: el.getAttribute("data-site"), target: el.getAttribute("data-user"), perm: el.getAttribute("data-perm"), allowed: true }); } catch (e) { fail(e); return; } return; }
  if (act === "access-on" || act === "access-off" || act === "access-clear") return setAccess(el, act);
  if (act === "res-add") return addResource();
  if (act === "res-pick") return pickSend();
  if (act === "res-send") return sendResource(el);
  if (act === "tool-toggle") return;
}
async function onAct(act, el) { try { await actDo(act, el); } catch (e) { fail(e); } }

async function tap(login) {
  var back = location.hash;
  var appEl = document.getElementById("app");
  if (appEl) appEl.innerHTML = card("正在登录…", note("马上进入这个身份的首页。"));
  window.scrollTo(0, 0);
  var res = await sb.auth.signInWithPassword({ email: login + "@test.yuanhou.local", password: "Demo1234" });
  if (res.error) { fail(res.error, "登录"); return; }
  await refreshIdentity();
  var r = parse();
  var site = r.page === "h" ? r.parts[1] : "";
  S.lastSite = site && site !== "INS-0005" && roleRow(site) ? site : "";
  S.authorNames = {};
  if (site && canOpenHouse(site)) { go(back); return; }
  go(homeHash());
}
async function doClaim() {
  var token = val("claim-token");
  var year = parseInt(val("claim-year"), 10);
  if (!token || !year) { fail("请填写口令和出生年份。"); return; }
  var data = await rpc("yz_claim", { token: token, birth_year: year });
  await refreshIdentity();
  S.flash = "<p><b>已认领</b>。编号 " + esc(data && data.yh_no || "") + "</p>";
  toast("已认领");
  go("#/home");
}
async function openRel(id) {
  var view = await rpc("yz_relative_view", { relative: id });
  if (S.webteam) await logPerson(id);
  if (view && view.mode === "full") { go("#/home/" + id); return; }
  S.flash = "";
  go("#/rel/" + id);
}
async function saveProfile(id) {
  var year = val("pf-year");
  var person = await fetchPerson(id);
  var extra = Object.assign({}, (person && person.extra) || {}, { note: val("pf-note") });
  var patch = { sex: val("pf-sex"), contact_phone: val("pf-phone"), extra: extra };
  if (document.getElementById("pf-name")) { patch.display_name = val("pf-name"); patch.birth_year = year ? parseInt(year, 10) : null; }
  var res = await sb.from("yz_people").update(patch).eq("id", id);
  if (res.error) return fail(res.error, "保存");
  S.mine = null;
  ok("已保存");
  render();
}
async function storyNew(pid) {
  var body = val("st-new-body");
  if (!body) return fail("请写故事正文。");
  var res = await sb.from("yz_family_stories").insert({ person_id: pid, title: val("st-new-title"), body: body, author_id: S.uid, author_name: S.current.name });
  if (res.error) return fail(res.error, "故事");
  ok("已保存");
  render();
}
async function storySave(id) {
  var res = await sb.from("yz_family_stories").update({ title: val("st-title-" + id), body: val("st-body-" + id) }).eq("id", id);
  if (res.error) return fail(res.error, "故事");
  ok("已保存");
}
async function shareSave(el) {
  var owner = el.getAttribute("data-owner");
  var viewer = el.getAttribute("data-viewer");
  var id = el.getAttribute("data-id");
  var sections = checked("sh-" + viewer);
  var res = id
    ? await sb.from("yz_share_settings").update({ sections: sections, updated_by: S.uid }).eq("id", id)
    : await sb.from("yz_share_settings").insert({ owner_person_id: owner, viewer_person_id: viewer, sections: sections, updated_by: S.uid });
  if (res.error) return fail(res.error, "分享");
  ok("已保存");
  render();
}
async function revoke(id) {
  if (!window.confirm("撤回之后，这座房子马上看不到家人联系方式和以前的记录。确定撤回？")) return;
  await rpc("yz_revoke_consent", { consent_id: id });
  ok("已撤回");
  render();
}
async function giveConsent(el) {
  var items = [];
  if (document.getElementById("ag-contacts") && document.getElementById("ag-contacts").checked) items.push("family_contacts");
  if (document.getElementById("ag-album") && document.getElementById("ag-album").checked) items.push("album");
  if (document.getElementById("ag-prior") && document.getElementById("ag-prior").checked) items.push("prior_records");
  var exp = val("ag-exp") || "service_end_plus_3m";
  var payload = {
    person_id: el.getAttribute("data-person"),
    site_id: el.getAttribute("data-site"),
    consenter_person_id: el.getAttribute("data-consenter"),
    items: items,
    contact_person_ids: checked("ct"),
    expiry_kind: exp,
    expires_at: exp === "custom" && val("ag-date") ? val("ag-date") + "T23:59:00+08:00" : null,
    request_id: el.getAttribute("data-request") || null,
    start_service: false
  };
  var data = await rpc("yz_give_consent", { payload: payload });
  ok("已同意");
  S.flash = "<p>已同意。同意人关系：" + esc((data && data.consenter_relation) || "") + "</p>";
  go("#/home/" + payload.person_id + "/consents");
}
function matchCard(m) {
  var people = (m.candidates || []).map(function (c) {
    return '<div class="row"><b>编号 ' + esc(c.yh_no || "") + "</b>" + (c.birth_year ? " · " + esc(c.birth_year) + " 年" : "") +
      (c.consent_on_file ? "<br>本人已经同意这家房子。" : "") + (c.pending_request ? "<br>已经有一条同意请求在等本人回复。" : "") + "</div>" +
      '<div class="row"><p><b>第 1 步：工作人员核对姓名和电话</b></p>' +
      '<label>本人说的姓名<input id="mc-name" autocomplete="off"></label>' +
      '<label>本人说的电话<input id="mc-phone" inputmode="tel" autocomplete="off"></label>' +
      note("和已有记录对不上就不能连。") +
      '<p><b>第 2 步：本人同意</b></p>' +
      (c.consent_on_file ? note("记录里已有本人对这家房子的同意。") :
        '<label class="chk"><input type="checkbox" id="mc-consent">本人（或代理人、子女）当面同意连到这家房子</label>' +
        '<label>谁同意的<select id="mc-consent-by"><option value="本人">本人</option><option value="代理人">代理人</option><option value="子女">子女</option></select></label>') +
      '<p>' + btn("match-yes", "核对好了，连到这一份", ' data-person="' + c.person_id + '" data-site="' + m.site + '"') + " " +
      btnG("match-wait", "本人还没同意，先不连", ' data-person="' + c.person_id + '" data-site="' + m.site + '"') + "</p></div>";
  }).join("");
  return card("这个人已经有记录", note("全库只有一份。请确认是不是同一位。连之前要：工作人员核对姓名和电话，本人同意。不会自动合并，也不会按城市另建一份。") + people + btn("match-no", "不是同一个人", ' data-site="' + m.site + '"'));
}
async function doRegister(site) {
  var base = S.pendingReg && S.pendingReg.site === site ? S.pendingReg : null;
  var payload = {
    display_name: val("rg-name") || (base && base.display_name) || "",
    sex: val("rg-sex") || (base && base.sex) || "",
    birth_year: parseInt(val("rg-year") || (base && base.birth_year) || "", 10) || null,
    contact_phone: val("rg-phone") || (base && base.contact_phone) || ""
  };
  if (base && base.link_person_id) {
    payload.link_person_id = base.link_person_id;
    payload.confirm_name = base.confirm_name || "";
    payload.confirm_phone = base.confirm_phone || "";
    payload.consent_given = !!base.consent_given;
    payload.consent_by = base.consent_by || "本人";
  }
  if (base && base.not_same) payload.not_same = true;
  if (!payload.display_name) return fail("请填写姓名。");
  try {
    var data = await rpc("yz_org_register_patient", { site: site, payload: payload });
    S.pendingReg = Object.assign({ site: site }, payload);
    delete S.pendingReg.link_person_id;
    delete S.pendingReg.not_same;
    if (data && data.status === "waiting_consent") {
      S.match = null; S.lastReg = data; S.pendingReg = null;
      ok("已请本人同意，同意之前不连到这家房子");
      render();
      return;
    }
    if (data && data.status === "match_found") {
      S.match = data;
      S.match.site = site;
      S.lastReg = null;
      render();
      return;
    }
    S.match = null;
    S.lastReg = data;
    ok(data && data.status === "linked" ? "已连到已有的一份记录" : "已保存");
    render();
  } catch (e) {
    if (base && base.from_match) { delete S.pendingReg.link_person_id; delete S.pendingReg.from_match; }
    fail(e, "登记");
  }
}
async function saveNews(site) {
  var body = val("news-body");
  if (!body) return fail("请写内容。");
  var res = await sb.from("yz_entries").insert({ institution_id: site, person_id: null, kind: "news", body: body, data: {}, author_id: S.uid, author_role: (roleRow(site) && roleRow(site).house_role) || "" });
  if (res.error) return fail(res.error, "动态");
  ok("已保存");
  render();
}
async function saveCare(el) {
  var body = val("care-body");
  if (!body) return fail("请写内容。");
  var res = await sb.from("yz_entries").insert({ institution_id: el.getAttribute("data-site"), person_id: el.getAttribute("data-person"), kind: el.getAttribute("data-kind") || "care", body: body, data: {}, author_id: S.uid, author_role: (roleRow(el.getAttribute("data-site")) && roleRow(el.getAttribute("data-site")).house_role) || "" });
  if (res.error) return fail(res.error, "照护");
  ok("已保存");
  render();
}
async function quickCare(el) {
  var site = el.getAttribute("data-site");
  var res = await sb.from("yz_entries").insert({ institution_id: site, person_id: el.getAttribute("data-person"), kind: "care", body: el.getAttribute("data-text") || "记下了", data: {}, author_id: S.uid, author_role: (roleRow(site) && roleRow(site).house_role) || "" });
  if (res.error) return fail(res.error, "照护");
  ok("已保存");
  render();
}
async function saveTask(el) {
  var site = el.getAttribute("data-site");
  var status = el.getAttribute("data-status");
  var pid = el.getAttribute("data-person");
  if (!pid) return fail("请先打开一位老人，再记状态。");
  var res = await sb.from("yz_entries").insert({ institution_id: site, person_id: pid, kind: "task", body: "今天的照护", data: { status: status }, author_id: S.uid, author_role: (roleRow(site) && roleRow(site).house_role) || "" });
  if (res.error) return fail(res.error, "状态");
  ok("已记下：" + status);
  render();
}
async function addMed(el) {
  var res = await sb.from("yz_meds").insert({ person_id: el.getAttribute("data-person"), site_id: el.getAttribute("data-site"), drug_name: val("med-name"), dose: val("med-dose"), schedule: val("med-sch"), created_by: S.uid });
  if (res.error) return fail(res.error, "用药");
  ok("已保存");
  render();
}
async function setWebteamInvite(el) {
  var on = el.getAttribute("data-on") === "1";
  try { await rpc("yz_webteam_invite_set", { person: el.getAttribute("data-person"), invite: on }); ok(on ? "已邀请技术团队" : "已取消邀请"); render(); }
  catch (e) { fail(e); }
}
async function giveDose(id) {
  var data = await rpc("yz_dose_preview", { med_id: id });
  var warn = data.already_given
    ? '<section class="card errline"><h2>请注意</h2><p>这种药今天已经发过 ' + esc(data.given_today) + ' 次（用法：' + esc(data.schedule || "每日一次") + '）。不要重复发。</p>' + (data.can_repeat ? "" : "<p>确实需要再发一次时，由护士、护理主管或医师来记。</p>") + "</section>"
    : "";
  var nums = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
  var slotLine = S.aide ? "<p><b>第" + (nums[(data.slot_no || 1) - 1] || data.slot_no) + "剂</b>" + (data.schedule ? " · " + esc(data.schedule) : "") + "</p>" : "";
  var confirmBtn = data.already_given
    ? (data.can_repeat ? btn("dose-confirm-again", "今天再发一次", ' data-id="' + esc(id) + '"') : note("「今天再发一次」只有护士、护理主管或医师可以做。请告诉护士或护理主管。"))
    : btn("dose-confirm", "确认已发", ' data-id="' + esc(id) + '"');
  openModal(data.already_given ? "今天已经发过这一剂" : "发这一剂之前，先核对", slotLine + warn + "<p>药名：<b>" + esc(data.drug_name) + "</b></p><p>剂量：<b>" + esc(data.dose) + "</b></p>" + (data.schedule ? "<p>用法：" + esc(data.schedule) + "</p>" : "") +
    note("还没有记下。真的发到本人手里之后，再点确认。") + "<p>" + confirmBtn + " " + btnG("close-modal", data.already_given ? "不再发，关掉" : "还没发，关掉") + "</p>");
}
async function confirmDose(id, again) {
  try { await rpc("yz_give_dose", { med_id: id, confirm_repeat: !!again }); }
  catch (e) {
    document.getElementById("modal").hidden = true;
    if (String((e && e.message) || e).indexOf("dose_already_given_today") >= 0) return giveDose(id);
    throw e;
  }
  document.getElementById("modal").hidden = true;
  ok("已记下：已发药");
  render();
}
async function doSignOut() {
  try { await sb.auth.signOut({ scope: "local" }); } catch (e) { /* 本机退出即可 */ }
  try { Object.keys(localStorage).forEach(function (k) { if (/^sb-.*-auth-token$/.test(k)) localStorage.removeItem(k); }); } catch (e2) { /* ignore */ }
  await refreshIdentity();
  S.lastSite = ""; S.mine = null; S.pickUser = null; S.match = null; S.lastReg = null; S.authorNames = {};
  toast("已退出");
  if (location.hash === "#/enter") render(); else location.hash = "#/enter";
}
async function doUpload(el) {
  var input = document.getElementById("up-file");
  var file = input && input.files && input.files[0];
  if (!file) return fail("请先选择文件。");
  var map = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heic", "application/pdf": "pdf", "video/mp4": "mp4", "video/quicktime": "mov" };
  if (!map[file.type]) return fail("这个文件类型不能传。只能是 jpeg、png、webp、heic、PDF、mp4。");
  if (file.size > 25 * 1024 * 1024) return fail("文件超过 25 MB。");
  var bucket = el.getAttribute("data-bucket");
  var site = el.getAttribute("data-site");
  var pid = (document.getElementById("up-pid") && document.getElementById("up-pid").value) || el.getAttribute("data-person");
  if (!pid) return fail("请选择要传到谁的页面。");
  var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(16) + Math.random().toString(16).slice(2));
  var path = bucket === "yz-family-media" ? (pid + "/" + id + "." + map[file.type]) : (site + "/person/" + pid + "/" + id + "." + map[file.type]);
  var up = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) return fail(up.error, "上传");
  var cap = val("up-cap") || "示意图";
  var ins = bucket === "yz-family-media"
    ? await sb.from("yz_family_media").insert({ person_id: pid, storage_path: path, mime: file.type, size_bytes: file.size, caption: cap, uploaded_by: S.uid })
    : await sb.from("yz_media").insert({ institution_id: site, person_id: pid, storage_path: path, mime: file.type, size_bytes: file.size, caption: cap, uploaded_by: S.uid });
  if (ins.error) return fail(ins.error, "保存文件记录");
  ok("已保存");
  render();
}
async function saveAssess(el) {
  var site = el.getAttribute("data-site");
  var pid = el.getAttribute("data-person");
  if (!assessRole(site)) return fail("评估由康护评估师和护士录入。");
  var tools = checkedNames("tool");
  if (!tools.length) return fail("请先勾选评估。");
  for (var i = 0; i < tools.length; i++) {
    var code = tools[i];
    var showItems = false;
    document.querySelectorAll('input[name="tool"]').forEach(function (n) { if (n.value === code) showItems = n.getAttribute("data-show") === "1"; });
    var answers = showItems ? { note: val("nt-" + code) } : {};
    var score = val("sc-" + code);
    if (code === "phq9" || code === "gad7") {
      if (!scaleRole(site)) return fail("PHQ-9 和 GAD-7 只有康护评估师和护士能录入。");
      var max = code === "phq9" ? 27 : 21;
      if (score === "" || isNaN(Number(score)) || Number(score) < 0 || Number(score) > max) return fail("请填写 0 到 " + max + " 之间的总分。");
      answers = {};
    }
    if (code === "phq9") {
      var i9 = val("i9-phq9");
      if (i9 === "") return fail("请选 PHQ-9 第 9 题。");
      answers.item9 = i9;
    }
    var res = await sb.from("yz_assessment_results").insert({
      person_id: pid, site_id: site, tool_code: code, track: code === "gbt42195" ? "official" : "platform",
      score: score === "" ? null : Number(score), level: val("lv-" + code), answers: answers,
      assessed_on: ymd(), assessed_by: S.uid, assessor_role: (roleRow(site) && roleRow(site).house_role) || "", assessor_name: S.current.name
    });
    if (res.error) {
      var em = res.error.message || "";
      if (/assess_nurse_or_assessor_only/.test(em)) return fail("评估由康护评估师和护士录入。");
      if (/scale_nurse_or_assessor_only/.test(em)) return fail("PHQ-9 和 GAD-7 只有康护评估师和护士能录入。");
      return fail(res.error, "评估");
    }
  }
  ok("已保存");
  go("#/h/" + site + "/p/" + pid);
}
function checkedNames(name) { return checked(name); }
async function askConsent(el) {
  await rpc("yz_request_consent", { site: el.getAttribute("data-site"), person: el.getAttribute("data-person"), items: [el.getAttribute("data-item")], note: "请本人或家人分享" });
  ok("已发出请求");
}
async function endSvc(id) {
  if (!window.confirm("结束后，这座房子马上看不到这位老人。确定结束？")) return;
  await rpc("yz_end_service", { service_id: id, end_on: ymd() });
  ok("已结束");
  render();
}
async function removePaths(data) {
  var media = (data && data.media_paths) || [];
  var fam = (data && data.family_media_paths) || [];
  if (typeof media === "string") { try { media = JSON.parse(media); } catch (e) { media = []; } }
  if (typeof fam === "string") { try { fam = JSON.parse(fam); } catch (e2) { fam = []; } }
  if (media.length) await sb.storage.from("yz-test-media").remove(media);
  if (fam.length) await sb.storage.from("yz-family-media").remove(fam);
}
async function doReset(site, mine) {
  if (!window.confirm(mine ? "清掉您这次输入的内容？" : "重置这座房子的测试数据？")) return;
  var data = await rpc("yz_reset", { inst: site, mine_only: !!mine });
  await removePaths(data);
  ok("已重置");
  render();
}
async function resetAll() {
  if (!window.confirm("重置全部测试房子，恢复示例数据？")) return;
  var sites = ["INS-0002", "INS-0003", "INS-0004", "INS-0005", "INS-0006"];
  for (var i = 0; i < sites.length; i++) {
    var data = await rpc("yz_reset", { inst: sites[i], mine_only: false });
    await removePaths(data);
  }
  ok("示例数据已恢复");
  render();
}
async function saveRole() {
  if (!S.pickUser) return fail("请先点一位员工。");
  if (S.pickUser === S.uid) return fail("cannot_assign_self");
  var sites = checked("role-site");
  var work = val("role-work");
  var end = val("role-end");
  if (work === "part_time" && !end) return fail("兼职请填写结束日期。");
  await rpc("yz_assign_role", { payload: { user_id: S.pickUser, site_ids: sites, house_role: val("role-name"), work_type: work, starts_on: val("role-start") || ymd(), ends_on: end || null } });
  ok("已保存");
  await refreshIdentity();
  render();
}
async function setAccess(el, act) {
  var allowed = act === "access-clear" ? null : act === "access-on";
  await rpc("yz_set_access", { site: el.getAttribute("data-site"), target: el.getAttribute("data-user"), perm: el.getAttribute("data-perm"), allowed: allowed });
  ok(act === "access-clear" ? "已恢复默认" : "已保存");
  render();
}
async function addResource() {
  var res = await sb.from("yz_resources").insert({ pillar: val("rs-pillar") || "other", kind: "handout", title: val("rs-title"), summary: val("rs-summary"), visibility: val("rs-vis") || "public", created_by: S.uid });
  if (res.error) return fail(res.error, "资料");
  ok("已保存");
  render();
}
async function pickSend() {
  var site = val("rs-send-site");
  var rid = val("rs-send-id");
  if (!site || !rid) return fail("请选择资料和房子。");
  var pack = await loadSite(site);
  var cur = currentPeople(pack);
  S.flash = cur.map(function (p) { return '<button type="button" class="big" data-act="res-send" data-person="' + p.id + '" data-site="' + site + '" data-res="' + rid + '">' + esc(p.display_name) + "</button>"; }).join("") || note("这座房子今天没有在服务的人。");
  render();
}
async function sendResource(el) {
  var res = await sb.from("yz_resource_sends").insert({ person_id: el.getAttribute("data-person"), site_id: el.getAttribute("data-site"), resource_id: el.getAttribute("data-res"), note: "从资源库发出", sent_by: S.uid });
  if (res.error) return fail(res.error, "发送");
  ok("已发给这位老人");
}
function openModal(title, body) {
  var m = document.getElementById("modal");
  m.hidden = false;
  m.innerHTML = '<div class="box"><h2>' + title + "</h2>" + body + "</div>";
}
function voiceModal() {
  var rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  openModal("语音输入", note("说完后请确认再保存。这个浏览器若不支持，就直接打字。") + '<textarea id="voice-text"></textarea><p>' + btn("voice-go", "开始说话") + " " + btn("voice-save", "保存成一条记录") + "</p>");
  if (!rec) document.getElementById("voice-text").placeholder = "这个浏览器不能语音，请打字。";
}
async function voiceGo() {
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) return fail("这个浏览器不能语音，请直接打字。");
  var rec = new Rec();
  rec.lang = "zh-CN";
  rec.onresult = function (ev) { var t = document.getElementById("voice-text"); if (t) t.value = ev.results[0][0].transcript; };
  rec.start();
}
async function voiceSave() {
  var text = val("voice-text");
  if (!text) return fail("没有文字。");
  var r = parse();
  if (r.page === "home" && S.familySide) {
    var list = await myPeople();
    var self = mySelf(list);
    var pid = (r.parts[1] && r.parts[1] !== "me" && r.parts[1]) || (self && self.id);
    if (!pid) return fail("没有找到要写到谁的页面。");
    var ins = await sb.from("yz_family_stories").insert({ person_id: pid, title: "语音", body: text, author_id: S.uid, author_name: S.current.name });
    if (ins.error) return fail(ins.error, "语音");
  } else if (r.page === "h" && r.parts[3] && !ro() && perm(r.parts[1], "write_care")) {
    var res = await sb.from("yz_entries").insert({ institution_id: r.parts[1], person_id: r.parts[3], kind: "care", body: text, data: { voice: true }, author_id: S.uid, author_role: (roleRow(r.parts[1]) && roleRow(r.parts[1]).house_role) || "" });
    if (res.error) return fail(res.error, "语音");
  } else return fail("这一页不能用语音保存。");
  document.getElementById("modal").hidden = true;
  ok("已保存");
  render();
}

document.body.addEventListener("click", function (e) {
  var el = e.target.closest && e.target.closest("[data-act]");
  if (!el) return;
  if (el.tagName === "A") return;
  e.preventDefault();
  var act = el.getAttribute("data-act");
  if (act === "voice-go") { voiceGo(); return; }
  if (act === "voice-save") { voiceSave(); return; }
  onAct(act, el);
});
document.body.addEventListener("change", function (e) {
  if (e.target && e.target.name === "tool") {
    var box = document.querySelector('.tool-box[data-code="' + e.target.value + '"]');
    if (box) box.hidden = !e.target.checked;
  }
});

function boot() {
  if (!window.supabase || !window.supabase.createClient) {
    document.getElementById("app").innerHTML = card("页面没有准备好", "<p>登录组件没有加载。</p>");
    return;
  }
  sb = window.supabase.createClient(SB_URL, SB_KEY);
  window.addEventListener("hashchange", function () { clearNotices(); render(); });
  document.getElementById("app").innerHTML = note("正在读取…");
  refreshIdentity().then(function () { S.ready = true; if (!location.hash) location.hash = "#/enter"; render(); }, function (e) { S.ready = true; fail(e, "登录"); render(); });
}
boot();

var prevHouseCorr = houseHome;
houseHome = async function (site, onlyPeople) {
  var html = await prevHouseCorr(site, onlyPeople);
  if (!onlyPeople && !isFrontDesk(site)) html = (await staffCorrections(site)) + html;
  return html;
};

/* 合作医院：出院转回。服务房子：看到转来的人，再按同意登记。 */
async function referralPage(site) {
  var list = [];
  try { list = await rpc("yz_referrals_for", { site: site }) || []; } catch (e) { list = []; }
  var targets = ["INS-0004", "INS-0003", "INS-0002", "INS-0006"].map(function (id) { return '<option value="' + id + '">' + esc(HOUSE[id].name) + "</option>"; }).join("");
  var sent = list.map(function (x) {
    return '<div class="row"><b>' + esc(x.display_name) + "</b>" + (x.birth_year ? " · " + esc(x.birth_year) + " 年" : "") + "<br>出院转回到：" + esc(x.target_name || x.target_site) + (x.note ? note("说明：" + esc(x.note)) : "") + note(esc(when(x.created_at))) + "</div>";
  }).join("");
  return card("出院转回", note("合作医院不登记新人。把这位转给服务房子，由房子在本人（或代理人、子女）同意后登记。只用虚构资料。") +
    '<label>姓名<input id="rf-name" autocomplete="off"></label><label>出生年份<input id="rf-year" inputmode="numeric" placeholder="例如 1945"></label>' +
    '<label>转到哪座房子<select id="rf-site">' + targets + '</select></label><label>说明（可不填）<input id="rf-note"></label>' +
    "<p>" + btn("referral-send", "出院转回", ' data-site="' + site + '"') + "</p>") +
    card("已办理的出院转回", sent || note("还没有办理出院转回。"));
}
async function sendReferral(site) {
  var nm = val("rf-name");
  if (!nm) return fail("请填写姓名。");
  var yr = val("rf-year");
  try { await rpc("yz_send_referral", { target_site: val("rf-site"), payload: { display_name: nm, birth_year: yr || null, note: val("rf-note") || "" } }); }
  catch (e) { return fail(e, "出院转回"); }
  ok("已办理出院转回");
  render();
}
async function referralsCard(site) {
  if (!HOUSE[site] || HOUSE[site].type === "hezuo" || HOUSE[site].type === "home") return "";
  var list = [];
  try { list = await rpc("yz_referrals_for", { site: site }) || []; } catch (e) { return ""; }
  if (!list.length) return "";
  return card("合作医院出院转回的人", note("由本店在本人（或代理人、子女）同意后，用「登记一位新人」登记。") + list.map(function (x) {
    return '<div class="row"><b>' + esc(x.display_name) + "</b>" + (x.birth_year ? " · " + esc(x.birth_year) + " 年" : "") + note("来自：" + esc(x.from_name || "合作医院") + " · " + esc(when(x.created_at))) + (x.note ? note("说明：" + esc(x.note)) : "") + "</div>";
  }).join("") + '<p><a class="btn" href="#/h/' + site + '/reg">登记一位新人</a></p>');
}
/* 最高风险筛查提醒 */
async function riskCard(site) {
  var row = roleRow(site);
  if (!row || ["physician", "yuanzhang", "nurse", "supervisor", "zhanzhang", "xiaoyuan_lead"].indexOf(row.house_role) < 0) return "";
  var list = [];
  try { list = await rpc("yz_risk_alerts", { site: site }) || []; } catch (e) { return ""; }
  if (!list.length) return "";
  var urgent = list.filter(function (x) { return x.level === "urgent"; });
  var nurse = list.filter(function (x) { return x.level === "nurse"; });
  function line(x) {
    return '<div class="row"><b>' + esc(x.name) + "</b> " + esc(x.yh_no || "") + "<br>" + esc(x.item === "phq9" ? "PHQ-9" : "GAD-7") + " " + esc(x.score) + " 分" + (x.item === "phq9" && x.item9 != null ? " · 第 9 题 " + esc(x.item9) : "") + " · " + esc(x.recorded_on || "") +
      ' <a class="btn g" href="#/h/' + site + "/p/" + x.person_id + '">打开</a></div>';
  }
  var html = "";
  var src = note("分界出处：PHQ-9 Kroenke 2001；GAD-7 Spitzer 2006。PSQI 不会触发提醒。筛查提示，不是诊断。");
  if (urgent.length) html += '<section class="card errline"><h2>马上提醒：医师和院长</h2>' + (["zhanzhang", "xiaoyuan_lead", "supervisor"].indexOf(row.house_role) >= 0 ? note("这座房子没有医师或院长在岗，所以马上提醒交给您。") : "") + note("PHQ-9 20 分及以上、第 9 题大于 0，或 GAD-7 15 分及以上。") + urgent.map(line).join("") + src + "</section>";
  if (nurse.length) html += card("当天交给护士", note("PHQ-9 10–19 分，或 GAD-7 10–14 分。今天请护士跟进。筛查提示，不是诊断。") + nurse.map(line).join("") + (urgent.length ? "" : src));
  return html;
}
var prevHouseR7 = houseHome;
houseHome = async function (site, onlyPeople) {
  var html = await prevHouseR7(site, onlyPeople);
  if (!onlyPeople) html = (await riskCard(site)) + (await referralsCard(site)) + html;
  return html;
};
var prevActR7 = onAct;
onAct = async function (act, el) {
  if (act === "referral-send") return sendReferral(el.getAttribute("data-site"));
  return prevActR7(act, el);
};
