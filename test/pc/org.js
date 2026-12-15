"use strict";
/* 城市只是找房子的一步。人的记录只有一份，不按城市复制。 */
var TYPE_ZH = { yizhan: "健康驿站", xiaoyuan: "社区养老小院", yanglaoyuan: "养老院" };
var TYPE_SHORT = { yizhan: "驿站", xiaoyuan: "小院", yanglaoyuan: "养老院" };
NAMES.neworg = "示例·新机构负责人";
NAMES.orglead = "示例·安康驿站负责人";
NAMES.orgaide = "示例·安康护工";
NAMES.pendinglead = "示例·三台小院负责人";
NAMES.director = NAMES.director || "示例院长";
TAPS.splice(3, 0,
  ["neworg", "新机构", "还没有机构"],
  ["orglead", "安康站长", "示例安康"],
  ["orgaide", "安康护工", "旌阳店和小院"],
  ["pendinglead", "待审核", "三台小院"]
);
ZH.cannot_verify_own_org = "不能核对自己有份的机构。";
ZH.cannot_assign_self = "不能给自己分配岗位。";
if (!S.orgForm) S.orgForm = { step: 1, house_types: [], sites: [{}] };

function badgeText(row) {
  var b = (row && (row.badge || row.status)) || "";
  var map = { test: "测试", pending: "待审核", verified: "已审核" };
  return map[b] || b || "";
}
function cityNote() { return note("城市只是找房子的一步。人的记录只有一份，不按城市分开，也不属于某一个城市。"); }

async function loadHouseMeta(id) {
  if (HOUSE[id]) return HOUSE[id];
  var list = [];
  try { list = await rows("yz_sites", { select: "site_id,display_name,house_type,org_id", eq: [["site_id", id]] }); } catch (e) { return null; }
  var s = list[0];
  if (!s) return null;
  var palette = {
    yizhan: ["#1f8a72", "#0f5f50", "#e7f6f1"],
    xiaoyuan: ["#3d7a3a", "#245024", "#eef6ea"],
    yanglaoyuan: ["#1d6762", "#123b3a", "#f3f6f4"],
    hezuo: ["#6b3f6b", "#3d2348", "#f7f0f6"]
  };
  var c = palette[s.house_type] || palette.yizhan;
  HOUSE[id] = { id: id, type: s.house_type || "yizhan", name: s.display_name || id, short: s.display_name || id, org: s.org_id || "", color: c[0], deep: c[1], bg: c[2] };
  return HOUSE[id];
}

var origPaint = paint;
paint = function () {
  origPaint();
  var r = parse();
  var on = "";
  if (r.page === "find") on = r.parts[1] || "";
  else if (r.page === "home" || (r.page === "h" && r.parts[1] === "INS-0005")) on = "home";
  else if (r.page === "h" && HOUSE[r.parts[1]]) on = HOUSE[r.parts[1]].type || "";
  var items = [
    ["#/h/INS-0005", "我的家", on === "home"],
    ["#/find/yizhan", "驿站", on === "yizhan"],
    ["#/find/xiaoyuan", "小院", on === "xiaoyuan"],
    ["#/find/yanglaoyuan", "养老院", on === "yanglaoyuan"],
    ["#/h/INS-0019", "合作医院", on === "hezuo"]
  ];
  document.getElementById("houses").innerHTML = items.map(function (it) {
    return '<a' + (it[2] ? ' class="on"' : "") + ' href="' + it[0] + '">' + it[1] + "</a>";
  }).join("");
};

var origHomeHash = homeHash;
homeHash = function () {
  if (S.current && (S.current.login === "neworg" || S.current.login === "orglead" || S.current.login === "pendinglead")) return "#/myorgs";
  return origHomeHash();
};
var origWho = whoZh;
whoZh = function () {
  if (S.current) {
    var map = { neworg: "新机构", orglead: "站长", orgaide: "护工", pendinglead: "待审核", director: "院长" };
    if (map[S.current.login]) return map[S.current.login];
  }
  return origWho();
};

var origShow = show;
show = async function () {
  var r = parse();
  if (r.page === "find") return findPage(r);
  if (r.page === "signup") return signupPage(r);
  if (r.page === "myorgs") return myOrgsPage();
  if (r.page === "check") return checkPage();
  if (r.page === "h" && r.parts[2] === "matches") return matchesPage(r.parts[1]);
  return origShow();
};

var origHouseHome = houseHome;
houseHome = async function (site, onlyPeople) {
  var html = await origHouseHome(site, onlyPeople);
  if (S.orgIds && S.orgIds.length) html = '<p><a class="big" href="#/myorgs">我的机构<small>看本机构的站点和同事</small></a></p>' + html;
  if (isHouseLead(site) || (S.current && S.current.login === "orglead")) {
    html += '<p><a class="big" href="#/h/' + site + '/matches">核对同名<small>同名同年的人，连到已有的一份记录</small></a></p>';
  }
  return html;
};

async function findPage(r) {
  if (!S.current) return gate("请先登录，再找房子。");
  var type = r.parts[1];
  var city = r.parts[2];
  var signup = '<a class="big" href="#/signup/1">登记我的机构<small>5 步，提交后看标记</small></a>';
  if (!type || !TYPE_ZH[type]) {
    return card("找房子", cityNote() + '<a class="big" href="#/find/yizhan">健康驿站</a><a class="big" href="#/find/xiaoyuan">社区养老小院</a><a class="big" href="#/find/yanglaoyuan">养老院</a>') + card("自己的机构", signup);
  }
  var cities = await rpc("yz_list_cities", {});
  S.cities = cities || [];
  if (!city) {
    var buttons = (cities || []).map(function (c) {
      return '<a class="big" href="#/find/' + type + "/" + c.code + '">' + esc(c.name_zh) + "<small>" + esc(c.province || "") + " · " + (c.org_count || 0) + " 家机构</small></a>";
    }).join("");
    return card(TYPE_ZH[type], cityNote() + (buttons || note("还没有城市。"))) + card("自己的机构", signup);
  }
  var cityName = city;
  (cities || []).forEach(function (c) { if (c.code === city) cityName = c.name_zh; });
  var orgs = await rpc("yz_list_orgs", { house_type: type, city: city });
  var html = card(TYPE_ZH[type] + " · " + esc(cityName), cityNote() + '<a class="big" href="#/find/' + type + '">换一个城市</a>');
  if (!orgs || !orgs.length) html += card("机构", note("这个城市还没有公开的" + TYPE_SHORT[type] + "。") + signup);
  (orgs || []).forEach(function (o) {
    var sites = (o.sites || []).map(function (s) {
      return '<a class="big" href="#/h/' + s.site_id + '">' + esc(s.display_name) + "<small>进入这个站点</small></a>";
    }).join("");
    html += card(esc(o.name), '<p><b>' + esc(badgeText(o)) + "</b> · " + (o.site_count || (o.sites || []).length) + " 个站点" + (o.district ? " · 机构在" + esc(o.district) : "") + "</p>" + sites);
  });
  html += card("自己的机构", signup);
  return html;
}

async function signupPage(r) {
  if (!S.current) return gate("请先登录，再登记机构。");
  var step = parseInt(r.parts[1] || "1", 10) || 1;
  var f = S.orgForm;
  if (S.orgResult && step === 6) return signupDone();
  var cities = S.cities || await rpc("yz_list_cities", {});
  S.cities = cities || [];
  if (step === 1) {
    return card("第 1 步 · 机构名称", '<label>名称<input id="org-name" value="' + esc(f.name || "") + '"></label><p>' + btn("org-next", "下一步", ' data-step="1"') + "</p>");
  }
  if (step === 2) {
    var types = ["yizhan", "xiaoyuan", "yanglaoyuan"].map(function (t) {
      var on = f.house_types.indexOf(t) >= 0;
      return '<button type="button" class="big" data-act="org-type" data-type="' + t + '">' + TYPE_ZH[t] + "<small>" + (on ? "已选" : "点一下选上，可以多选") + "</small></button>";
    }).join("");
    return card("第 2 步 · 房子类型", note("一家机构可以同时做几种。") + types + btn("org-next", "下一步", ' data-step="2"'));
  }
  if (step === 3) {
    var cityButtons = (cities || []).map(function (c) {
      return '<button type="button" class="big" data-act="org-city" data-code="' + c.code + '">' + esc(c.name_zh) + "<small>" + (f.city_code === c.code ? "已选" : esc(c.province || "")) + "</small></button>";
    }).join("");
    var districts = [];
    (cities || []).forEach(function (c) { if (c.code === f.city_code) districts = c.districts || []; });
    var dist = districts.map(function (d) {
      return '<button type="button" class="big half" data-act="org-dist" data-name="' + esc(d) + '">' + esc(d) + (f.district === d ? "<small>已选</small>" : "") + "</button>";
    }).join("");
    return card("第 3 步 · 城市和区县", cityNote() + cityButtons + dist + btn("org-next", "下一步", ' data-step="3"'));
  }
  if (step === 4) {
    var blocks = (f.sites || [{}]).map(function (s, i) {
      var typeButtons = (f.house_types.length ? f.house_types : ["yizhan"]).map(function (t) {
        return '<button type="button" class="btn' + (s.house_type === t ? "" : " g") + '" data-act="site-type" data-i="' + i + '" data-type="' + t + '">' + TYPE_SHORT[t] + "</button>";
      }).join(" ");
      return '<div class="row"><label>站点名称<input id="site-name-' + i + '" value="' + esc(s.name || "") + '"></label><p>' + typeButtons + "</p></div>";
    }).join("");
    return card("第 4 步 · 服务站点", note("可以加多个。站点挂在这家机构下面。") + blocks + btn("site-add", "再加一个站点") + btn("org-next", "下一步", ' data-step="4"'));
  }
  return card("第 5 步 · 负责人", note("负责人不能批准自己的机构。") +
    '<label>姓名<input id="lead-name" value="' + esc(f.lead_name || (S.current && S.current.name) || "") + '"></label>' +
    '<label>手机号<input id="lead-phone" value="' + esc(f.lead_phone || "") + '"></label>' +
    btn("org-submit", "提交登记"));
}
function readSites() {
  var f = S.orgForm;
  (f.sites || []).forEach(function (s, i) {
    var el = document.getElementById("site-name-" + i);
    if (el) s.name = el.value.trim();
  });
}
async function signupDone() {
  var d = S.orgResult || {};
  var sites = (d.sites || []).map(function (s) {
    return '<a class="big" href="#/h/' + (s.site_id || s.id || "") + '">' + esc(s.display_name || s.name || s.site_id || "站点") + "</a>";
  }).join("");
  return card("登记结果", "<p><b>" + esc(badgeText(d)) + "</b></p><p>机构编号 " + esc(d.org_id || "") + "</p>" + cityNote() + sites) +
    card("接下来", '<a class="big" href="#/myorgs">看我的机构</a><a class="big" href="#/signup/site">再加一个站点</a><a class="big" href="#/signup/staff">请同事来上班</a>');
}

async function myOrgsPage() {
  if (!S.current) return gate("请先登录。");
  var list = [];
  try { list = await rpc("yz_my_orgs", {}); } catch (e) { return card("我的机构", "<p>" + esc(errText(e)) + "</p>" + '<a class="big" href="#/signup/1">登记我的机构</a>'); }
  if (!list || !list.length) return card("还没有机构", cityNote() + '<a class="big" href="#/signup/1">登记我的机构</a>');
  var html = "";
  list.forEach(function (o) {
    var sites = (o.sites || []).map(function (s) {
      var open = s.role_active === false ? "<small>还不能进，机构" + esc(badgeText(o)) + "</small>" : "<small>进入这个站点" + (s.my_role ? " · " + esc(ROLE_ZH[s.my_role] || "") : "") + "</small>";
      var href = s.role_active === false ? "#/myorgs" : ("#/h/" + s.site_id);
      return '<a class="big" href="' + href + '">' + esc(s.display_name) + open + "</a>";
    }).join("");
    html += card(esc(o.name), "<p><b>" + esc(badgeText(o)) + "</b>" + (o.district ? " · 机构在" + esc(o.district) : "") + "</p>" + cityNote() + sites +
      (o.i_am_manager ? '<a class="big" href="#/signup/site?org=' + o.org_id + '">再加一个站点</a><a class="big" href="#/signup/staff?org=' + o.org_id + '">请同事来上班</a>' : ""));
  });
  html += '<a class="big" href="#/signup/1">登记另一家机构</a>';
  return html;
}

async function addSitePage() {
  var org = (parse().q && parse().q.org) || (S.orgResult && S.orgResult.org_id) || "";
  var mine = await rpc("yz_my_orgs", {});
  if (!org && mine && mine[0]) org = mine[0].org_id;
  var cities = S.cities || await rpc("yz_list_cities", {});
  var cityButtons = (cities || []).map(function (c) { return '<option value="' + c.code + '">' + esc(c.name_zh) + "</option>"; }).join("");
  return card("再加一个站点", note("机构 " + esc(org)) +
    '<label>站点名称<input id="add-site-name"></label>' +
    '<label>房子类型<select id="add-site-type"><option value="yizhan">健康驿站</option><option value="xiaoyuan">社区养老小院</option><option value="yanglaoyuan">养老院</option></select></label>' +
    '<label>城市<select id="add-site-city">' + cityButtons + "</select></label>" +
    btn("add-site", "保存站点", ' data-org="' + esc(org) + '"'));
}
async function staffPage() {
  var mine = await rpc("yz_my_orgs", {});
  var sites = [];
  (mine || []).forEach(function (o) { (o.sites || []).forEach(function (s) { if (s.role_active !== false) sites.push(s); }); });
  var opts = sites.map(function (s) { return '<option value="' + s.site_id + '">' + esc(s.display_name) + "</option>"; }).join("");
  var roles = [["care_aide", "护工"], ["nurse", "护士"], ["zhanzhang", "站长"], ["xiaoyuan_lead", "小院负责人"], ["yuanzhang", "院长"], ["admin", "前台"]];
  var roleButtons = roles.map(function (r) { return '<button type="button" class="btn g" data-act="pick-role" data-role="' + r[0] + '">' + r[1] + "</button>"; }).join(" ");
  return card("请同事来上班", note("不能给自己分配。选好岗位再保存。") +
    '<label>同事的登录名<input id="staff-login" placeholder="例如 nurse"></label>' +
    '<label>哪个站点<select id="staff-site">' + opts + "</select></label>" +
    "<p>" + roleButtons + "</p>" + note(S.staffRole ? "已选岗位" : "请点一个岗位") +
    '<label>全职或兼职<select id="staff-work"><option value="full_time">全职</option><option value="part_time">兼职</option></select></label>' +
    btn("staff-save", "保存分配"));
}

async function matchesPage(site) {
  if (site && !HOUSE[site]) await loadHouseMeta(site);
  var list = await rpc("yz_list_patient_matches", { site: site, only_open: true });
  var html = (list || []).map(function (m) {
    var cand = (m.candidates || []).map(function (c) {
      return btn("resolve-same", "是这个人 · " + esc(c.yh_no || ""), ' data-id="' + m.match_id + '" data-person="' + c.person_id + '"');
    }).join(" ");
    return '<div class="row"><b>' + esc(m.entered_name || "") + "</b> · " + esc(m.entered_birth_year || "") + " 年" + note(esc(m.reason || "")) + "<p>" + cand + " " + btnG("resolve-diff", "不是同一个人", ' data-id="' + m.match_id + '"') + "</p></div>";
  }).join("");
  return card("核对同名", cityNote() + (html || note("现在没有要核对的。")));
}

async function checkPage() {
  if (!S.webteam && !(S.current && S.current.login === "lead")) return gate("这一页给技术团队。");
  if (!S.cities) { try { S.cities = await rpc("yz_list_cities", {}); } catch (e) { S.cities = []; } }
  var settings = [];
  try { settings = await rows("yz_settings", { select: "key,value", eq: [["key", "org_check_mode"]] }); } catch (e) { settings = []; }
  var mode = "test";
  if (settings[0] && settings[0].value) mode = String(settings[0].value).replace(/"/g, "");
  var pending = await rpc("yz_pending_orgs", { include_test: true });
  var rowsHtml = (pending || []).map(function (o) {
    var mine = o.is_mine ? note("这是自己有份的机构，不能自己批。") : btn("verify-org", "核对通过", ' data-org="' + o.org_id + '"');
    var cityName = o.city_code || "";
    (S.cities || []).forEach(function (c) { if (c.code === o.city_code) cityName = c.name_zh; });
    return '<div class="row"><b>' + esc(o.name) + "</b> · " + esc(o.org_id) + " · " + esc(badgeText(o)) + (cityName ? note("机构在" + esc(cityName)) : "") + mine + "</div>";
  }).join("");
  return card("新机构怎么公开", note("测试：提交后就能被找到，并标「测试」。正式：先由技术团队核对。") +
    '<button type="button" class="big" data-act="set-mode" data-mode="test">现在用测试<small>' + (mode === "test" ? "正在用" : "点一下改成测试") + "</small></button>" +
    '<button type="button" class="big" data-act="set-mode" data-mode="real">改成正式核对<small>' + (mode === "real" ? "正在用" : "点一下改成先核对") + "</small></button>") +
    card("待核对的机构", rowsHtml || note("现在没有待核对的机构。")) +
    card("加一个城市", cityNote() + '<label>城市名<input id="city-name" placeholder="例如 成都"></label><label>代码<input id="city-code" placeholder="例如 chengdu"></label><label>省<input id="city-prov" value="四川省"></label><p>' + btn("add-city", "保存城市") + "</p>");
}

var origOn = onAct;
onAct = async function (act, el) {
  try {
    if (act === "org-type") {
      var t = el.getAttribute("data-type");
      var i = S.orgForm.house_types.indexOf(t);
      if (i >= 0) S.orgForm.house_types.splice(i, 1); else S.orgForm.house_types.push(t);
      render();
      return;
    }
    if (act === "org-city") { S.orgForm.city_code = el.getAttribute("data-code"); S.orgForm.district = ""; render(); return; }
    if (act === "org-dist") { S.orgForm.district = el.getAttribute("data-name"); render(); return; }
    if (act === "org-next") return orgNext(el.getAttribute("data-step"));
    if (act === "site-add") { readSites(); S.orgForm.sites.push({}); render(); return; }
    if (act === "site-type") {
      readSites();
      var s = S.orgForm.sites[el.getAttribute("data-i")];
      if (s) s.house_type = el.getAttribute("data-type");
      render();
      return;
    }
    if (act === "org-submit") return submitOrg();
    if (act === "add-site") return saveAddedSite(el.getAttribute("data-org"));
    if (act === "pick-role") { S.staffRole = el.getAttribute("data-role"); ok("已选好岗位"); return; }
    if (act === "staff-save") return saveStaff();
    if (act === "verify-org") return verifyOrg(el.getAttribute("data-org"));
    if (act === "set-mode") return setMode(el.getAttribute("data-mode"));
    if (act === "add-city") return addCity();
    if (act === "resolve-same") return resolveMatch(el.getAttribute("data-id"), "same", el.getAttribute("data-person"));
    if (act === "resolve-diff") return resolveMatch(el.getAttribute("data-id"), "different", "");
    return origOn(act, el);
  } catch (e) { fail(e); }
};

function orgNext(step) {
  var f = S.orgForm;
  if (step === "1") { f.name = val("org-name"); if (!f.name) return fail("请填写机构名称。"); }
  if (step === "2" && !f.house_types.length) return fail("请至少选一种房子。");
  if (step === "3" && !f.city_code) return fail("请选一个城市。");
  if (step === "4") {
    readSites();
    if (!f.sites.some(function (s) { return s.name; })) return fail("请至少写一个站点名称。");
  }
  go("#/signup/" + (parseInt(step, 10) + 1));
}
async function submitOrg() {
  var f = S.orgForm;
  f.lead_name = val("lead-name");
  f.lead_phone = val("lead-phone");
  readSites();
  var sites = f.sites.filter(function (s) { return s.name; }).map(function (s) {
    return { house_type: s.house_type || f.house_types[0] || "yizhan", name: s.name, district: f.district || "", city_code: f.city_code, branch_name: s.name };
  });
  var data = await rpc("yz_register_org", { payload: { name: f.name, house_types: f.house_types, city_code: f.city_code, district: f.district || "", lead_name: f.lead_name, lead_phone: f.lead_phone, sites: sites } });
  S.orgResult = data;
  S.createdOrg = data;
  ok("已提交");
  go("#/signup/6");
}
async function saveAddedSite(org) {
  var data = await rpc("yz_add_site", { org: org, payload: { house_type: val("add-site-type"), name: val("add-site-name"), city_code: val("add-site-city") } });
  ok("已保存");
  S.flash = "<p><b>已加上站点 " + esc(data.site_id || "") + "</b></p>";
  go("#/myorgs");
}
async function saveStaff() {
  if (!S.staffRole) return fail("请点一个岗位。");
  var login = val("staff-login");
  if (S.current && login === S.current.login) return fail("不能给自己分配岗位。");
  await rpc("yz_org_assign_staff", { site: val("staff-site"), payload: { login: login, house_role: S.staffRole, work_type: val("staff-work") || "full_time", starts_on: ymd() } });
  ok("已保存");
  render();
}
async function verifyOrg(org) {
  var data = await rpc("yz_verify_org", { org: org, note: "测试核对" });
  ok("已核对");
  S.flash = "<p><b>" + esc(org) + " · " + esc(badgeText(data)) + "</b></p>";
  render();
}
async function setMode(mode) {
  await rpc("yz_set_setting", { setting_key: "org_check_mode", setting_value: mode });
  ok(mode === "test" ? "已改成测试" : "已改成正式核对");
  render();
}
async function addCity() {
  await rpc("yz_add_city", { new_code: val("city-code"), new_name: val("city-name"), new_province: val("city-prov"), new_districts: [] });
  ok("已保存");
  S.cities = null;
  render();
}
async function resolveMatch(id, decision, person) {
  await rpc("yz_resolve_patient_match", { match_id: id, decision: decision, same_person: person || null });
  ok(decision === "same" ? "已连到已有的一份记录" : "已记下不是同一个人");
  render();
}

var origShowRoutes = show;
show = async function () {
  var r = parse();
  if (r.page === "signup" && r.parts[1] === "site") return addSitePage();
  if (r.page === "signup" && r.parts[1] === "staff") return staffPage();
  return origShowRoutes();
};
var origPick = pickPage;
pickPage = async function () {
  var ids = workSites();
  for (var i = 0; i < ids.length; i++) await loadHouseMeta(ids[i]);
  return origPick();
};
if (document.getElementById("houses")) render();
